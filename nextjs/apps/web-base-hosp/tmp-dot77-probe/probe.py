#!/usr/bin/env python3
"""Probe dot-77: HOSP.API 5333 MedicineSupplier/Query (#70).

A1: app-token AuthCenter (AppId base.api) — ky vong FAIL (base.api khong co
    trong Sys_Auth_App, chi co His.NextJS + API.Manage).
B1: GetToken HOSP.API bang tai khoan dich vu svc-nextjs (credential chi o
    ~/workspace/.svc-nextjs.env mode 600, doc in-memory, KHONG ghi file/log).
B2..B6: MedicineSupplier/Query voi token GUID (TokenType "base.api" nhat quan):
    khong keyword / keyword py / gysCode / gysmc / keyword khong co.
B2b: bo OrganizeId — MapIdentityToRequest dien tu identity (TopOrganizeId).
B7..B9: khong token / thieu Timestamp / sai TokenType (auth chan that).
Khong token/password trong file ket qua. Khong login 000000 (0 lan).
DB doi chieu truoc: xt_ypgys 3 dong, deu zt=1, OrganizeId demo
6d5752a7-234a-403e-aa1c-df8b45d3469f (3526/00000030, 3527/00000032,
3528/00000033).
"""
import hashlib
import json
import os
from datetime import datetime

import requests

HOSP = "http://127.0.0.1:5333"
AUTHCENTER = "http://127.0.0.1:8015"
ORG = "6d5752a7-234a-403e-aa1c-df8b45d3469f"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "probe-results.json")
ROWS_OUT = os.path.join(HERE, "probe-rows.json")
RESULTS = []
FULL_ROWS = {}


def now_ts():
    return datetime.now().isoformat(timespec="seconds")


def rec(pid, endpoint, params, http_status, body, note=""):
    code = body.get("code") if isinstance(body, dict) else None
    data = body.get("data") if isinstance(body, dict) else None
    if isinstance(data, list):
        nrows = len(data)
    elif isinstance(data, dict):
        nrows = 1
    elif data is None:
        nrows = 0
    else:
        nrows = 1
    RESULTS.append({
        "id": pid, "endpoint": endpoint, "params": params,
        "http_status": http_status, "code": code,
        "sub_code": body.get("sub_code") if isinstance(body, dict) else None,
        "sub_msg": body.get("sub_msg") if isinstance(body, dict) else None,
        "rows": nrows, "data_is_null": data is None, "note": note,
    })
    print(f"[{pid}] {endpoint} -> http={http_status} code={code} "
          f"sub={body.get('sub_code') if isinstance(body, dict) else None} "
          f"rows={nrows} data_null={data is None} {note}")


def post(url, payload, headers=None):
    try:
        r = requests.post(url, json=payload, headers=headers or {}, timeout=30)
        try:
            return r.status_code, r.json()
        except Exception:
            return r.status_code, {"code": None, "sub_msg": f"non-json: {r.text[:200]}"}
    except Exception as e:
        return 0, {"code": None, "sub_msg": f"request-error: {e}"}


def find_token(obj):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k.lower() == "token" and isinstance(v, str) and v:
                return v
            t = find_token(v)
            if t:
                return t
    elif isinstance(obj, list):
        for v in obj:
            t = find_token(v)
            if t:
                return t
    return None


def main():
    # A1: app-token AuthCenter, AppId base.api
    st, body = post(f"{AUTHCENTER}/api/Auth/GetAppToken",
                    {"AppId": "base.api", "Data": "API.Manage"})
    jwt = find_token(body.get("data")) if isinstance(body, dict) else None
    rec("A1", "POST 8015 /api/Auth/GetAppToken (AppId base.api)",
        {"AppId": "base.api", "Data": "API.Manage"}, st, body,
        note="token_obtained=%s (ky vong FAIL: base.api khong co trong Sys_Auth_App)" % bool(jwt))

    # B1: GetToken HOSP.API bang svc-nextjs
    env = {}
    with open(os.path.expanduser("~/workspace/.svc-nextjs.env"),
              encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    account = env.get("SVC_NEXTJS_ACCOUNT", "svc-nextjs")
    pwd_plain = env.get("SVC_NEXTJS_PASSWORD", "")
    if not pwd_plain:
        print("FATAL: khong doc duoc SVC_NEXTJS_PASSWORD tu env file.")
        with open(OUT, "w", encoding="utf-8") as f:
            json.dump({"results": RESULTS}, f, ensure_ascii=False, indent=2)
        return
    pwd_md5 = hashlib.md5(pwd_plain.encode("utf-8")).hexdigest()
    st, body = post(f"{HOSP}/api/Auth/GetToken",
                    {"Account": account, "Password": pwd_md5,
                     "TokenType": "base.api", "Timestamp": now_ts()})
    guid = find_token(body.get("data")) if isinstance(body, dict) else None
    rec("B1", "api/Auth/GetToken (svc-nextjs, credential dich vu)",
        {"Account": account, "Password": "***md5***", "TokenType": "base.api"},
        st, body, note="token_obtained=%s" % bool(guid))
    if body.get("code") != 10000 or not guid:
        print("FATAL: khong lay duoc token svc-nextjs — DUNG probe-gate.")
        with open(OUT, "w", encoding="utf-8") as f:
            json.dump({"results": RESULTS}, f, ensure_ascii=False, indent=2)
        return

    def query(pid, note, **extra):
        p = {"OrganizeId": ORG, "Token": guid, "TokenType": "base.api",
             "Timestamp": now_ts()}
        p.update(extra)
        st, body = post(f"{HOSP}/api/MedicineSupplier/Query", p)
        params = {k: v for k, v in extra.items()}
        rec(pid, "api/MedicineSupplier/Query", params, st, body, note=note)
        if isinstance(body, dict) and isinstance(body.get("data"), list):
            FULL_ROWS[pid] = body["data"]
        return body

    # B2: khong keyword — ky vong 10000 + 3 dong
    query("B2", "khong keyword: ky vong 10000 + 3 dong (doi chieu DB)")
    # B2b: bo OrganizeId — identity dien TopOrganizeId
    p = {"Token": guid, "TokenType": "base.api", "Timestamp": now_ts()}
    st, body = post(f"{HOSP}/api/MedicineSupplier/Query", p)
    rec("B2b", "api/MedicineSupplier/Query (bo OrganizeId)",
        {}, st, body, note="MapIdentityToRequest dien tu identity: ky vong 10000 + 3 dong")
    if isinstance(body, dict) and isinstance(body.get("data"), list):
        FULL_ROWS["B2b"] = body["data"]
    # B3: keyword py 'skyy' — ky vong 1 dong (3527)
    query("B3", "keyword py 'skyy': ky vong 1 dong (3527/00000032)", keyword="skyy")
    # B4: keyword gysCode '00000032' — ky vong 1 dong (3527)
    query("B4", "keyword gysCode '00000032': ky vong 1 dong (3527)", keyword="00000032")
    # B5: keyword gysmc '新致' — ky vong 2 dong (3527, 3528)
    query("B5", "keyword gysmc '新致': ky vong 2 dong (3527, 3528)", keyword="新致")
    # B6: keyword khong co — ky vong 10000 + 0 dong
    query("B6", "keyword 'ZZZNOPE': ky vong 10000 + 0 dong", keyword="ZZZNOPE")
    # B7: khong token — ky vong 40004 TOKEN_IS_REQUIRED
    p = {"OrganizeId": ORG, "TokenType": "base.api", "Timestamp": now_ts()}
    st, body = post(f"{HOSP}/api/MedicineSupplier/Query", p)
    rec("B7", "api/MedicineSupplier/Query (khong token)", {}, st, body,
        note="ky vong 40004 TOKEN_IS_REQUIRED")
    # B8: thieu Timestamp — ky vong 40004 TIMESTAMP_IS_REQUIRED
    p = {"OrganizeId": ORG, "Token": guid, "TokenType": "base.api"}
    st, body = post(f"{HOSP}/api/MedicineSupplier/Query", p)
    rec("B8", "api/MedicineSupplier/Query (thieu Timestamp)", {}, st, body,
        note="ky vong 40004 TIMESTAMP_IS_REQUIRED")
    # B9: sai TokenType — ky vong 40004 TOKEN_TYPE_NOT_MATCH
    p = {"OrganizeId": ORG, "Token": guid, "TokenType": "WRONG",
         "Timestamp": now_ts()}
    st, body = post(f"{HOSP}/api/MedicineSupplier/Query", p)
    rec("B9", "api/MedicineSupplier/Query (sai TokenType)", {}, st, body,
        note="ky vong 40004 TOKEN_TYPE_NOT_MATCH")

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"results": RESULTS}, f, ensure_ascii=False, indent=2)
    with open(ROWS_OUT, "w", encoding="utf-8") as f:
        json.dump(FULL_ROWS, f, ensure_ascii=False, indent=2)
    print(f"Wrote {OUT} + {ROWS_OUT}")


if __name__ == "__main__":
    main()
