"""Chup anh dot-62 §10.5 — 4 trang, desktop 1440x900 + mobile 390x844 (Firefox).

Dung storageState /tmp/dot62-storage.json (da login o E2E setup, KHONG login lai).
Do tran ngang doc lap: documentElement.scrollWidth - clientWidth.
Luu vao apps/web-base-web/shots/dot-62/ + manifest.json (commit cung vong).
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3522"
OUT = os.path.expanduser(
    "~/workspace/openhis-next-wt-dot62/apps/web-base-web/shots/dot-62"
)
STATE = "/tmp/dot62-storage.json"

# (slug, path, cho testid nao, hanh dong them sau khi load)
PAGES = [
    ("01-danh-muc-thuoc", "/danh-muc-thuoc", "server-paged-count", None),
    ("02-chi-tiet-thuoc", "/danh-muc-thuoc/00001904-1", "medicine-detail-title", None),
    ("03-danh-muc-thu-phi", "/danh-muc-thu-phi", "charge-category-count", "nhom-121"),
    ("04-chi-tiet-hang-muc", "/danh-muc-thu-phi/20240613", "charge-item-detail-title", None),
]

VIEWPORTS = [
    ("desktop", {"width": 1440, "height": 900}),
    ("mobile", {"width": 390, "height": 844}),
]


def main() -> int:
    os.makedirs(f"{OUT}/desktop", exist_ok=True)
    os.makedirs(f"{OUT}/mobile", exist_ok=True)
    manifest = {"base": BASE, "shots": []}
    with sync_playwright() as p:
        browser = p.firefox.launch()
        for vname, vp in VIEWPORTS:
            ctx = browser.new_context(
                viewport=vp, storage_state=STATE, is_mobile=(vname == "mobile")
            )
            page = ctx.new_page()
            for slug, path, testid, extra in PAGES:
                page.goto(BASE + path, wait_until="networkidle")
                page.wait_for_selector(f'[data-testid="{testid}"]', timeout=15000)
                if extra == "nhom-121":
                    # Tim nhom 121 (co 56 hang muc that) roi mo bang hang muc.
                    page.get_by_label("Tìm theo tên / mã nhóm (keyword)").fill("121")
                    page.get_by_role("button", name="Tìm nhóm thu phí").click()
                    page.wait_for_selector(
                        '[data-testid="charge-category-count"]:has-text("Tìm thấy 1 nhóm")',
                        timeout=15000,
                    )
                    page.get_by_role("button", name="Xem hạng mục").first.click()
                    page.wait_for_selector(
                        '[data-testid="server-paged-count"]:has-text("56 dòng")',
                        timeout=15000,
                    )
                page.wait_for_timeout(400)
                if vname == "mobile":
                    # Mobile: nav Shell xếp chồng lên trên, nội dung nằm dưới fold —
                    # cuộn tới tiêu đề trang để ảnh thấy được nội dung thật.
                    page.locator("h1").first.scroll_into_view_if_needed()
                    page.wait_for_timeout(300)
                overflow = page.evaluate(
                    "document.documentElement.scrollWidth - document.documentElement.clientWidth"
                )
                fname = f"{vname}/{slug}.png"
                page.screenshot(path=f"{OUT}/{fname}")
                print(f"{fname}: overflow_px={overflow}")
                manifest["shots"].append(
                    {
                        "file": fname,
                        "page": path,
                        "viewport": f"{vp['width']}x{vp['height']}",
                        "overflow_px": overflow,
                    }
                )
            ctx.close()
        browser.close()
    with open(f"{OUT}/manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    bad = [s for s in manifest["shots"] if s["overflow_px"] > 0]
    if bad:
        print("TRAN NGANG > 0:", bad)
        return 1
    print("OK: tat ca anh overflow 0px")
    return 0


if __name__ == "__main__":
    sys.exit(main())
