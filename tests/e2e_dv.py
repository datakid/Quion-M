import contextlib

from e2e import SHOTS, run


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


if __name__ == "__main__":
    run((kit,))
