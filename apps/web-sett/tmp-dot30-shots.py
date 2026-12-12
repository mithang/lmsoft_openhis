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

BASE = "http://127.0.0.1:3523"
OUT = "shots/dot-30"
AUTH = "test-results/dot30-auth.json"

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


def shoot(page, spec, vp_name: str, width: int, height: int):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + spec["url"], wait_until="domcontentloaded", timeout=60000)
    page.get_by_label(spec["label"]).fill(spec["code"])
    page.get_by_role("button", name=spec["button"], exact=True).click()
    page.get_by_test_id("contact-identity-block").wait_for(state="visible", timeout=30000)
    page.wait_for_timeout(800)
    ov = overflow_px(page)
    name = spec["name"]
    vp_path = f"{OUT}/{vp_name}-{name}.png"
    full_path = f"{OUT}/{vp_name}-{name}-full.png"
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
    bad = [s for s in manifest["shots"] if s["overflow_px"] != 0]
    if bad:
        raise SystemExit(f"HORIZONTAL OVERFLOW: {bad}")


if __name__ == "__main__":
    main()
