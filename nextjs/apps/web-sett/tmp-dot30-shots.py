"""Dot-30 screenshots — #37 contact identity block on #2 + #6.

Reuses the E2E login session (test-results/dot30-auth.json) — NO new login.
Desktop 1440x900 + mobile 390x844 (plain viewport, NOT is_mobile), Playwright
Firefox, venv ~/workspace/shot/venv. Measures horizontal overflow
(scrollWidth - clientWidth) at each viewport; must be 0px.
Output: apps/web-sett/shots/dot-30/ + manifest.json.
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = f"http://127.0.0.1:{os.environ.get('DOT30_PORT', '3525')}"
OUT = "shots/dot-30"
AUTH = "test-results/dot30-auth.json"
# Reuse existing screenshots when both files are present (keeps the 2
# desktop #2 shots from follow-up 1); still navigates + measures overflow
# so the manifest records a fresh overflow value for every shot.
SKIP_EXISTING = os.environ.get("DOT30_SKIP_EXISTING", "1") == "1"

PAGES = [
    {
        "name": "tra-cuu-benh-nhan",
        "url": "/tra-cuu-benh-nhan",
        "label": "Mã tra cứu (kh / mzh / zyh)",
        "code": "2410120860003",
        "button": "Tra cứu bệnh nhân",
    },
    {
        "name": "lich-su-kham",
        "url": "/lich-su-kham",
        "label": "Số thẻ (kh) hoặc số khám bệnh (mzh)",
        "code": "10000",
        "button": "Xem lịch sử khám",
    },
]

VIEWPORTS = [
    ("desktop", 1440, 900),
    ("mobile", 390, 844),
]


def overflow_px(page) -> int:
    return page.evaluate(
        "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
    )


def fill_code(page, spec) -> None:
    """Fill the lookup code and verify it stuck in React state.

    The pages use controlled inputs: a fill issued before hydration is
    discarded when React hydrates (input resets to the empty state), so a
    submit then fails client-side validation ("Nhập số thẻ...") and the
    error panel shows — which looked like an intermittent BLOCKED-NO-API
    failure on #6. Re-fill until input_value() matches (max 3 tries).
    """
    field = page.get_by_label(spec["label"])
    for attempt in range(3):
        field.fill(spec["code"])
        page.wait_for_timeout(400)
        try:
            if field.input_value() == spec["code"]:
                return
        except Exception:
            pass
        print(f"  fill attempt {attempt + 1} did not stick — refilling", flush=True)
    raise RuntimeError(f"could not fill lookup code for {spec['name']} after 3 attempts")


def wait_block(page, spec, timeout_ms: int = 30000) -> None:
    """Wait for the contact block; on a transient BLOCKED-NO-API error panel
    (seen intermittently on #6: BFF lookup fails once, succeeds on retry),
    re-fill the code (the first submit may have raced hydration) and click
    the lookup button once more, then wait again. Raises TimeoutError
    with the panel's error text if the block still does not appear."""
    try:
        page.get_by_test_id("contact-identity-block").wait_for(state="visible", timeout=timeout_ms)
        return
    except Exception as first_err:
        err_panel = page.get_by_text("Chưa tải được dữ liệu")
        if err_panel.count() == 0:
            raise
        try:
            err_text = page.locator("[data-testid='visit-timeline-result'] p").last.inner_text()[:200]
        except Exception:
            err_text = "?"
        print(f"  lookup error panel ({err_text!r}) — refilling code + retrying lookup once", flush=True)
        fill_code(page, spec)
        page.get_by_role("button", name=spec["button"], exact=True).click()
        page.get_by_test_id("contact-identity-block").wait_for(state="visible", timeout=timeout_ms)


def shoot(page, spec, vp_name: str, width: int, height: int):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + spec["url"], wait_until="load", timeout=60000)
    fill_code(page, spec)
    page.get_by_role("button", name=spec["button"], exact=True).click()
    wait_block(page, spec)
    page.wait_for_timeout(800)
    ov = overflow_px(page)
    name = spec["name"]
    vp_path = f"{OUT}/{vp_name}-{name}.png"
    full_path = f"{OUT}/{vp_name}-{name}-full.png"
    if SKIP_EXISTING and os.path.exists(vp_path) and os.path.exists(full_path):
        print(f"{vp_name} {name}: overflow={ov}px -> REUSE {vp_path} + {full_path}", flush=True)
        return ov
    page.screenshot(path=vp_path, full_page=False)
    page.screenshot(path=full_path, full_page=True)
    print(f"{vp_name} {name}: overflow={ov}px -> {vp_path} + {full_path}", flush=True)
    return ov


def main():
    os.makedirs(OUT, exist_ok=True)
    manifest = {"route": "#37 contact identity", "shots": []}
    with sync_playwright() as p:
        browser = p.firefox.launch(headless=True)
        for vp_name, width, height in VIEWPORTS:
            ctx = browser.new_context(
                viewport={"width": width, "height": height},
                storage_state=AUTH,
            )
            page = ctx.new_page()
            for spec in PAGES:
                ov = shoot(page, spec, vp_name, width, height)
                manifest["shots"].append(
                    {
                        "name": f"{vp_name}-{spec['name']}",
                        "viewport": f"{width}x{height}",
                        "overflow_px": ov,
                        "files": [
                            os.path.abspath(f"{OUT}/{vp_name}-{spec['name']}.png"),
                            os.path.abspath(f"{OUT}/{vp_name}-{spec['name']}-full.png"),
                        ],
                    }
                )
            ctx.close()
        browser.close()
    with open(f"{OUT}/manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print("manifest written:", f"{OUT}/manifest.json", flush=True)
    with open(f"{OUT}/_raw.jsonl", "w", encoding="utf-8") as f:
        for shot in manifest["shots"]:
            f.write(json.dumps(shot, ensure_ascii=False) + "\n")
    print("raw log written:", f"{OUT}/_raw.jsonl", flush=True)
    bad = [s for s in manifest["shots"] if s["overflow_px"] != 0]
    if bad:
        raise SystemExit(f"HORIZONTAL OVERFLOW: {bad}")


if __name__ == "__main__":
    main()
