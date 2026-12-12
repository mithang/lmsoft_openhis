"""Dot-32 screenshots — #23 queue board before/after call + 404 page.

Reuses the E2E login session (test-results/dot27-auth.json, created by the
dot-32 E2E run's beforeAll) — NO new login.
Desktop 1440x900 + mobile 390x844 (plain viewport, NOT is_mobile), Playwright
Firefox, venv ~/workspace/shot/venv. Measures horizontal overflow
(scrollWidth - clientWidth) at each shot; must be 0px.
Output: apps/web-sett/shots/dot-32/ (desktop/ + mobile/) + manifest.json +
_raw.jsonl. Also probes real queue data once via BFF (page.evaluate fetch,
same session) and logs the first row (queno/brxm/ksmc/ysxm) for the report.
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = f"http://127.0.0.1:{os.environ.get('DOT32_PORT', '3522')}"
OUT = "shots/dot-32"
AUTH = "test-results/dot27-auth.json"

VIEWPORTS = [
    ("desktop", 1440, 900),
    ("mobile", 390, 844),
]


def overflow_px(page) -> int:
    return page.evaluate(
        "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
    )


def shoot_queue(page, vp_name: str, width: int, height: int, probe: bool):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/hang-doi-kham", wait_until="load", timeout=60000)
    page.get_by_test_id("queue-row").first.wait_for(state="visible", timeout=30000)
    if probe:
        data = page.evaluate(
            "() => fetch('/api/sett/registration?rows=50&page=1').then(r => r.json())"
        )
        rows = (data.get("data") or {}).get("list") or []
        first = rows[0] if rows else {}
        print(
            "PROBE registration: rows=%d first=%s"
            % (len(rows), json.dumps(first, ensure_ascii=False)),
            flush=True,
        )
    page.wait_for_timeout(800)
    ov = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/01-hang-doi-kham-truoc-goi.png", full_page=True)
    print(f"{vp_name} truoc-goi: overflow={ov}px", flush=True)

    panel = page.get_by_test_id("call-number-panel")
    panel.get_by_role("button", name="Bật âm thanh").click()
    page.get_by_role("button", name="Gọi số 3 bệnh nhân A Binh", exact=True).click()
    page.get_by_test_id("call-display").get_by_text("A Binh").wait_for(
        state="visible", timeout=30000
    )
    page.wait_for_timeout(800)
    ov2 = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/02-hang-doi-kham-sau-goi.png", full_page=True)
    print(f"{vp_name} sau-goi: overflow={ov2}px", flush=True)
    return [ov, ov2]


def shoot_404(page, vp_name: str, width: int, height: int):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/trang-khong-ton-tai-dot32", wait_until="load", timeout=60000)
    page.get_by_text("Không tìm thấy trang").wait_for(state="visible", timeout=30000)
    assert "portal Sett" in page.content(), "404 page does not say 'portal Sett'"
    page.wait_for_timeout(500)
    ov = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/03-trang-404.png", full_page=True)
    print(f"{vp_name} 404: overflow={ov}px", flush=True)
    return ov


def main():
    os.makedirs(f"{OUT}/desktop", exist_ok=True)
    os.makedirs(f"{OUT}/mobile", exist_ok=True)
    manifest = {"route": "dot-32: hang-doi-kham truoc/sau goi + 404", "shots": []}
    with sync_playwright() as p:
        browser = p.firefox.launch(headless=True)
        first_vp = True
        for vp_name, width, height in VIEWPORTS:
            ctx = browser.new_context(
                viewport={"width": width, "height": height},
                storage_state=AUTH,
            )
            page = ctx.new_page()
            ovs = shoot_queue(page, vp_name, width, height, probe=first_vp)
            first_vp = False
            for name, ov in [
                ("01-hang-doi-kham-truoc-goi", ovs[0]),
                ("02-hang-doi-kham-sau-goi", ovs[1]),
            ]:
                manifest["shots"].append(
                    {
                        "name": f"{vp_name}-{name}",
                        "viewport": f"{width}x{height}",
                        "overflow_px": ov,
                        "files": [os.path.abspath(f"{OUT}/{vp_name}/{name}.png")],
                    }
                )
            ov404 = shoot_404(page, vp_name, width, height)
            manifest["shots"].append(
                {
                    "name": f"{vp_name}-03-trang-404",
                    "viewport": f"{width}x{height}",
                    "overflow_px": ov404,
                    "files": [os.path.abspath(f"{OUT}/{vp_name}/03-trang-404.png")],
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
