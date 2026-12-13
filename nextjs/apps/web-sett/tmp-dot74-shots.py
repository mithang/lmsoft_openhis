"""Dot-74 screenshots — bang tin ca truc / ban giao ca (/ca-truc-hom-nay)
+ login.

Reuses the probe login session (tests/e2e/.auth/dot74-auth.json, created by
the dot-74 E2E beforeAll) — NO new login.
Desktop 1440x900 + mobile 390x844 (plain viewport, NOT is_mobile), Playwright
Firefox, venv ~/workspace/shot/venv. Measures horizontal overflow
(scrollWidth - clientWidth) at each shot; must be 0px.
Output: apps/web-sett/shots/dot-74/ (desktop/ + mobile/) + manifest.json +
_raw.jsonl. Also probes the 2 wired BFFs once via page.evaluate fetch
(same session) and logs schedule rows (expect 0) + in-hos rows (expect 1).
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = f"http://127.0.0.1:{os.environ.get('DOT74_PORT', '3524')}"
OUT = "shots/dot-74"
AUTH = "tests/e2e/.auth/dot74-auth.json"

VIEWPORTS = [
    ("desktop", 1440, 900),
    ("mobile", 390, 844),
]


def overflow_px(page) -> int:
    return page.evaluate(
        "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
    )


def shoot(page, vp_name: str, width: int, height: int, probe: bool):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/ca-truc-hom-nay", wait_until="load", timeout=60000)
    page.get_by_test_id("shift-handover-board").wait_for(state="visible", timeout=60000)
    # Cho 2 fetch BFF ve: lich truc + noi tru.
    page.get_by_test_id("handover-discharged").wait_for(state="visible", timeout=60000)
    if probe:
        sched = page.evaluate(
            "() => fetch('/api/sett/booking-schedule?ksrq=2026-12-13&jsrq=2026-12-13').then(r => r.json())"
        )
        print("PROBE booking-schedule today rows=%d ok=%s" % (len(sched.get("data") or []), sched.get("ok")), flush=True)
        inhos = page.evaluate(
            "() => fetch('/api/sett/in-hos-patients').then(r => r.json())"
        )
        rows = inhos.get("data") or []
        print("PROBE in-hos-patients rows=%d ok=%s" % (len(rows), inhos.get("ok")), flush=True)
        for v in rows:
            print("  INHOS zyh=%s xm=%s cyrq=%s" % (v.get("zyh"), v.get("xm"), v.get("cyrq")), flush=True)
    page.wait_for_timeout(800)
    ov1 = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/01-ca-truc-hom-nay.png", full_page=False)
    print(f"{vp_name} board: overflow={ov1}px", flush=True)
    ov2 = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/02-ca-truc-hom-nay-full.png", full_page=True)
    print(f"{vp_name} board-full: overflow={ov2}px", flush=True)
    return [ov1, ov2]


def shoot_login(page, vp_name: str, width: int, height: int):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/login", wait_until="load", timeout=60000)
    page.get_by_role("heading", name="Sett — Kế toán viện phí").wait_for(state="visible", timeout=60000)
    page.wait_for_timeout(500)
    ov = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/00-login.png", full_page=False)
    print(f"{vp_name} login: overflow={ov}px", flush=True)
    return ov


def main():
    os.makedirs(f"{OUT}/desktop", exist_ok=True)
    os.makedirs(f"{OUT}/mobile", exist_ok=True)
    manifest = {"route": "dot-74: /ca-truc-hom-nay + login", "shots": []}
    with sync_playwright() as p:
        browser = p.firefox.launch(headless=True)
        first_vp = True
        for vp_name, width, height in VIEWPORTS:
            # Login: context khong auth.
            ctx0 = browser.new_context(viewport={"width": width, "height": height})
            page0 = ctx0.new_page()
            ov0 = shoot_login(page0, vp_name, width, height)
            ctx0.close()
            manifest["shots"].append(
                {
                    "name": f"{vp_name}-00-login",
                    "viewport": f"{width}x{height}",
                    "overflow_px": ov0,
                    "files": [os.path.abspath(f"{OUT}/{vp_name}/00-login.png")],
                }
            )
            # Trang chinh: tai dung phien da login.
            ctx = browser.new_context(
                viewport={"width": width, "height": height},
                storage_state=AUTH,
            )
            page = ctx.new_page()
            ovs = shoot(page, vp_name, width, height, probe=first_vp)
            first_vp = False
            for name, ov in [
                ("01-ca-truc-hom-nay", ovs[0]),
                ("02-ca-truc-hom-nay-full", ovs[1]),
            ]:
                manifest["shots"].append(
                    {
                        "name": f"{vp_name}-{name}",
                        "viewport": f"{width}x{height}",
                        "overflow_px": ov,
                        "files": [os.path.abspath(f"{OUT}/{vp_name}/{name}.png")],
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
