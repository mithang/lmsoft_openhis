#!/usr/bin/env python3
"""Probe dot-78 (SysWardBed /thanh-toan/giuong-benh) — CHỈ ĐỌC, KHÔNG login.

Bước 1: GetsysPatiAreaList + GetsysWardDeptRelation qua BaseAPI 7001 bằng
  app-token AuthCenter 8015 (GetAppToken, AppId His.NextJS, target HIS.BaseAPI).
  KHÔNG dùng JWT user — nếu app-token bị từ chối thì DỪNG bước 1, không login 000000.
Bước 2: InHosPatientQuery qua Sett.API 7002 (tokenless, OrganizeId demo),
  toàn bộ BN nội trú (paradata rỗng) + đối chứng zyh 01000.
Không ghi token/secret/password vào file/log — chỉ boolean token_obtained.
"""
import base64
import json
import urllib.request
from datetime import datetime, timezone

DEMO_ORG = "6d5752a7-234a-403e-aa1c-df8b45d3469f"
AUTHCENTER = "http://127.0.0.1:8015"
BASEAPI = "http://127.0.0.1:7001"
SETTAPI = "http://127.0.0.1:7002"
OUTDIR = "/home/hatch/workspace/openhis-next-wt-dot78/apps/web-base-hosp/tmp-dot78-probe"

results = {"probe": "dot-78", "ts": datetime.now(timezone.utc).isoformat(),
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
    except Exception as e:  # noqa: BLE001 - ghi lỗi kết nối vào kết quả
        return 0, {"_error": str(e)}


def jwt_claims(token):
    """Chỉ đọc exp/aud/iss từ payload (không verify chữ ký, không log token)."""
    try:
        payload = token.split(".")[1]
        payload += "=" * (-len(payload) % 4)
        d = json.loads(base64.urlsafe_b64decode(payload))
        return {"aud": d.get("aud"), "iss": d.get("iss"),
                "exp": d.get("exp"),
                "exp_iso": (datetime.fromtimestamp(d["exp"], timezone.utc).isoformat()
                            if isinstance(d.get("exp"), (int, float)) else None),
                "has_user_claims": any(k.lower() in ("sub", "account", "usercode", "name")
                                       for k in d)}
    except Exception:  # noqa: BLE001
        return {"_error": "cannot-decode-payload"}


def iso_now():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def base_envelope():
    return {"AppId": "His.NextJS", "Timestamp": iso_now(), "OrganizeId": DEMO_ORG}


# ---- 1a. Cổng không-token: BaseAPI phải trả 401 (global AuthorizeFilter) ----
st, body = post(f"{BASEAPI}/api/organize/GetsysPatiAreaList", base_envelope())
results["endpoints"]["GetsysPatiAreaList_no_token"] = {
    "url": f"{BASEAPI}/api/organize/GetsysPatiAreaList",
    "auth": "none", "http_status": st,
    "bus_code": (body.get("busData") or {}).get("code") if isinstance(body, dict) else None,
    "bus_msg": (body.get("busData") or {}).get("msg") if isinstance(body, dict) else None,
    "http_status_field": body.get("httpStatus") if isinstance(body, dict) else None,
    "message": body.get("message") if isinstance(body, dict) else None,
    "rows": 0, "verdict": "GATE-401-EXPECTED" if st in (401,) or body.get("httpStatus") == 401 else "UNEXPECTED",
}
print("1a no-token:", st, json.dumps(results["endpoints"]["GetsysPatiAreaList_no_token"], ensure_ascii=False))

# ---- 1b. App-token AuthCenter: GetAppToken His.NextJS -> HIS.BaseAPI ----
st, body = post(f"{AUTHCENTER}/api/Auth/GetAppToken",
                {"AppId": "His.NextJS", "Data": "HIS.BaseAPI"})
token = None
app_token_rec = {"url": f"{AUTHCENTER}/api/Auth/GetAppToken",
                 "http_status": st, "token_obtained": False}
if isinstance(body, dict):
    bus = body.get("busData") or body.get("BusData") or {}
    app_token_rec["bus_code"] = bus.get("code")
    app_token_rec["bus_msg"] = bus.get("msg")
    app_token_rec["http_status_field"] = body.get("httpStatus")
    tok = bus.get("data") or body.get("data") or {}
    if isinstance(tok, dict):
        token = tok.get("Token") or tok.get("token")
    elif isinstance(tok, str):
        token = tok
    if token:
        app_token_rec["token_obtained"] = True
        app_token_rec["token_claims"] = jwt_claims(token)
results["endpoints"]["GetAppToken_HisNextJS_HIS_BaseAPI"] = app_token_rec
print("1b app-token:", st, json.dumps(app_token_rec, ensure_ascii=False))
token = None if not app_token_rec["token_obtained"] else token  # chỉ giữ trong bộ nhớ

# ---- 1c/1d. Hai endpoint danh mục bằng app-token (nếu có token) ----
for name, path in [("GetsysPatiAreaList", "api/organize/GetsysPatiAreaList"),
                   ("GetsysWardDeptRelation", "api/organize/GetsysWardDeptRelation")]:
    rec = {"url": f"{BASEAPI}/{path}", "auth": "app-token",
           "http_status": None, "rows": 0, "verdict": "NOT-ATTEMPTED-NO-TOKEN"}
    if token:
        headers = {"Authorization": f"Bearer {token}"}
        st, body = post(f"{BASEAPI}/{path}", base_envelope(), headers)
        rec["http_status"] = st
        if isinstance(body, dict):
            bus = body.get("busData") or {}
            rec["bus_code"] = bus.get("code")
            rec["bus_msg"] = bus.get("msg")
            rec["http_status_field"] = body.get("httpStatus")
            data = bus.get("data")
            if isinstance(data, list):
                rec["rows"] = len(data)
                rec["sample_keys"] = sorted({k for r in data[:5] if isinstance(r, dict) for k in r}) if data else []
                rec["sample"] = data[:2]
                rec["verdict"] = "PASS" if bus.get("code") == 10000 else "FAIL-BUS-CODE"
            else:
                rec["data_type"] = type(data).__name__
                rec["verdict"] = "FAIL-NO-LIST"
        else:
            rec["verdict"] = "FAIL-NON-JSON"
    results["endpoints"][name] = rec
    print(f"1 {name}:", json.dumps(rec, ensure_ascii=False))

# ---- 2. Sett.API InHosPatientQuery — toàn bộ BN (paradata rỗng) ----
for label, paradata in [("InHosPatientQuery_all", {}),
                        ("InHosPatientQuery_zyh01000_control", {"zyh": "01000"})]:
    st, body = post(f"{SETTAPI}/api/PatientAnon/InHosPatientQuery",
                    {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                     "methodcode": "InHosPatientQuery", "paradata": paradata})
    rec = {"url": f"{SETTAPI}/api/PatientAnon/InHosPatientQuery",
           "auth": "none-tokenless", "http_status": st, "rows": 0}
    if isinstance(body, dict):
        rec["code"] = body.get("code")
        rec["msg"] = body.get("msg")
        data = body.get("data")
        if isinstance(data, list):
            rec["rows"] = len(data)
            rec["sample_keys"] = sorted({k for r in data[:10] if isinstance(r, dict) for k in r}) if data else []
            # Mẫu đã lược tên BN (xm) trong probe-results.json; dòng đầy đủ ở probe-rows.json
            rec["sample_redacted"] = [{k: v for k, v in r.items() if k != "xm"}
                                      for r in data[:2] if isinstance(r, dict)]
            rec["verdict"] = "PASS" if body.get("code") == 10000 else "FAIL-CODE"
            if label == "InHosPatientQuery_all":
                with open(f"{OUTDIR}/probe-rows.json", "w", encoding="utf-8") as f:
                    json.dump({"endpoint": "InHosPatientQuery", "organize_id": DEMO_ORG,
                               "count": len(data), "rows": data}, f, ensure_ascii=False, indent=2)
        else:
            rec["data_type"] = type(data).__name__
            rec["verdict"] = "FAIL-NO-LIST"
    else:
        rec["verdict"] = "FAIL-NON-JSON"
    results["endpoints"][label] = rec
    print(f"2 {label}:", json.dumps(rec, ensure_ascii=False))

with open(f"{OUTDIR}/probe-results.json", "w", encoding="utf-8") as f:
    json.dump(results, f, ensure_ascii=False, indent=2)
print("WROTE", f"{OUTDIR}/probe-results.json")
