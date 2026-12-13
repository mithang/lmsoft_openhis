#!/usr/bin/env python3
"""Probe dot-79 (#77 dashboard van hanh mo rong #11) — CHI DOC, KHONG login.

Nguon: Sett.API 7002 tokenless (OutPatientRegistrationQuery,
InHosPatientQuery, InHosBillUnpaid, OrderQuery), BaseAPI 7001
AllowAnonymous (GetMediUsageList, GetDrugFormulationUsageList),
BaseAPI GetsysDepartList: khong token (du kien 401) + app-token
AuthCenter 8015 (GetAppToken His.NextJS -> HIS.BaseAPI) — theo mau
dot-78 (GetsysPatiAreaList dung app-token nay).
Khong ghi token/secret/password vao file/log — chi boolean token_obtained.
"""
import base64
import json
import urllib.request
import urllib.error
from datetime import datetime, timezone

DEMO_ORG = "6d5752a7-234a-403e-aa1c-df8b45d3469f"
AUTHCENTER = "http://127.0.0.1:8015"
BASEAPI = "http://127.0.0.1:7001"
SETTAPI = "http://127.0.0.1:7002"
OUTDIR = "/home/hatch/workspace/openhis-next-wt-dot79/apps/web-sett/tmp-dot79-probe"

results = {"probe": "dot-79", "ts": datetime.now(timezone.utc).isoformat(),
           "demo_organize_id": DEMO_ORG, "endpoints": {}}


def post(url, body, headers=None):
    req = urllib.request.Request(
        url, data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", **(headers or {})},
        method="POST")
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode())
        except Exception:
            return e.code, {"_raw": "<non-json>"}
    except Exception as e:  # noqa: BLE001
        return 0, {"_error": str(e)}


def jwt_claims(token):
    try:
        payload = token.split(".")[1]
        payload += "=" * (-len(payload) % 4)
        d = json.loads(base64.urlsafe_b64decode(payload))
        return {"aud": d.get("aud"), "iss": d.get("iss"), "exp": d.get("exp"),
                "exp_iso": (datetime.fromtimestamp(d["exp"], timezone.utc).isoformat()
                            if isinstance(d.get("exp"), (int, float)) else None)}
    except Exception:  # noqa: BLE001
        return {"_error": "cannot-decode-payload"}


def iso_now():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def sett_rows(body):
    data = body.get("data") if isinstance(body, dict) else None
    return data if isinstance(data, list) else None


def rec(name, url, auth, st, body, extra=None):
    r = {"url": url, "auth": auth, "http_status": st,
         "code": body.get("code") if isinstance(body, dict) else None,
         "msg": body.get("msg") if isinstance(body, dict) else None}
    rows = sett_rows(body)
    r["rows"] = len(rows) if rows is not None else None
    if rows:
        r["sample_keys"] = sorted(rows[0].keys())[:20]
        r["sample"] = {k: rows[0].get(k) for k in
                       ("mzh", "ksmc", "ghsj", "zyh", "bqmc", "cw", "ryrq", "cyrq", "zyts", "zybz")
                       if k in rows[0]}
    if extra:
        r.update(extra)
    results["endpoints"][name] = r
    print(f"{name}: http={st} code={r['code']} rows={r['rows']} msg={r['msg']}")
    return rows


# 1. Sett OutPatientRegistrationQuery
st, body = post(f"{SETTAPI}/api/Patient/OutPatientRegistrationQuery",
                {"keyword": "", "pagination": {"rows": 50, "page": 1}})
rows1 = rec("OutPatientRegistrationQuery", f"{SETTAPI}/api/Patient/OutPatientRegistrationQuery",
            "none", st, body)

# 2. Sett InHosPatientQuery (toan bo + doi chung zyh 01000)
st, body = post(f"{SETTAPI}/api/PatientAnon/InHosPatientQuery",
                {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                 "methodcode": "InHosPatientQuery", "paradata": {}})
rows2 = rec("InHosPatientQuery", f"{SETTAPI}/api/PatientAnon/InHosPatientQuery",
            "none", st, body)
st, body = post(f"{SETTAPI}/api/PatientAnon/InHosPatientQuery",
                {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                 "methodcode": "InHosPatientQuery", "paradata": {"zyh": "01000"}})
rows2b = rec("InHosPatientQuery_zyh01000", f"{SETTAPI}/api/PatientAnon/InHosPatientQuery",
            "none", st, body)
if rows2 is not None and rows2b is not None:
    results["endpoints"]["InHosPatientQuery"]["crosscheck_zyh01000_same_rows"] = len(rows2) == len(rows2b)

# 3. BaseAPI GetMediUsageList (AllowAnonymous)
st, body = post(f"{BASEAPI}/api/system/GetMediUsageList",
                {"AppId": "Sett", "Timestamp": iso_now(), "Data": {}})
bus = body.get("busData") if isinstance(body, dict) else None
data3 = (bus or {}).get("data") if isinstance(bus, dict) else None
r3 = {"url": f"{BASEAPI}/api/system/GetMediUsageList", "auth": "none",
      "http_status": st, "bus_code": (bus or {}).get("code"),
      "rows": len(data3) if isinstance(data3, list) else None}
results["endpoints"]["GetMediUsageList"] = r3
print(f"GetMediUsageList: http={st} bus={r3['bus_code']} rows={r3['rows']}")

# 4. BaseAPI GetDrugFormulationUsageList (AllowAnonymous)
st, body = post(f"{BASEAPI}/api/system/GetDrugFormulationUsageList",
                {"AppId": "Sett", "Timestamp": iso_now(), "Data": ""})
bus = body.get("busData") if isinstance(body, dict) else None
data4 = (bus or {}).get("data") if isinstance(bus, dict) else None
r4 = {"url": f"{BASEAPI}/api/system/GetDrugFormulationUsageList", "auth": "none",
      "http_status": st, "bus_code": (bus or {}).get("code"),
      "rows": len(data4) if isinstance(data4, list) else None}
results["endpoints"]["GetDrugFormulationUsageList"] = r4
print(f"GetDrugFormulationUsageList: http={st} bus={r4['bus_code']} rows={r4['rows']}")

# 5a. GetsysDepartList khong token (du kien 401)
st, body = post(f"{BASEAPI}/api/organize/GetsysDepartList",
                {"AppId": "His.NextJS", "Timestamp": iso_now(), "OrganizeId": DEMO_ORG, "Data": ""})
bus = body.get("busData") if isinstance(body, dict) else None
r5a = {"url": f"{BASEAPI}/api/organize/GetsysDepartList", "auth": "none",
       "http_status": st, "http_status_field": body.get("httpStatus") if isinstance(body, dict) else None,
       "bus_code": (bus or {}).get("code") if isinstance(bus, dict) else None,
       "message": body.get("message") if isinstance(body, dict) else None}
results["endpoints"]["GetsysDepartList_no_token"] = r5a
print(f"GetsysDepartList no-token: http={st} field={r5a['http_status_field']}")

# 5b. App-token AuthCenter
st, body = post(f"{AUTHCENTER}/api/Auth/GetAppToken",
                {"AppId": "His.NextJS", "Data": "HIS.BaseAPI"})
token = None
app_rec = {"url": f"{AUTHCENTER}/api/Auth/GetAppToken", "http_status": st, "token_obtained": False}
if isinstance(body, dict):
    bus = body.get("busData") or body.get("BusData") or {}
    app_rec["bus_code"] = bus.get("code")
    tok = bus.get("data") or body.get("data") or {}
    if isinstance(tok, dict):
        token = tok.get("access_token") or tok.get("token") or tok.get("AccessToken")
    elif isinstance(tok, str):
        token = tok
    if token:
        app_rec["token_obtained"] = True
        app_rec["token_claims"] = jwt_claims(token)
results["endpoints"]["GetAppToken_HisNextJS_HIS_BaseAPI"] = app_rec
print(f"GetAppToken: http={st} obtained={app_rec['token_obtained']}")

# 5c. GetsysDepartList voi app-token
if token:
    st, body = post(f"{BASEAPI}/api/organize/GetsysDepartList",
                    {"AppId": "His.NextJS", "Timestamp": iso_now(), "OrganizeId": DEMO_ORG, "Data": ""},
                    headers={"Authorization": f"Bearer {token}"})
    bus = body.get("busData") if isinstance(body, dict) else None
    data5 = (bus or {}).get("data") if isinstance(bus, dict) else None
    r5c = {"url": f"{BASEAPI}/api/organize/GetsysDepartList", "auth": "app-token",
           "http_status": st, "http_status_field": body.get("httpStatus") if isinstance(body, dict) else None,
           "bus_code": (bus or {}).get("code") if isinstance(bus, dict) else None,
           "bus_msg": (bus or {}).get("msg") if isinstance(bus, dict) else None,
           "rows": len(data5) if isinstance(data5, list) else None}
    if isinstance(data5, list) and data5:
        r5c["sample_keys"] = sorted(data5[0].keys())[:20]
        r5c["sample"] = {k: data5[0].get(k) for k in ("deptCode", "deptName", "ksmc", "OrganizeId", "zt") if k in data5[0]}
    results["endpoints"]["GetsysDepartList_app_token"] = r5c
    print(f"GetsysDepartList app-token: http={st} bus={r5c['bus_code']} rows={r5c['rows']}")

# 6. InHosBillUnpaid (du kien 40004 / 0 dong — KPI tien LOAI)
st, body = post(f"{SETTAPI}/api/PatientAnon/InHosBillUnpaid",
                {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                 "methodcode": "InHosBillUnpaid", "paradata": {}})
rec("InHosBillUnpaid", f"{SETTAPI}/api/PatientAnon/InHosBillUnpaid", "none", st, body)

# 7. OrderQuery (du kien 0 don — KPI tien LOAI)
st, body = post(f"{SETTAPI}/api/OrderCenter/OrderQuery",
                {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                 "methodcode": "OrderQuery", "paradata": {"OrderNo": "", "CardNo": "", "VisitNo": ""}})
rec("OrderQuery", f"{SETTAPI}/api/OrderCenter/OrderQuery", "none", st, body)

# 8. OutpatRegRecord mzh 2410120860003 — tong phi 4 lan kham (#11: 50 dong)
st, body = post(f"{SETTAPI}/api/PatientAnon/OutpatRegRecord",
                {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                 "methodcode": "OutpatRegRecord", "paradata": {"kh": "", "mzh": "2410120860003"}})
rows8 = rec("OutpatRegRecord_mzh2410120860003", f"{SETTAPI}/api/PatientAnon/OutpatRegRecord",
            "none", st, body)
if rows8:
    ghf = sum(float(r.get("ghf") or 0) for r in rows8)
    zlf = sum(float(r.get("zlf") or 0) for r in rows8)
    results["endpoints"]["OutpatRegRecord_mzh2410120860003"]["fee_sums"] = {"ghf": ghf, "zlf": zlf, "total": ghf + zlf}
    print(f"  phi: ghf={ghf} zlf={zlf} total={ghf + zlf}")

with open(f"{OUTDIR}/probe-results.json", "w", encoding="utf-8") as f:
    json.dump(results, f, ensure_ascii=False, indent=2)
with open(f"{OUTDIR}/probe-rows.json", "w", encoding="utf-8") as f:
    json.dump({"registration": rows1, "in_hos": rows2, "reg_record": rows8}, f, ensure_ascii=False, indent=2)
print("OK — probe-results.json + probe-rows.json")
