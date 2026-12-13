#!/usr/bin/env python3
"""Auth-probe dot-76 (BUOC 1): tim duong auth BFF->CIS.API 5334.

A3: JWT AuthCenter trong body, KHONG kem TokenType.
A4: JWT qua header Authorization Bearer + body khong TokenType (kieu PDS dot-73).
B:  GetToken CIS.API bang tai khoan dich vu svc-nextjs (credential chi o
    ~/workspace/.svc-nextjs.env mode 600, doc in-memory, KHONG ghi file/log),
    roi goi E5 + E4 voi token do de chung minh duong BFF dung duoc.
Khong token/password trong file ket qua. Khong login 000000 (0 lan).
"""
import hashlib
import json
import os
from datetime import datetime

import requests

CIS = "http://127.0.0.1:5334"
AUTHCENTER = "http://127.0.0.1:8015"
ORG = "6d5752a7-234a-403e-aa1c-df8b45d3469f"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "auth-probe.json")
RESULTS = []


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
    # A1': lay JWT moi tu AuthCenter (AppId CIS -> API.Manage)
    st, body = post(f"{AUTHCENTER}/api/Auth/GetAppToken",
                    {"AppId": "CIS", "Data": "API.Manage"})
    jwt = find_token(body)
    rec("A1p", "POST 8015 /api/Auth/GetAppToken (lay JWT moi)",
        {"AppId": "CIS", "Data": "API.Manage"}, st, body,
        note="token_obtained=%s" % bool(jwt))
    if not jwt:
        print("FATAL: khong lay duoc JWT tu AuthCenter.")
        with open(OUT, "w", encoding="utf-8") as f:
            json.dump({"results": RESULTS}, f, ensure_ascii=False, indent=2)
        return

    # A3: JWT trong body, KHONG TokenType
    p = {"zyh": "01000", "xm": "A Binh", "OrganizeId": ORG,
         "Token": jwt, "Timestamp": now_ts()}
    st, body = post(f"{CIS}/api/PatInfo/InpatientBaseInfo", p)
    rec("A3", "api/PatInfo/InpatientBaseInfo (JWT trong body, KHONG TokenType)",
        {"zyh": "01000", "xm": "A Binh"}, st, body,
        note="bien the (a) 1: JWT body khong TokenType")

    # A4: JWT qua header Bearer + body khong TokenType (kieu PDS dot-73)
    p = {"zyh": "01000", "xm": "A Binh", "OrganizeId": ORG,
         "Timestamp": now_ts()}
    st, body = post(f"{CIS}/api/PatInfo/InpatientBaseInfo", p,
                    headers={"Authorization": f"Bearer {jwt}"})
    rec("A4", "api/PatInfo/InpatientBaseInfo (JWT header Bearer, body khong TokenType)",
        {"zyh": "01000", "xm": "A Binh"}, st, body,
        note="bien the (a) 2: Bearer header kieu PDS dot-73")

    # B: GetToken CIS.API bang svc-nextjs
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
    st, body = post(f"{CIS}/api/Auth/GetToken",
                    {"Account": account, "Password": pwd_md5,
                     "TokenType": "CIS", "Timestamp": now_ts()})
    guid = find_token(body.get("data")) if isinstance(body, dict) else None
    rec("B1", "api/Auth/GetToken (svc-nextjs, credential dich vu)",
        {"Account": account, "Password": "***md5***", "TokenType": "CIS"},
        st, body, note="token_obtained=%s" % bool(guid))
    if body.get("code") == 10000 and guid:
        base = {"Token": guid, "TokenType": "CIS", "Timestamp": now_ts()}
        p = {"zyh": "01000", "xm": "A Binh", "OrganizeId": ORG}
        b = dict(p); b.update(base)
        st, body = post(f"{CIS}/api/PatInfo/InpatientBaseInfo", b)
        rec("B2", "api/PatInfo/InpatientBaseInfo (token GUID svc-nextjs)",
            {"zyh": "01000", "xm": "A Binh"}, st, body,
            note="E5 voi token dich vu: ky vong 10000 + 1 dong")
        p = {"mzh": "2410221410001", "OrganizeId": ORG}
        b = dict(p); b.update({"Token": guid, "TokenType": "CIS",
                               "Timestamp": now_ts()})
        st, body = post(f"{CIS}/api/PatientSeekingInfo/PatientTreatmentInfoQuery", b)
        rec("B3", "api/PatientSeekingInfo/PatientTreatmentInfoQuery (token GUID svc-nextjs)",
            {"mzh": "2410221410001"}, st, body,
            note="E4 voi token dich vu: ky vong 10000 + 1 dong")

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"results": RESULTS}, f, ensure_ascii=False, indent=2)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
