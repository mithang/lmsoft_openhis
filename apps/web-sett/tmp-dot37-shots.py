"""Dot-37 screenshots — in/PDF + CSV 4 bề mặt #42: (a) kiosk suy ra,
(b) chi tiết đơn Y029, (c) lịch trực Y009 rỗng, (d) sổ đặt lịch Y021 rỗng.

Reuses the dot-37 E2E session (tests/e2e/.auth/dot37-auth.json) — NO new
login. Desktop 1440x900 + mobile 390x844 (plain viewport, NOT is_mobile),
Playwright Firefox, venv ~/workspace/shot/venv. Measures horizontal overflow
(scrollWidth - clientWidth) at each shot; must be 0px.
Output: apps/web-sett/shots/dot-37/ (desktop/ + mobile/) + manifest.json +
_raw.jsonl.

Bai hoc dot-30: fill() truoc khi React hydrate co the bi reset ve '' —
fill_verified() verify input_value() khop ma, fill lai toi da 3 lan;
goto wait_until="load".
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3522"
OUT = "shots/dot-37"
AUTH = "tests/e2e/.auth/dot37-auth.json"

VIEWPORTS = [
    ("desktop", 1440, 900),
    ("mobile", 390, 844),
]

MANIFEST = {"route": "dot-37: In/PDF + CSV 4 be mat #42", "shots": []}
RAW = []


def overflow_px(page) -> int:
    return page.evaluate(
        "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
    )


def fill_verified(page, locator, value: str):
    for attempt in range(3):
        locator.fill(value)
        if locator.input_value() == value:
            return
        print(f"fill retry {attempt + 1} for {value}", flush=True)
    raise SystemExit(f"fill failed: input_value != {value}")


def shoot(page, vp_name: str, name: str, url: str):
    path = f"{OUT}/{vp_name}/{name}.png"
    full_path = f"{OUT}/{vp_name}/{name}-full.png"
    ov = overflow_px(page)
    page.screenshot(path=path)
    page.screenshot(path=full_path, full_page=True)
    MANIFEST["shots"].append(
        {"name": f"{vp_name}-{name}", "viewport": "1440x900" if vp_name == "desktop" else "390x844",
         "overflow_px": ov, "files": [os.path.abspath(path), os.path.abspath(full_path)]}
    )
    RAW.append(
        {"name": f"{vp_name}-{name}", "viewport": "1440x900" if vp_name == "desktop" else "390x844",
         "url": url, "overflow_px": ov,
         "files": [os.path.abspath(path), os.path.abspath(full_path)]}
    )
    print(f"{vp_name} {name}: overflow={ov}px", flush=True)
    if ov != 0:
        raise SystemExit(f"OVERFLOW {ov}px at {vp_name} {name}")


def surface_bill_items(page, vp_name: str, width: int, height: int):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/tra-cuu-thu-phi", wait_until="load", timeout=60000)
    fill_verified(page, page.get_by_placeholder("Ví dụ: 100000"), "100000")
    page.get_by_role("button", name="Xem chi tiết đơn").click()
    page.get_by_test_id("bill-items-result").wait_for(state="visible", timeout=30000)
    page.wait_for_timeout(800)
    shoot(page, vp_name, "01-thu-phi-y029", BASE + "/tra-cuu-thu-phi (PresId 100000)")


def surface_schedule(page, vp_name: str, width: int, height: int):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/dat-lich-kham", wait_until="load", timeout=60000)
    page.get_by_role("button", name="Xem lịch trực").click()
    page.get_by_test_id("doctor-schedule-result").wait_for(state="visible", timeout=30000)
    page.wait_for_timeout(800)
    shoot(page, vp_name, "02-lich-truc-y009-rong", BASE + "/dat-lich-kham")


def surface_book_record(page, vp_name: str, width: int, height: int):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/lich-kham-sap-toi", wait_until="load", timeout=60000)
    fill_verified(page, page.get_by_label("Số thẻ (kh) hoặc số khám bệnh (mzh)"), "10000")
    page.get_by_role("button", name="Xem lịch khám sắp tới").click()
    page.get_by_test_id("book-record-result").wait_for(state="visible", timeout=60000)
    page.wait_for_timeout(800)
    shoot(page, vp_name, "03-so-dat-lich-y021-rong", BASE + "/lich-kham-sap-toi?code=10000")


def surface_kiosk(page, vp_name: str, width: int, height: int):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/kiosk/tra-cuu", wait_until="load", timeout=60000)
    page.get_by_test_id("kiosk-lookup").wait_for(state="visible", timeout=30000)
    fill_verified(page, page.get_by_test_id("kiosk-code-input"), "10000")
    page.get_by_test_id("kiosk-lookup-submit").click()
    page.get_by_test_id("kiosk-visit-picker").wait_for(state="visible", timeout=30000)
    page.locator('[data-testid="kiosk-visit-choice"][data-mzh="2410120860003"]').click()
    page.get_by_test_id("kiosk-lookup-result").wait_for(state="visible", timeout=30000)
    page.wait_for_timeout(800)
    shoot(page, vp_name, "04-kiosk-suy-ra-in", BASE + "/kiosk/tra-cuu (kh 10000 -> mzh 2410120860003)")


def main():
    os.makedirs(f"{OUT}/desktop", exist_ok=True)
    os.makedirs(f"{OUT}/mobile", exist_ok=True)
    with sync_playwright() as p:
        browser = p.firefox.launch()
        ctx = browser.new_context(storage_state=AUTH)
        page = ctx.new_page()
        for vp_name, width, height in VIEWPORTS:
            surface_bill_items(page, vp_name, width, height)
            surface_schedule(page, vp_name, width, height)
            surface_book_record(page, vp_name, width, height)
            surface_kiosk(page, vp_name, width, height)
        browser.close()
    with open(f"{OUT}/manifest.json", "w", encoding="utf-8") as f:
        json.dump(MANIFEST, f, ensure_ascii=False, indent=2)
    with open(f"{OUT}/_raw.jsonl", "w", encoding="utf-8") as f:
        for row in RAW:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    print("DONE: %d shots, all overflow 0px" % len(MANIFEST["shots"]))


if __name__ == "__main__":
    main()
