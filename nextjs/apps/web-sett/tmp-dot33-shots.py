"""Dot-33 screenshots — kiosk tu suy mzh tu kh: form / danh sach lan kham /
ket qua sau khi chon.

Reuses the probe login session (tests/e2e/.auth/dot33-auth.json, created by
the dot-33 probe script) — NO new login.
Desktop 1440x900 + mobile 390x844 (plain viewport, NOT is_mobile), Playwright
Firefox, venv ~/workspace/shot/venv. Measures horizontal overflow
(scrollWidth - clientWidth) at each shot; must be 0px.
Output: apps/web-sett/shots/dot-33/ (desktop/ + mobile/) + manifest.json +
_raw.jsonl. Also probes real kiosk data once via BFF (page.evaluate fetch,
same session) and logs reg-record visits + registration rows for kh=10000.

Bai hoc dot-30: fill() truoc khi React hydrate co the bi reset ve '' —
fill_code() verify input_value() khop ma, fill lai toi da 3 lan; goto
wait_until="load".
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = f"http://127.0.0.1:{os.environ.get('DOT33_PORT', '3522')}"
OUT = "shots/dot-33"
AUTH = "tests/e2e/.auth/dot33-auth.json"

VIEWPORTS = [
    ("desktop", 1440, 900),
    ("mobile", 390, 844),
]


def overflow_px(page) -> int:
    return page.evaluate(
        "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
    )


def fill_code(page, code: str):
    """Fill ma tra cuu, verify input_value() khop (fill lai toi da 3 lan)."""
    box = page.get_by_test_id("kiosk-code-input")
    for attempt in range(3):
        box.fill(code)
        if box.input_value() == code:
            return
        print(f"fill_code retry {attempt + 1} for {code}", flush=True)
    raise SystemExit(f"fill_code failed: input_value != {code}")


def shoot_lookup(page, vp_name: str, width: int, height: int, probe: bool):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(BASE + "/kiosk/tra-cuu", wait_until="load", timeout=60000)
    page.get_by_test_id("kiosk-lookup").wait_for(state="visible", timeout=30000)
    if probe:
        rec = page.evaluate(
            "() => fetch('/api/sett/reg-record?kh=10000').then(r => r.json())"
        )
        visits = rec.get("data") or []
        print("PROBE reg-record?kh=10000 rows=%d" % len(visits), flush=True)
        for v in visits:
            print(
                "  VISIT mzh=%s ghrq=%s" % (v.get("mzh"), v.get("ghrq")),
                flush=True,
            )
        reg = page.evaluate(
            "() => fetch('/api/sett/registration?q=10000&rows=10&page=1').then(r => r.json())"
        )
        rows = (reg.get("data") or {}).get("list") or []
        print("PROBE registration?q=10000 rows=%d" % len(rows), flush=True)
    page.wait_for_timeout(800)
    ov1 = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/01-kiosk-tra-cuu-form.png", full_page=True)
    print(f"{vp_name} form: overflow={ov1}px", flush=True)

    fill_code(page, "10000")
    page.get_by_test_id("kiosk-lookup-submit").click()
    page.get_by_test_id("kiosk-visit-picker").wait_for(state="visible", timeout=30000)
    page.wait_for_timeout(800)
    ov2 = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/02-kiosk-visit-picker.png", full_page=True)
    print(f"{vp_name} picker: overflow={ov2}px", flush=True)

    page.get_by_test_id("kiosk-visit-choice").filter(has_text="2410120860003").click()
    page.get_by_test_id("kiosk-registration-row").first.wait_for(
        state="visible", timeout=30000
    )
    page.wait_for_timeout(800)
    ov3 = overflow_px(page)
    page.screenshot(path=f"{OUT}/{vp_name}/03-kiosk-after-choice.png", full_page=True)
    print(f"{vp_name} after-choice: overflow={ov3}px", flush=True)
    return [ov1, ov2, ov3]


def main():
    os.makedirs(f"{OUT}/desktop", exist_ok=True)
    os.makedirs(f"{OUT}/mobile", exist_ok=True)
    manifest = {"route": "dot-33: kiosk tra-cuu form / visit-picker / after-choice", "shots": []}
    with sync_playwright() as p:
        browser = p.firefox.launch(headless=True)
        first_vp = True
        for vp_name, width, height in VIEWPORTS:
            ctx = browser.new_context(
                viewport={"width": width, "height": height},
                storage_state=AUTH,
            )
            page = ctx.new_page()
            ovs = shoot_lookup(page, vp_name, width, height, probe=first_vp)
            first_vp = False
            for name, ov in [
                ("01-kiosk-tra-cuu-form", ovs[0]),
                ("02-kiosk-visit-picker", ovs[1]),
                ("03-kiosk-after-choice", ovs[2]),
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
