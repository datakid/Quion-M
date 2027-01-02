import contextlib
import functools
import http.server
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import threading
import zipfile

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = os.environ.get("SHOTS")


class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def log_message(self, *args):
        pass


@contextlib.contextmanager
def serve(directory):
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(directory)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()


def watch(page, errors):
    page.on("pageerror", lambda e: errors.append(f"{page.url} pageerror: {e}"))
    page.on("console", lambda m: m.type == "error" and errors.append(f"{page.url} console: {m.text}"))
    page.on("response", lambda r: r.status >= 400 and errors.append(f"HTTP {r.status} {r.url}"))


def regression(page, base):
    page.goto(f"{base}/tests/browser.html")
    page.wait_for_selector("#results[data-done=true]", timeout=120000)
    lines = page.inner_text("#results").splitlines()
    failed = [x for x in lines if x.startswith("FAIL")]
    print(lines[-1])
    assert not failed, failed


def workbench(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    assert page.locator("#queries").inner_text().strip()
    if SHOTS:
        page.screenshot(path=f"{SHOTS}/workbench.png")
    with page.expect_download() as info:
        page.keyboard.press("Control+s")
    saved = json.loads(pathlib.Path(info.value.path()).read_text())
    assert saved["queries"] and saved["sources"]


def source_zip(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    with page.expect_download(timeout=60000) as info:
        page.evaluate("async () => (await import('./source.js')).bundle(() => {})")
    with tempfile.TemporaryDirectory() as tmp:
        zipfile.ZipFile(info.value.path()).extractall(tmp)
        subprocess.run("node --test tests/*.test.js", shell=True, cwd=pathlib.Path(tmp) / "Quoin-M", check=True, stdout=subprocess.DEVNULL)
        with serve(pathlib.Path(tmp) / "Quoin-M") as other:
            regression(page, other)
            page.goto(f"{other}/index.html")
            page.wait_for_selector("#grid table")


def imports(page, base):
    files = {
        "arabic.csv": ("الاسم;الكود\nأحمد;00123\n".encode("cp1256"), [["أحمد", "00123"]]),
        "latin.csv": ("nom;ville\nRené;Besançon\n".encode("cp1252"), [["René", "Besançon"]]),
        "comma.csv": ('a,b\n"x;y",2\n'.encode(), [["x;y", "2"]]),
    }
    for name, (data, expected) in files.items():
        page.goto(f"{base}/index.html")
        page.wait_for_selector("#grid table")
        with page.expect_file_chooser() as chooser:
            page.evaluate("pick('Import Workbook')")
        chooser.value.set_files({"name": name, "mimeType": "text/csv", "buffer": data})
        page.locator("#buttons button", has_text="Import").click()
        page.wait_for_function("n => q.name === n && grid.r.length > 0", arg=name.split(".")[0])
        assert page.evaluate("grid.r.map(r => grid.c.map(k => r[k]))") == expected, name
    snapped = page.evaluate("snapDates([[new Date(2024, 2, 5, 14, 29, 59, 999)]])[0][0].getMinutes()")
    assert snapped == 30


def workbook(page, base):
    fixture = str(ROOT / "tests" / "fixtures" / "workbook.xlsx")
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    with page.expect_file_chooser() as chooser:
        page.evaluate("act('Inspect Workbook Queries')")
    chooser.value.set_files(fixture)
    page.locator("#buttons button", has_text="Import").click()
    with page.expect_file_chooser() as chooser:
        page.locator("#mapFile").click()
    chooser.value.set_files(fixture)
    rows = "JSON.stringify(grid.r.map(r => grid.c.map(k => r[k])))"
    for name, expected in (("Sales", [["North", 5], ["North", 7], ["South", 1]]), ("Local", [["North", 5], ["North", 7], ["South", 1]]), ("Totals", [["North", 12], ["South", 1]])):
        page.evaluate("n => openQuery(project.queries.findIndex(x => x.name === n))", name)
        page.wait_for_function("e => q.name === e[0] && !error && " + rows + " === e[1]", arg=[name, json.dumps(expected, separators=(",", ":"))])


def editor(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    read = "() => [...document.querySelectorAll('#cm .cm-line')].map(x => x.textContent).join('\\n')"
    page.evaluate("act('Advanced Editor')")
    page.wait_for_selector("#cm .cm-content")
    page.locator("#cm .cm-content").fill("let /* keep */ a=#table({\"x\"},{{1}}), // note\nb=Table.SelectRows(a,each [x]>0) in b")
    page.click("#formatCode")
    page.wait_for_function(f"() => ({read})().startsWith('let\\n')")
    formatted = page.evaluate(read)
    assert "/* keep */" in formatted and "// note" in formatted and "each [x] > 0" in formatted, formatted
    page.locator("#buttons button", has_text="Done").click()
    page.wait_for_function("() => !dialog.open && !error && grid.r.length === 1")
    page.evaluate("act('Advanced Editor')")
    page.wait_for_selector("#cm .cm-content")
    saved = page.evaluate(read)
    assert "/* keep */" in saved and "// note" in saved, saved


def folder(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    code = 'let Source = Folder.Files("C:\\In"), Added = Table.AddColumn(Source, "Data", each Table.PromoteHeaders(Csv.Document([Content]))), Out = Table.Combine(Added[Data]) in Out'
    page.evaluate("code => { checkpoint(); query('Monthly', steps(code)); openQuery(project.index) }", code)
    with page.expect_file_chooser() as chooser:
        page.locator("#mapFile").click()
    chooser.value.set_files([{"name": "jan.csv", "mimeType": "text/csv", "buffer": b"Region,Amount\nN,1\n"}, {"name": "feb.csv", "mimeType": "text/csv", "buffer": b"Region,Amount\nS,2\n"}])
    page.wait_for_function("() => !error && grid.r.length === 2")


def exports(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    code = '#table({"الاسم","d","dt","big","code","text"},{{"أحمد, محمد",#date(1925,3,5),#datetime(2024,3,5,14,30,0),12345678901234,"00123","=1+1"},{null,null,null,-5,"-5","a""b"}})'
    page.evaluate("code => { checkpoint(); query('Exp', steps(code)); openQuery(project.index) }", code)
    page.wait_for_function("() => q.name === 'Exp' && grid.r.length === 2")
    with page.expect_download() as info:
        page.evaluate("exportData('CSV')")
    text = pathlib.Path(info.value.path()).read_bytes().decode("utf-8-sig")
    assert text == 'الاسم,d,dt,big,code,text\r\n"أحمد, محمد",1925-03-05,2024-03-05 14:30:00,12345678901234,00123,\'=1+1\r\n,,,-5,-5,"a""b"\r\n', repr(text)
    with page.expect_download() as info:
        page.evaluate("exportData('Excel Workbook')")
    with zipfile.ZipFile(info.value.path()) as book:
        styles = book.read("xl/styles.xml").decode()
    assert "yyyy\\-mm\\-dd" in styles or "yyyy-mm-dd" in styles, styles[:600]


def desktop(page, base):
    fake = """
    window.calls = []
    window.__TAURI_INTERNALS__ = { invoke: async (command, args, options) => {
      window.calls.push([command, args?.path ?? options?.headers?.['x-name'] ?? null])
      if (command === 'startup_file') return null
      if (command === 'open_source') return [{ name: 'sales.csv', path: args.path }]
      if (command === 'read_source') return new TextEncoder().encode(window.disk ?? 'Region,Amount\\nN,1\\n')
      if (command === 'save_file') { window.savedText = new TextDecoder().decode(args); return true }
    } }
    """
    page.add_init_script(fake + (ROOT / "desktop" / "src" / "bridge.js").read_text(encoding="utf-8"))
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    code = 'Table.PromoteHeaders(Csv.Document(File.Contents("C:\\Data\\sales.csv")))'
    page.evaluate("code => { checkpoint(); query('Disk', steps(code)); openQuery(project.index) }", code)
    page.locator("#mapFile").click()
    page.wait_for_function("() => !error && grid.r.length === 1")
    page.evaluate("window.disk = 'Region,Amount\\nN,1\\nS,2\\n'")
    page.evaluate("project.sources.push({ id: 'other', c: ['a'], r: [], disk: { path: 'C:\\\\Other\\\\x.csv', folder: false } })")
    page.evaluate("window.calls.length = 0")
    page.evaluate("act('Refresh Preview')")
    page.wait_for_function("() => !error && grid.r.length === 2")
    opened = page.evaluate("window.calls.filter(c => c[0] === 'open_source').map(c => c[1])")
    assert opened == ["C:\\Data\\sales.csv"], opened
    page.evaluate("() => { checkpoint(); query('Web', steps('Table.PromoteHeaders(Csv.Document(File.Contents(\"https://example.test/data/list.csv?k=1\")))')); openQuery(project.index) }")
    page.locator("#mapFile", has_text="a copy of example.test/data/list.csv").wait_for()
    page.evaluate("window.calls.length = 0")
    with page.expect_file_chooser() as chooser:
        page.locator("#mapFile").click()
    chooser.value.set_files({"name": "list.csv", "mimeType": "text/csv", "buffer": b"a\n1\n"})
    page.wait_for_function("() => q.name === 'Web' && !error && grid.r.length === 1")
    assert not page.evaluate("window.calls.some(c => c[0] === 'open_source')")
    page.evaluate("() => { checkpoint(); query('Remote', steps('Table.PromoteHeaders(Csv.Document(Web.Contents(\\\"https://example.test/data/list.csv?k=1\\\")))')); openQuery(project.index) }")
    page.wait_for_function("() => q.name === 'Remote' && !error && grid.r.length === 1")
    assert "Bound" in page.evaluate("projectAudit().find(a => a.name === 'Remote').paths.map(p => project.sources.some(s => s.path === p.path) ? 'Bound' : 'Unresolved').join()")
    page.evaluate("() => { const s = project.sources.find(x => x.path?.startsWith('https:')); project.sources = project.sources.map(x => x === s ? {...s, r: [['7'], ['8']]} : x); openQuery(project.queries.findIndex(x => x.name === 'Web')) }")
    page.wait_for_function("() => q.name === 'Web' && !runtime.pending")
    page.evaluate("openQuery(project.queries.findIndex(x => x.name === 'Remote'))")
    page.wait_for_function("() => q.name === 'Remote' && !runtime.pending && grid.r.length === 2", timeout=10000)
    page.evaluate("() => openQuery(project.queries.findIndex(x => x.name === 'Disk'))")
    page.wait_for_function("() => q.name === 'Disk' && !runtime.pending")
    page.evaluate("exportData('CSV')")
    page.wait_for_function("() => window.savedText && window.savedText.includes('S,2')")


def cell_errors(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    code = 'Table.TransformColumnTypes(#table({"name","qty"},{{"a","1"},{"b","oops"}}),{{"qty",Int64.Type}})'
    page.evaluate("code => { checkpoint(); query('Errs', steps(code)); openQuery(project.index) }", code)
    page.wait_for_selector("#grid td.cellError")
    assert page.locator("#grid td.cellError").inner_text() == "Error"
    assert "oops" in page.locator("#grid td.cellError").get_attribute("title")
    assert "1 cell error" in page.inner_text("footer")
    if SHOTS:
        page.screenshot(path=f"{SHOTS}/cell-errors.png")
    with page.expect_download() as info:
        page.evaluate("exportData('CSV')")
    assert pathlib.Path(info.value.path()).read_bytes().decode("utf-8-sig") == "name,qty\r\na,1\r\nb,\r\n"
    page.evaluate("async () => { sel = ['qty']; await act('Replace Errors') }")
    page.locator("#dialog input[name=v], dialog input[name=v]").first.fill("0")
    page.locator("#buttons button").last.click()
    page.wait_for_function("() => !error && errorCount === 0 && grid.r.length === 2 && grid.r[1].qty === 0")
    page.evaluate("async () => { await act('Undo') }")
    page.wait_for_function("() => errorCount === 1")
    for command in ("Remove Errors", "Keep Errors"):
        page.evaluate("async n => { sel = ['qty']; await act(n) }", command)
        page.wait_for_function("() => !error && errorCount === (q.steps.at(-1).code.includes('SelectRows') ? 1 : 0) && grid.r.length === 1 && q.steps.length === 2")
        page.evaluate("async () => { await act('Undo') }")
        page.wait_for_function("() => errorCount === 1 && grid.r.length === 2")


def locale(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    code = '#table({"d"},{{Date.ToText(Date.From("05/03/2024"),"yyyy-MM-dd")}})'
    page.evaluate("code => { checkpoint(); query('Loc', steps(code)); openQuery(project.index) }", code)
    page.wait_for_function("() => grid.r[0]?.d === '2024-05-03'")
    page.locator("footer button", has_text="en-US").click()
    page.evaluate("document.querySelector('dialog select').value = 'ar-EG'")
    page.locator("#buttons button").last.click()
    page.wait_for_function("() => !error && grid.r[0]?.d === '2024-03-05' && project.culture === 'ar-EG'")
    assert "ar-EG" in page.inner_text("footer")


def wide(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    code = 'Table.FromRows({{1..400}, {1..400}, {1..400}}, List.Transform({1..400}, each "col" & Text.From(_)))'
    page.evaluate("code => { checkpoint(); query('Wide', steps(code)); openQuery(project.index) }", code)
    page.wait_for_function("() => q.name === 'Wide' && grid.c.length === 400 && document.querySelector('#grid td[data-col=\"0\"]')")
    assert page.locator("#grid th[data-col]").count() < 80
    assert page.locator("#grid tbody tr[data-r='0'] td[data-col]").count() < 80
    total = page.evaluate("document.querySelector('#grid').scrollWidth")
    assert total > 40000, total
    page.evaluate("() => { const g = document.querySelector('#grid'); g.scrollLeft = g.scrollWidth }")
    page.wait_for_selector("#grid th[data-col='399']")
    assert page.locator("#grid tbody tr[data-r='0'] td[data-col='399']").inner_text() == "400"
    page.evaluate("() => { document.querySelector('#grid').scrollLeft = 0 }")
    page.wait_for_selector("#grid td[data-col='0']")
    page.locator("#grid td[data-col='0']").first.click()
    page.locator("#grid").focus()
    page.keyboard.press("End")
    page.wait_for_function("() => grid.c[active] === 'col400' && !!document.querySelector('#grid td.focus[data-col=\"399\"]')")


def completion(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    page.evaluate("act('Advanced Editor')")
    page.wait_for_selector("#cm .cm-content")
    text = "() => [...document.querySelectorAll('#cm .cm-line')].map(x => x.textContent).join('\\n')"
    page.locator("#cm .cm-content").fill("")
    page.keyboard.type("Table.SelectRows(Orders, ")
    signature = page.locator(".mSignature")
    assert "condition as function" in signature.inner_text() and signature.locator("strong").inner_text() == "condition as function", signature.inner_text()
    page.keyboard.type("each [Order D")
    page.locator(".mHelp button", has_text="Order Date").wait_for()
    page.keyboard.press("Tab")
    assert "[Order Date" in page.evaluate(text), page.evaluate(text)
    page.locator("#cm .cm-content").fill("")
    page.keyboard.type("selectr")
    page.get_by_role("button", name="Table.SelectRows", exact=True).wait_for()


def reopen(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    page.evaluate("() => { checkpoint(); project.sources.push({ id: 'Dated', c: ['d', 't'], r: [[new Date(2024, 2, 5), new Date(2024, 2, 5, 14, 30, 9)]] }); query('Dated', steps('Quoin.Source(\"Dated\")')); openQuery(project.index) }")
    page.wait_for_function("() => q.name === 'Dated' && grid.r.length === 1")
    read = "() => JSON.stringify(grid.r.map(r => grid.c.map(k => [r[k] instanceof Date, r[k].getFullYear(), r[k].getMonth(), r[k].getDate(), r[k].getHours(), r[k].getMinutes(), r[k].getSeconds()])))"
    before = page.evaluate(read)
    with page.expect_download() as info:
        page.evaluate("exportData('Download Project')")
    saved = pathlib.Path(info.value.path()).read_bytes()
    page.reload()
    page.wait_for_selector("#grid table")
    with page.expect_file_chooser() as chooser:
        page.evaluate("pick('Open Project')")
    chooser.value.set_files({"name": "saved.quoin", "mimeType": "application/json", "buffer": saved})
    page.wait_for_timeout(1500)
    page.evaluate("() => openQuery(project.queries.findIndex(x => x.name === 'Dated'))")
    page.wait_for_function("() => q.name === 'Dated' && !error && grid.r.length === 1")
    assert page.evaluate(read) == before, (before, page.evaluate(read))


def step_diff(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    for code, expected in (("Table.SelectRows(Result, each [a] > 1)", "Rows no longer present: 1"), ("Table.Sort(Result, {{\"a\", Order.Descending}})", "Same rows in a different order.")):
        page.evaluate("code => { checkpoint(); query('Diff', steps('#table({\"a\"},{{1},{2},{3}})')); openQuery(project.index); window.next = code }", code)
        page.wait_for_function("() => grid.r.length === 3 && !runtime.pending")
        page.evaluate("async () => { q.steps.push({ k: 'Changed', code: window.next }); step = 1; await render(true); await act('Step Diff') }")
        page.wait_for_function("t => dialog.open && dialog.innerText.includes(t)", arg=expected)
        page.evaluate("dialog.close()")


def rename_safety(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    code = "let Source = 10, Doubled = Source * 2, Result = let x = 1 in x + Doubled in Result"
    page.evaluate("code => { checkpoint(); query('Cap', steps(code)); openQuery(project.index) }", code)
    for name, allowed in (("x", False), ("Twice", True)):
        page.wait_for_function("() => !runtime.pending")
        page.evaluate("async () => { step = 1; await render(); await act('Rename Step') }")
        page.locator("dialog input").first.fill(name)
        page.locator("#buttons button").last.click()
        if allowed:
            page.wait_for_function("() => !dialog.open && q.steps[1].k === 'Twice' && q.steps[2].code.includes('x + Twice')")
        else:
            page.wait_for_function("() => document.querySelector('#warning')?.textContent.includes('change its result')")
            assert page.evaluate("q.steps[1].k") == "Doubled"
            page.evaluate("dialog.close()")


def many_queries(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    with page.expect_file_chooser() as chooser:
        page.evaluate("act('Inspect Workbook Queries')")
    chooser.value.set_files(str(ROOT / "tests" / "fixtures" / "multiquery.xlsx"))
    page.locator("#buttons button", has_text="Import").click()

    def rows(name):
        page.evaluate("n => openQuery(project.queries.findIndex(x => x.name === n))", name)
        page.wait_for_function("n => q.name === n && !runtime.pending", arg=name)
        if page.locator("#mapFile").count():
            with page.expect_file_chooser() as picker:
                page.locator("#mapFile").click()
            picker.value.set_files([{"name": "jan.csv", "mimeType": "text/csv", "buffer": b"Item,Qty\nPen,5\n"}, {"name": "feb.csv", "mimeType": "text/csv", "buffer": b"Item,Qty\nInk,9\n"}])
        page.wait_for_function("n => q.name === n && !runtime.pending && !error && grid.r.length > 0", arg=name)
        return page.evaluate("grid.r.map(r => grid.c.map(k => r[k]))")

    assert rows("Sample File") == [["[Binary] feb.csv"]]
    rows("Monthly")
    with page.expect_download() as info:
        page.evaluate("exportData('All Queries')")
    with zipfile.ZipFile(info.value.path()) as book:
        names = book.read("xl/workbook.xml").decode()
    assert all(f'name="{n}"' in names for n in ("Monthly", "Merged", "Totals")), names
    assert 'name="fnTax"' not in names and 'name="Sample File"' not in names, names
    assert "Skipped" in page.inner_text("#toast")
    assert rows("Monthly") == [["feb.csv", "Ink", 9], ["jan.csv", "Pen", 5]]
    assert [r[3] for r in rows("Merged")] == ["Amira", "Amira", None, "Badr", "Amira"]
    assert rows("Totals") == [["North", "Amira", 18.5, 3], ["East", None, 4, 1], ["South", "Badr", 2.5, 1]]
    assert len(rows("Regions (previous)")) == 4
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    page.evaluate("() => { freeSource('Orders'); addSnapshot({ kind: 'Table', name: 'Orders', rows: [['only'], [1]] }, 'x.xlsx') }")
    assert len(rows("Orders")) > 1000
    page.evaluate("() => { query('Fresh', steps('Excel.CurrentWorkbook(){[Name=\\\"Orders\\\"]}[Content]')); openQuery(project.index) }")
    assert rows("Fresh") == [[1]]


def cancel(page, base):
    page.goto(f"{base}/index.html")
    page.wait_for_selector("#grid table")
    page.evaluate("() => { checkpoint(); query('Slow', steps('List.Count(List.Generate(() => 0, each true, each _ + 1))')); openQuery(project.index) }")
    page.locator("footer button", has_text="Cancel Run").click()
    page.wait_for_function("() => !runtime.pending && error.includes('Cancelled')", timeout=5000)
    page.evaluate("() => openQuery(0)")
    page.wait_for_function("() => !runtime.pending && !error && grid.r.length > 1000", timeout=15000)


def templates(page, base):
    for fixture, query_name, expected in (("template.pbit", "Sales", [["North", 100, 14], ["South", 50, 7]]), ("macro.xlsm", "Totals", None)):
        page.goto(f"{base}/index.html")
        page.wait_for_selector("#grid table")
        with page.expect_file_chooser() as chooser:
            page.evaluate("act('Inspect Workbook Queries')")
        chooser.value.set_files(str(ROOT / "tests" / "fixtures" / fixture))
        page.locator("#buttons button", has_text="Import").click()
        page.wait_for_function("n => project.queries.some(x => x.name === n)", arg=query_name)
        page.evaluate("n => openQuery(project.queries.findIndex(x => x.name === n))", query_name)
        page.wait_for_function("n => q.name === n && !runtime.pending", arg=query_name)
        if expected:
            page.wait_for_function("() => !error && grid.r.length === 2")
            got = page.evaluate("grid.r.map(r => grid.c.map(k => r[k]))")
            assert [[a, b, round(c, 6)] for a, b, c in got] == expected, got
            assert not page.evaluate("project.queries.some(x => x.name === 'Calculated')")
        else:
            assert page.locator("#mapFile").count() or not page.evaluate("error"), page.evaluate("error")


def run(checks):
    failures = []
    with serve(ROOT) as base, sync_playwright() as p:
        browser = p.chromium.launch()
        for check in checks:
            context = browser.new_context(accept_downloads=True)
            page = context.new_page()
            errors = []
            watch(page, errors)
            try:
                check(page, base)
                assert not errors, errors
                print("PASS", check.__name__)
            except Exception as e:
                failures.append(check.__name__)
                print("FAIL", check.__name__, str(e)[:600], errors[:5])
            context.close()
        browser.close()
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    run((regression, workbench, imports, workbook, editor, folder, exports, cell_errors, locale, wide, completion, reopen, step_diff, rename_safety, many_queries, cancel, templates, desktop, source_zip))
