"""Chup anh dot-63 — 4 trang quan-tri (0 login moi).
Tai dung phien /tmp/dot63-storage.json (login dung 1 lan o E2E setup, session
sliding 30 phut). Desktop 1440x900 + mobile 390x844 (viewport thuong, khong
is_mobile), anh viewport (khong full-page). Do tran ngang doc lap tung trang
x 2 viewport — tran > 0px la loi chan.
Anh ra apps/web-sso/shots/dot-63/ (worktree) + manifest.json.
Chay: ~/workspace/shot/venv/bin/python apps/web-sso/shoot-dot63.py
(Staging 3523 phai dang chay.)
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3523"
AUTH = "/tmp/dot63-storage.json"
OUT = "/home/hatch/workspace/openhis-next-wt-dot63/apps/web-sso/shots/dot-63"
os.makedirs(OUT + "/desktop", exist_ok=True)
os.makedirs(OUT + "/mobile", exist_ok=True)

PAGES = [
    ("01-quan-tri-menu", "/quan-tri/menu", "menu-tree-count"),
    ("02-quan-tri-menu-dong-bo", "/quan-tri/menu/dong-bo", "sync-count"),
    ("03-quan-tri-nguoi-dung", "/quan-tri/nguoi-dung", "users-count"),
    ("04-quan-tri-nguoi-dung-chon", "/quan-tri/nguoi-dung/chon", None),
]

manifest = []


def shoot(page, name):
    p = os.path.join(OUT, name)
    page.screenshot(path=p)
    m = page.evaluate(
        "() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})"
    )
    overflow = max(0, m["sw"] - m["iw"])
    print(f"{name}: overflow={overflow}px (sw={m['sw']} iw={m['iw']})", flush=True)
    manifest.append({"file": name, "overflow_px": overflow})
    return overflow


def main():
    if not os.path.exists(AUTH):
        print("Thieu storageState /tmp/dot63-storage.json — chay E2E dot-63 truoc", file=sys.stderr)
        return 2
    max_overflow = 0
    with sync_playwright() as pw:
        b = pw.firefox.launch(headless=True)
        for label, viewport in (("desktop", {"width": 1440, "height": 900}),
                                ("mobile", {"width": 390, "height": 844})):
            ctx = b.new_context(storage_state=AUTH, viewport=viewport)
            page = ctx.new_page()
            for slug, path, testid in PAGES:
                page.goto(BASE + path, wait_until="load")
                if testid:
                    page.get_by_test_id(testid).wait_for(timeout=30000)
                else:
                    page.get_by_text("Chưa tải được cây tổ chức").wait_for(timeout=30000)
                # Cho fetch client (neu co) on dinh truoc khi chup.
                page.wait_for_timeout(800)
                max_overflow = max(max_overflow, shoot(page, f"{label}/{slug}.png"))
            ctx.close()
        b.close()
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump({"shots": manifest, "max_overflow_px": max_overflow}, f, ensure_ascii=False, indent=2)
    print(f"max_overflow_px={max_overflow}", flush=True)
    return 1 if max_overflow > 0 else 0


if __name__ == "__main__":
    raise SystemExit(main())
