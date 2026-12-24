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
        subprocess.run("node --test tests/*.test.js", shell=True, cwd=pathlib.Path(tmp) / "Quion-M", check=True, stdout=subprocess.DEVNULL)
        with serve(pathlib.Path(tmp) / "Quion-M") as other:
            regression(page, other)
            page.goto(f"{other}/index.html")
            page.wait_for_selector("#grid table")


def kit(page, base):
    for app, expected in (("m", "3,350"), ("d", "3,350"), ("v", "520")):
        page.goto(f"{base}/apps/{app}/index.html")
        page.wait_for_selector("[data-command=Run]")
        page.wait_for_timeout(500)
        body = page.locator("body")
        assert expected not in body.inner_text(), f"kit {app} shows a result before running"
        page.click("[data-command=Run]")
        with contextlib.suppress(Exception):
            page.wait_for_function("t => document.body.innerText.replaceAll(',', '').includes(t)", arg=expected.replace(",", ""), timeout=10000)
        if SHOTS:
            page.screenshot(path=f"{SHOTS}/kit-{app}.png")
        assert expected.replace(",", "") in body.inner_text().replace(",", ""), f"kit {app} missing result {expected}"


def main():
    failures = []
    with serve(ROOT) as base, sync_playwright() as p:
        browser = p.chromium.launch()
        for check in (regression, workbench, source_zip, kit):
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


main()
