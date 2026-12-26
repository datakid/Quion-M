import datetime
import os
import pathlib
import subprocess
import sys
import time
import traceback
import urllib.request
import winreg

import openpyxl
from openpyxl.worksheet.table import Table
from PIL import ImageGrab
from playwright.sync_api import sync_playwright
from pywinauto import Desktop
from pywinauto.keyboard import send_keys

DATA = pathlib.Path(r"C:\quion-test")
SHOTS = pathlib.Path(os.environ.get("SHOTS", "screenshots")).resolve()
PORT = 9222
os.environ["WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"] = f"--remote-debugging-port={PORT}"
results = []


def put(name, text, encoding="utf-8"):
    path = DATA / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(text.replace("\n", "\r\n").encode(encoding))


def make_data():
    put("sales.csv", "المنطقة;الكود;المبلغ\nالقاهرة;00123;1500\nالجيزة;00045;300\nالقاهرة;00007;250\n", "cp1256")
    put("monthly/jan.csv", "Item,Qty\nPen,5\nPad,2\n")
    put("monthly/feb.csv", "Item,Qty\nPen,1\nInk,9\n")
    book = openpyxl.Workbook()
    sheet = book.active
    sheet.title = "Data"
    sheet.append(["Region", "When", "Amount"])
    for row in [["North", datetime.date(2024, 1, 15), 10.5], ["South", datetime.date(2024, 3, 31), 2.5], ["North", datetime.date(2025, 12, 1), 7]]:
        sheet.append(row)
    sheet.add_table(Table(displayName="Sales", ref="A1:C4"))
    book.save(DATA / "book.xlsx")
    for source in (pathlib.Path(__file__).parent / "queries").glob("*.pq"):
        put(source.name, source.read_text(encoding="utf-8"))


def installed():
    for root in (os.environ["LOCALAPPDATA"], os.environ["PROGRAMFILES"]):
        for found in pathlib.Path(root).glob("Quion M*/quion-m.exe"):
            return found
    raise AssertionError("the installer did not produce quion-m.exe")


def allow_debugging():
    for hive in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
        with winreg.CreateKey(hive, r"Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments") as key:
            for name in ("quion-m.exe", "*"):
                winreg.SetValueEx(key, name, 0, winreg.REG_SZ, f"--remote-debugging-port={PORT}")


def diagnose(exe):
    stop()
    process = subprocess.Popen([str(exe)])
    time.sleep(20)
    listing = subprocess.run(
        ["powershell", "-NoProfile", "-Command", "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'quion|msedgewebview2' } | ForEach-Object { $_.Name + ' ' + $_.CommandLine }"],
        capture_output=True, text=True,
    ).stdout.splitlines()
    try:
        port = urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list", timeout=5).read().decode()[:400]
    except Exception as error:
        port = str(error)
    windows = [w.window_text() for w in Desktop(backend="uia").windows()]
    main = next((line for line in listing if "msedgewebview2" in line and "--type=" not in line), "no webview browser process")
    print(f"::notice title=Diagnosis::exit={process.poll()} processes={len(listing)} windows={windows}%0Aport={port}%0Abrowser={main[:900]}")
    stop()


def stop():
    subprocess.run(["taskkill", "/F", "/T", "/IM", "quion-m.exe"], capture_output=True)
    time.sleep(2)


class App:
    def __init__(self, playwright, launch):
        stop()
        launch()
        deadline = time.time() + 60
        while True:
            try:
                self.browser = playwright.chromium.connect_over_cdp(f"http://127.0.0.1:{PORT}")
                self.page = self.browser.contexts[0].pages[0]
                self.until("() => typeof grid !== 'undefined' && document.querySelector('#grid table') !== null || dialog.open")
                break
            except Exception:
                if time.time() > deadline:
                    raise
                time.sleep(2)

    def until(self, script, arg=None, seconds=30):
        deadline = time.time() + seconds
        while True:
            value = self.page.evaluate(script, arg)
            if value:
                return value
            if time.time() > deadline:
                state = self.page.evaluate("() => JSON.stringify([q?.name, error, grid?.r?.length, dialog.open && dialog.innerText.slice(0, 200)])")
                raise AssertionError(f"timed out: {script[:80]} state={state}")
            time.sleep(0.3)

    def rows(self):
        return self.page.evaluate("() => grid.r.map(r => grid.c.map(k => r[k] instanceof Date ? r[k].toLocaleDateString('en-CA') : r[k] === null ? null : String(r[k])))")


def window(title, seconds=30):
    found = Desktop(backend="uia").window(title_re=title)
    found.wait("visible", timeout=seconds)
    return found


def answer(label):
    dialog = window(r"Allow reading\?")
    dialog.set_focus()
    buttons = {b.window_text(): b for b in dialog.descendants(control_type="Button")}
    wanted = ["Allow", "OK", "&Allow", "Yes"] if label == "allow" else ["Cancel", "&Cancel", "No"]
    for name in wanted:
        if name in buttons:
            buttons[name].click_input()
            return list(buttons)
    raise AssertionError(f"no {label} button among {list(buttons)}")


def import_started(app):
    app.until("() => dialog.open && dialog.innerText.includes('Syntax checked')")
    app.page.locator("#buttons button", has_text="Import").click()
    app.until("() => !dialog.open && !runtime.pending")


def read_source(app):
    app.until("() => document.querySelector('#mapFile') !== null")
    app.page.locator("#mapFile").click()
    return answer("allow")


def check(name, action):
    try:
        note = action()
        results.append(f"PASS {name}" + (f" ({note})" if note else ""))
    except Exception as error:
        traceback.print_exc()
        results.append(f"FAIL {name}: {str(error)[:300]}")
        print(f"::error title=FAIL {name}::{str(error)[:900].replace(chr(10), ' ')}")
        SHOTS.mkdir(parents=True, exist_ok=True)
        try:
            ImageGrab.grab().save(SHOTS / f"{name.split()[0]}.png")
        except Exception:
            pass


def main():
    make_data()
    exe = installed()
    allow_debugging()
    diagnose(exe)
    opened = {}

    def start(*args):
        return lambda: subprocess.Popen([str(exe), *args])

    with sync_playwright() as playwright:
        def launch():
            app = App(playwright, start())
            assert app.page.url.startswith("http://tauri.localhost"), app.page.url
            assert app.page.evaluate("typeof window.__TAURI_INTERNALS__") == "object"
            return "installed app starts"

        def query(file, expected, needs_source=True, cancel_first=False):
            def run():
                app = App(playwright, start(str(DATA / file)))
                opened["app"] = app
                import_started(app)
                note = None
                if cancel_first:
                    app.until("() => document.querySelector('#mapFile') !== null")
                    app.page.locator("#mapFile").click()
                    answer("cancel")
                    time.sleep(2)
                    assert app.page.evaluate("() => !!error && grid.r.length === 0"), "data appeared after Cancel"
                if needs_source:
                    app.until("n => document.querySelector('#mapFile') !== null || !error && grid.r.length === n", len(expected))
                    if app.page.evaluate("document.querySelector('#mapFile') !== null"):
                        note = "buttons " + "/".join(read_source(app))
                app.until("n => !error && grid.r.length === n", len(expected))
                actual = app.rows()
                assert actual == expected, f"expected {expected} got {actual}"
                return note
            return run

        def refresh():
            run = query("3-folder.pq", [["Ink", "9"], ["Pad", "2"], ["Pen", "1"], ["Pen", "5"]])
            run()
            app = opened["app"]
            with open(DATA / "monthly" / "jan.csv", "a", encoding="utf-8", newline="") as handle:
                handle.write("Cup,3\r\n")
            app.page.locator("#ribbon button", has_text="Refresh Preview").click()
            answer("allow")
            app.until("() => !error && grid.r.length === 5")
            time.sleep(3)
            assert not Desktop(backend="uia").window(title_re=r"Allow reading\?").exists(), "Refresh asked for unrelated files"
            assert ["Cup", "3"] in app.rows()

        def export(mode, suffix):
            def run():
                run_query = query("2-excel-table.pq", excel_rows)
                run_query()
                app = opened["app"]
                target = DATA / f"out{suffix}"
                target.unlink(missing_ok=True)
                app.page.evaluate("mode => { setTimeout(() => exportData(mode), 0) }", mode)
                dialog = window(r"Save As")
                dialog.set_focus()
                time.sleep(1)
                send_keys("^a" + str(target), with_spaces=True)
                send_keys("{ENTER}")
                deadline = time.time() + 30
                while not target.exists():
                    assert time.time() < deadline, "no file was saved"
                    time.sleep(0.5)
                time.sleep(1)
                if suffix == ".csv":
                    text = target.read_bytes().decode("utf-8-sig")
                    assert "2024-01-15" in text and "2025-12-31" in text, text
                else:
                    cells = list(openpyxl.load_workbook(target).active.iter_rows(values_only=True))
                    assert len(cells) == 4 and cells[1][1] == datetime.datetime(2024, 1, 15), cells
            return run

        def association():
            app = App(playwright, lambda: os.startfile(str(DATA / "4-language.pq")))
            app.until("() => dialog.open && dialog.innerText.includes('4-language.pq')")

        def persistence():
            app = App(playwright, start())
            names = app.page.evaluate("() => project.queries.map(x => x.name)")
            assert "1-arabic-csv" in names and "3-folder" in names, names

        excel_rows = [["North", "2024-01-15", "10.5", "2024-03-31", "10"], ["South", "2024-03-31", "2.5", "2024-03-31", "2"], ["North", "2025-12-01", "7", "2025-12-31", "7"]]
        language = ["2", "3", "-1", "null", "true", "false", "2024-02-29", "2024-02-29", "6", "Hello World", "a-b", "5", "1,2,2,3", "boom", "007", "60"]
        names = ["01 bankers rounding", "02 round half up", "03 mod negative", "04 null plus one", "05 list equality", "06 text case compare", "07 end of month", "08 add months clamp", "09 day of week Monday first", "10 proper case", "11 delimiter", "12 mode tie", "13 union", "14 try error", "15 pad", "16 duration days"]

        check("A install and start", launch)
        if results[0].startswith("FAIL"):
            print("::notice title=Windows results::" + results[0])
            stop()
            sys.exit(1)
        check("B arabic csv from disk", query("1-arabic-csv.pq", [["القاهرة", "1750", "2"], ["الجيزة", "300", "1"]], cancel_first=True))
        check("C excel table from disk", query("2-excel-table.pq", excel_rows))
        check("D folder from disk", query("3-folder.pq", [["Ink", "9"], ["Pad", "2"], ["Pen", "1"], ["Pen", "5"]]))
        check("E language results", query("4-language.pq", [list(x) for x in zip(names, language)], needs_source=False))
        check("F refresh reads changed file", refresh)
        check("G1 save CSV", export("CSV", ".csv"))
        check("G2 save Excel", export("Excel Workbook", ".xlsx"))
        check("H queries survive restart", persistence)
        check("I double-click a pq file", association)
    stop()
    print("::notice title=Windows results::" + "%0A".join(results))
    print("\n".join(results))
    sys.exit(1 if any(r.startswith("FAIL") for r in results) else 0)


main()
