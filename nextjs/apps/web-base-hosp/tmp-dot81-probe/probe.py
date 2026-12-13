#!/usr/bin/env python3
"""dot-81 probe-gate: 8016 BaseData 7 actions via AuthCenter app-token.
No token is printed or saved; raw API responses saved under OUT dir.
Usage: python3 probe.py
"""
import json, os, sys, time, urllib.request

AUTH = "http://127.0.0.1:8015"
MANAGE = "http://127.0.0.1:8016"
ORG = "6d5752a7-234a-403e-aa1c-df8b45d3469f"  # demo OrganizeId (dot-73)
OUT = "/tmp/dot81-probe"
os.makedirs(OUT, exist_ok=True)

def ts():
    return time.strftime("%Y-%m-%d %H:%M:%S")

def post(base, path, body, headers=None):
    req = urllib.request.Request(base + path,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", **(headers or {})},
        method="POST")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode())
        except Exception:
            return e.code, {"_raw": "unparsable"}
    except Exception as e:
        return 0, {"_error": str(e)}

def get_token(app_id):
    status, body = post(AUTH, "/api/Auth/GetAppToken", {"AppId": app_id, "Data": "API.Manage"})
    code = body.get("code")
    tok = None
    # token may be at BusData.data.Token or top-level Token
    if isinstance(body.get("data"), dict):
        tok = body["data"].get("Token")
    if not tok:
        tok = body.get("Token")
    if isinstance(body.get("BusData"), dict):
        tok = body["BusData"].get("data", {}).get("Token") if isinstance(body["BusData"].get("data"), dict) else tok
    return status, code, tok, body

results = {}

# R1: tokens for 3 candidate AppIds
tokens = {}
for app_id in ["His.NextJS", "PDS", "CIS"]:
    status, code, tok, body = get_token(app_id)
    results[f"R1-token-{app_id}"] = {"http": status, "code": code, "gotToken": bool(tok)}
    print(f"R1 {app_id}: http={status} code={code} gotToken={bool(tok)}")
    if tok:
        tokens[app_id] = tok

if not tokens:
    print("NO TOKEN — STOP")
    json.dump(results, open(f"{OUT}/probe-results.json", "w"), indent=2, ensure_ascii=False)
    sys.exit(1)

# Use His.NextJS first (portal Base HOSP's own AppId); fall back to PDS/CIS if 8016 rejects.
order = [a for a in ["His.NextJS", "PDS", "CIS"] if a in tokens]

def call(action, data, app_id):
    tok = tokens[app_id]
    env = {"AppId": app_id, "OrganizeId": ORG, "Timestamp": ts(), "Data": data}
    return post(MANAGE, f"/api/BaseData/{action}", env,
                {"Authorization": f"Bearer {tok}"})

def probe(name, action, data):
    """Try each AppId in order until one returns code 10000/SUCCESS-ish; record all."""
    attempts = {}
    for app_id in order:
        status, body = call(action, data, app_id)
        code = body.get("code")
        n = None
        d = body.get("data") or body.get("Data")
        if isinstance(d, list):
            n = len(d)
        elif isinstance(d, dict):
            rows = d.get("rows")
            n = len(rows) if isinstance(rows, list) else d.get("total")
        attempts[app_id] = {"http": status, "code": code, "rows": n}
        # save raw of first attempt + first success
        fn = f"{OUT}/{name}-{app_id}.json"
        if not os.path.exists(fn) or code in (10000, 0, "10000"):
            json.dump(body, open(fn, "w"), indent=2, ensure_ascii=False)
        if code in (10000, 0, "10000"):
            break
    results[name] = attempts
    print(name, json.dumps(attempts, ensure_ascii=False))
    return attempts

probe("ep01-medicine-list", "GetMedicineList", {})
probe("ep02-medicine-list-kw", "GetMedicineList", {"keyword": "Hong"})
probe("ep03-medicine-page", "GetMedicinePage", {"offset": 0, "limit": 20, "queryParams": {}})
probe("ep04-medicine-page-p2", "GetMedicinePage", {"offset": 20, "limit": 20, "queryParams": {}})
probe("ep05-charge-category", "GetChargeCategory", {})
probe("ep06-charge-item-list", "GetChargeItemList", {})
probe("ep07-charge-item-page", "GetChargeItemPage", {"offset": 0, "limit": 20, "queryParams": {}})
probe("ep08-material-list", "GetMaterialItemList", {})
probe("ep09-material-page", "GetMaterialItemPage", {"offset": 0, "limit": 20, "queryParams": {}})
# keyword probes on charge/material (after seeing counts)
probe("ep10-charge-item-kw", "GetChargeItemList", {"keyword": "khám"})
probe("ep11-material-kw", "GetMaterialItemList", {"keyword": "bông"})

json.dump(results, open(f"{OUT}/probe-results.json", "w"), indent=2, ensure_ascii=False)
print("saved", f"{OUT}/probe-results.json")
