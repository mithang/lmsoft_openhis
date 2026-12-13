"""Chup anh dot-17 CIS #26 (Playwright Firefox, venv ~/workspace/shot/venv).
Login 1 lan bang tai khoan demo (mat khau qua env CIS_SHOT_PASSWORD, doc luc
chay tu README dong 16 — khong ghi literal), roi chup tiep trong phien do.
Trang: /tra-cuu-cach-dung-thuoc + /don-thuoc, desktop 1440x900 + mobile 390x844
(viewport thuong, KHONG is_mobile). Do tran ngang moi trang x viewport.
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3534"
OUT = "/home/hatch/workspace/openhis-next/apps/web-cis/shots/dot-17"
PAGES = [
    ("tra-cuu-cach-dung-thuoc", "/tra-cuu-cach-dung-thuoc"),
    ("don-thuoc", "/don-thuoc"),
]
VIEWPORTS = {
    "desktop": {"width": 1440, "height": 900},
    "mobile": {"width": 390, "height": 844},
}


def overflow_px(page):
    return page.evaluate(
        "Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)"
    )


def main():
    password = os.environ.get("CIS_SHOT_PASSWORD", "")
    if not password:
        print("Thieu env CIS_SHOT_PASSWORD", file=sys.stderr)
        sys.exit(2)
    os.makedirs(f"{OUT}/desktop", exist_ok=True)
    os.makedirs(f"{OUT}/mobile", exist_ok=True)
    manifest = {"pages": []}
    with sync_playwright() as p:
        browser = p.firefox.launch(headless=True)
        for vname, vp in VIEWPORTS.items():
            ctx = browser.new_context(viewport=vp)
            page = ctx.new_page()
            # Login 1 lan cho viewport nay.
            page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
            page.get_by_label("Tên đăng nhập").fill("000000")
            page.get_by_label("Mật khẩu").fill(password)
            page.get_by_role("button", name="Đăng nhập", exact=True).click()
            page.wait_for_selector("text=Tổng quan — Khám chữa bệnh ngoại trú", timeout=30000)
            for slug, href in PAGES:
                page.goto(BASE + href, wait_until="networkidle", timeout=60000)
                # Cho bang du lieu that load xong (hoac hien trang thai chan).
                page.wait_for_timeout(2500)
                ov = overflow_px(page)
                path = f"{OUT}/{vname}/{slug}.png"
                page.screenshot(path=path, full_page=True)
                manifest["pages"].append(
                    {"page": href, "viewport": vname, "overflow_px": ov, "shot": f"shots/dot-17/{vname}/{slug}.png"}
                )
                print(f"{vname} {href} overflow={ov}px -> {path}", flush=True)
            ctx.close()
        browser.close()
    with open(f"{OUT}/manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    bad = [e for e in manifest["pages"] if e["overflow_px"] > 0]
    print("OVERFLOW>0:", bad if bad else "khong co — 0px tat ca", flush=True)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
