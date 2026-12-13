#!/usr/bin/env python3
"""Probe dot-79 bo sung — CHI DOC, KHONG login, KHONG in token."""
import json
import urllib.request
import urllib.error
from datetime import datetime, timezone

DEMO_ORG = "6d5752a7-234a-403e-aa1c-df8b45d3469f"
AUTHCENTER = "http://127.0.0.1:8015"
BASEAPI = "http://127.0.0.1:7001"
SETTAPI = "http://127.0.0.1:7002"
OUTDIR = "/home/hatch/workspace/openhis-next-wt-dot79/apps/web-sett/tmp-dot79-probe"

results = {"probe": "dot-79-supplement", "ts": datetime.now(timezone.utc).isoformat(),
           "endpoints": {}}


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


# 1. OutPatientRegistrationQuery — data la object {list, pagination}
st, body = post(f"{SETTAPI}/api/Patient/OutPatientRegistrationQuery",
                {"keyword": "", "pagination": {"rows": 50, "page": 1}})
data = body.get("data") if isinstance(body, dict) else None
lst = (data or {}).get("list") if isinstance(data, dict) else None
r = {"http_status": st, "code": body.get("code"), "list_rows": len(lst) if isinstance(lst, list) else None,
     "pagination": (data or {}).get("pagination") if isinstance(data, dict) else None}
if isinstance(lst, list) and lst:
    r["sample"] = {k: lst[0].get(k) for k in ("mzh", "brxm", "ksmc", "ysxm", "ghsj", "mjzbz", "mjzbzValue", "queno") if k in lst[0]}
results["endpoints"]["OutPatientRegistrationQuery_list"] = r
print("OutPatientRegistrationQuery:", json.dumps(r, ensure_ascii=False))

# 2. GetAppToken — in cau truc data (khong in gia tri token)
st, body = post(f"{AUTHCENTER}/api/Auth/GetAppToken",
                {"AppId": "His.NextJS", "Data": "HIS.BaseAPI"})
bus = body.get("busData") if isinstance(body, dict) else None
data2 = (bus or {}).get("data") if isinstance(bus, dict) else None
r = {"http_status": st, "bus_code": (bus or {}).get("code") if isinstance(bus, dict) else None,
     "top_keys": sorted(body.keys()) if isinstance(body, dict) else None,
     "bus_keys": sorted(bus.keys()) if isinstance(bus, dict) else None,
     "data_type": type(data2).__name__,
     "data_keys": sorted(data2.keys()) if isinstance(data2, dict) else None,
     "data_len": len(data2) if isinstance(data2, str) else None}
results["endpoints"]["GetAppToken_shape"] = r
print("GetAppToken shape:", json.dumps(r, ensure_ascii=False))

# 3. InHosBillUnpaid voi zyh 01000 (KPI tien LOAI — xac nhan 0 dong)
st, body = post(f"{SETTAPI}/api/PatientAnon/InHosBillUnpaid",
                {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                 "methodcode": "InHosBillUnpaid", "paradata": {"zyh": "01000"}})
data3 = body.get("data") if isinstance(body, dict) else None
r = {"http_status": st, "code": body.get("code"), "msg": body.get("msg"),
     "rows": len(data3) if isinstance(data3, list) else None}
results["endpoints"]["InHosBillUnpaid_zyh01000"] = r
print("InHosBillUnpaid zyh01000:", json.dumps(r, ensure_ascii=False))

# 4. OrderQuery voi VisitNo = mzh 2410120860003
st, body = post(f"{SETTAPI}/api/OrderCenter/OrderQuery",
                {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                 "methodcode": "OrderQuery", "paradata": {"VisitNo": "2410120860003"}})
data4 = body.get("data") if isinstance(body, dict) else None
r = {"http_status": st, "code": body.get("code"), "msg": body.get("msg"),
     "rows": len(data4) if isinstance(data4, list) else None}
results["endpoints"]["OrderQuery_VisitNo2410120860003"] = r
print("OrderQuery VisitNo:", json.dumps(r, ensure_ascii=False))

# 5. OutpatRegRecord voi kh=10000 (settapi comment: 4 dong)
st, body = post(f"{SETTAPI}/api/PatientAnon/OutpatRegRecord",
                {"AppId": "Sett", "OrganizeId": DEMO_ORG,
                 "methodcode": "OutpatRegRecord", "paradata": {"kh": "10000", "mzh": ""}})
data5 = body.get("data") if isinstance(body, dict) else None
r = {"http_status": st, "code": body.get("code"), "msg": body.get("msg"),
     "rows": len(data5) if isinstance(data5, list) else None}
if isinstance(data5, list) and data5:
    ghf = sum(float(x.get("ghf") or 0) for x in data5)
    zlf = sum(float(x.get("zlf") or 0) for x in data5)
    r["fee_sums"] = {"ghf": ghf, "zlf": zlf, "total": ghf + zlf}
    r["mzh_list"] = [x.get("mzh") for x in data5]
results["endpoints"]["OutpatRegRecord_kh10000"] = r
print("OutpatRegRecord kh10000:", json.dumps(r, ensure_ascii=False))

with open(f"{OUTDIR}/probe-results-2.json", "w", encoding="utf-8") as f:
    json.dump(results, f, ensure_ascii=False, indent=2)
print("OK — probe-results-2.json")
