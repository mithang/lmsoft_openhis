#!/usr/bin/env python3
"""Probe-gate dot-76: 6 endpoint doc cua CIS.API 5334 (read-only).

- Token uu tien (a): app-token AuthCenter 8015 (AppId CIS -> target API.Manage).
- Chi khi (a) chet moi dung (b): Auth/GetToken CIS.API bang credential that
  000000: doc READ-ONLY UserPwdPlaintext + Locked tu NewtouchHIS_Base..
  Sys_UserLogOn qua ~/workspace/rs2-sql.sh, kiem tra Locked=0, tinh MD5
  bang hashlib, login DUNG toi da 1 lan / 0 lan SAI.
- Token/password chi giu trong bo nho tien trinh, KHONG ghi file/log.
- Ket qua ghi probe-results.json (khong token/password).
"""
import hashlib
import json
import os
import subprocess
import sys
from datetime import datetime

import requests

CIS = "http://127.0.0.1:5334"
AUTHCENTER = "http://127.0.0.1:8015"
ORG = "6d5752a7-234a-403e-aa1c-df8b45d3469f"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "probe-results.json")

RESULTS = []


def now_ts():
    return datetime.now().isoformat(timespec="seconds")


def rec(probe_id, endpoint, params, http_status, body, note=""):
    code = body.get("code") if isinstance(body, dict) else None
    data = body.get("data") if isinstance(body, dict) else None
    if isinstance(data, list):
        nrows = len(data)
        sample = data[0] if data else None
    elif isinstance(data, dict):
        nrows = 1
        sample = data
    elif data is None:
        nrows = 0
        sample = None
    else:
        nrows = 1
        sample = data
    # Rut gon sample: chi giu vai field dau, cat gia tri dai; CHE cac key nhay cam
    SENSITIVE = ("token", "password", "zjh", "sfzh")
    if isinstance(sample, dict):
        sample = {k: ("***" if any(s in k.lower() for s in SENSITIVE)
                      else (str(v)[:40] if v is not None else None))
                  for k, v in list(sample.items())[:12]}
    RESULTS.append({
        "id": probe_id,
        "endpoint": endpoint,
        "params": params,
        "http_status": http_status,
        "code": code,
        "sub_code": body.get("sub_code") if isinstance(body, dict) else None,
        "sub_msg": body.get("sub_msg") if isinstance(body, dict) else None,
        "rows": nrows,
        "data_is_null": data is None,
        "sample": sample,
        "note": note,
    })
    print(f"[{probe_id}] {endpoint} -> http={http_status} code={code} "
          f"sub={body.get('sub_code') if isinstance(body, dict) else None} "
          f"rows={nrows} data_null={data is None} {note}")


def post(url, payload):
    try:
        r = requests.post(url, json=payload, timeout=30)
        try:
            return r.status_code, r.json()
        except Exception:
            return r.status_code, {"code": None, "sub_msg": f"non-json: {r.text[:200]}"}
    except Exception as e:
        return 0, {"code": None, "sub_msg": f"request-error: {e}"}


def envelope(token, token_type):
    return {"Token": token, "TokenType": token_type, "Timestamp": now_ts()}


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
    token = None
    token_type = "CIS"
    token_kind = None

    # (a) App-token AuthCenter 8015, AppId CIS -> target API.Manage
    st, body = post(f"{AUTHCENTER}/api/Auth/GetAppToken",
                    {"AppId": "CIS", "Data": "API.Manage"})
    app_token = find_token(body)
    rec("A1", "POST 8015 /api/Auth/GetAppToken",
        {"AppId": "CIS", "Data": "API.Manage"}, st, body,
        note="token_obtained=%s" % bool(app_token))
    if app_token:
        # Thu app-token vao 1 endpoint CIS.API voi TokenType CIS
        payload = {"blh": "11000", "zjh": "142726200001010001",
                   "kh": "10000", "zjlx": 1}
        payload.update(envelope(app_token, "CIS"))
        st, body = post(f"{CIS}/api/MzBespeakRegister/MzBespeakRegisterQuery", payload)
        rec("A2", "api/MzBespeakRegister/MzBespeakRegisterQuery (app-token, TokenType=CIS)",
            {"blh": "11000", "zjh": "***", "kh": "10000", "zjlx": 1}, st, body,
            note="app-token thu nghiem")
        if body.get("code") == 10000:
            token, token_kind = app_token, "app-token AuthCenter (CIS->API.Manage)"

    # (b) Chi khi (a) chet: GetToken CIS.API bang credential that 000000
    if token is None:
        q = ("SELECT Locked, UserPwdPlaintext FROM Sys_UserLogOn "
             "WHERE UserId=(SELECT Id FROM Sys_User WHERE Account='000000')")
        out = subprocess.run(
            [os.path.expanduser("~/workspace/rs2-sql.sh"), "-d", "NewtouchHIS_Base",
             "-Q", q, "-h", "-1", "-s", ",", "-W"],
            capture_output=True, text=True, timeout=60)
        lines = [l.strip() for l in out.stdout.splitlines()
                 if l.strip() and "rows affected" not in l]
        if not lines:
            print("FATAL: khong doc duoc Sys_UserLogOn:", out.stdout, out.stderr)
            sys.exit(2)
        locked, pwd_plain = [p.strip() for p in lines[0].split(",", 1)]
        print(f"[B0] 000000 Locked={locked} (pwd doc read-only, khong in)")
        if locked not in ("0", "False", "false"):
            print("FATAL: tai khoan 000000 bi khoa, DUNG, khong login.")
            sys.exit(3)
        pwd_md5 = hashlib.md5(pwd_plain.encode("utf-8")).hexdigest()
        payload = {"Account": "000000", "Password": pwd_md5,
                   "TokenType": "CIS", "Timestamp": now_ts()}
        st, body = post(f"{CIS}/api/Auth/GetToken", payload)
        got = find_token(body.get("data")) if isinstance(body, dict) else None
        rec("B1", "api/Auth/GetToken (credential that 000000, 1 lan dung)",
            {"Account": "000000", "Password": "***md5***", "TokenType": "CIS"},
            st, body, note="token_obtained=%s" % bool(got))
        if body.get("code") == 10000 and got:
            token, token_kind = got, "GetToken CIS.API (credential 000000)"
        else:
            print("FATAL: GetToken that bai, DUNG (0 retry).")
            with open(OUT, "w", encoding="utf-8") as f:
                json.dump({"token_kind": None, "results": RESULTS},
                          f, ensure_ascii=False, indent=2)
            sys.exit(4)

    print(f"[TOKEN] loai token dung cho 6 endpoint: {token_kind}")
    base = lambda: envelope(token, token_type)

    # --- 6 endpoint ---
    # E1: MzBespeakRegisterQuery (blh+zjh+kh day du)
    p = {"blh": "11000", "zjh": "142726200001010001", "kh": "10000", "zjlx": 1}
    b = dict(p); b.update(base())
    st, body = post(f"{CIS}/api/MzBespeakRegister/MzBespeakRegisterQuery", b)
    rec("E1a", "api/MzBespeakRegister/MzBespeakRegisterQuery",
        {"blh": "11000", "zjh": "***", "kh": "10000", "zjlx": 1}, st, body,
        note="DB doi chieu: Newtouch_CIS..mz_yygh 0 dong (tat ca), xt_bespeakRegister 0 dong")
    # E1b: blh-only -> zjh [Required] => ky vong validation 40004
    p = {"blh": "11000"}
    b = dict(p); b.update(base())
    st, body = post(f"{CIS}/api/MzBespeakRegister/MzBespeakRegisterQuery", b)
    rec("E1b", "api/MzBespeakRegister/MzBespeakRegisterQuery (blh-only)",
        {"blh": "11000"}, st, body, note="zjh la [Required] -> ky vong ZJH_IS_REQUIRED")

    # E2: Scheduling
    for pid, reg_date in (("E2a", "2026-12-13"), ("E2b", "2024-10-22")):
        p = {"ksCode": "KS01", "ysgh": "000000", "regDate": reg_date + "T00:00:00",
             "regTime": ""}
        b = dict(p); b.update(base())
        st, body = post(f"{CIS}/api/MzBespeakRegister/MzBespeakRegisterSchedulingQuery", b)
        rec(pid, "api/MzBespeakRegister/MzBespeakRegisterSchedulingQuery",
            {"ksCode": "KS01", "ysgh": "000000", "regDate": reg_date}, st, body,
            note="DB doi chieu: xt_bespeakRegister 0 dong")

    # E3: Count
    for pid, reg_date, reg_time in (("E3a", "2026-12-13", ""),
                                    ("E3b", "2024-10-22", "08:00")):
        p = {"ksCode": "KS01", "ysgh": "000000", "regDate": reg_date + "T00:00:00",
             "regTime": reg_time}
        b = dict(p); b.update(base())
        st, body = post(f"{CIS}/api/MzBespeakRegister/MzAlreadyBespeakRegisterCountQuery", b)
        rec(pid, "api/MzBespeakRegister/MzAlreadyBespeakRegisterCountQuery",
            {"ksCode": "KS01", "ysgh": "000000", "regDate": reg_date,
             "regTime": reg_time}, st, body,
            note="DB doi chieu: xt_bespeakRegister 0 dong -> service tra null")

    # E4: PatientTreatmentInfoQuery
    for pid, mzh in (("E4a", "2410221410001"), ("E4b", "2410150920001")):
        p = {"mzh": mzh, "OrganizeId": ORG}
        b = dict(p); b.update(base())
        st, body = post(f"{CIS}/api/PatientSeekingInfo/PatientTreatmentInfoQuery", b)
        rec(pid, "api/PatientSeekingInfo/PatientTreatmentInfoQuery",
            {"mzh": mzh, "OrganizeId": ORG}, st, body,
            note="DB doi chieu: Newtouch_CIS..xt_jz zt=1 co 3 dong")

    # E5: InpatientBaseInfo
    p = {"zyh": "01000", "xm": "A Binh", "OrganizeId": ORG}
    b = dict(p); b.update(base())
    st, body = post(f"{CIS}/api/PatInfo/InpatientBaseInfo", b)
    rec("E5a", "api/PatInfo/InpatientBaseInfo",
        {"zyh": "01000", "xm": "A Binh", "OrganizeId": ORG}, st, body,
        note="DB doi chieu: Newtouch_CIS..zy_brxxk zt=1 co 1 dong (01000/A Binh)")
    p = {"zyh": "01000", "xm": "Sai Ten", "OrganizeId": ORG}
    b = dict(p); b.update(base())
    st, body = post(f"{CIS}/api/PatInfo/InpatientBaseInfo", b)
    rec("E5b", "api/PatInfo/InpatientBaseInfo (xm sai)",
        {"zyh": "01000", "xm": "Sai Ten", "OrganizeId": ORG}, st, body,
        note="ky vong data null, code 10000")

    # E6: GetBaShData — CHI 1 LAN, zyh demo 01000, GetMAC="" (rong ->
    # AuditInterface return som, KHONG ghi audit, KHONG goi webservice ngoai;
    # usp_zy_QueryBash chi doc, mr_basy 0 dong voi zyh 01000 -> me==null ->
    # GetBashData return "" truoc khi cham AuditInterface)
    p = {"orgId": ORG, "zyh": "01000", "rygh": "000000",
         "username": "000000", "GetMAC": ""}
    b = dict(p); b.update(base())
    st, body = post(f"{CIS}/api/Review/GetBaShData", b)
    rec("E6", "api/Review/GetBaShData",
        {"orgId": ORG, "zyh": "01000", "rygh": "000000", "username": "000000",
         "GetMAC": ""}, st, body,
        note="chi goi 1 lan; GetMAC rong + mr_basy 0 dong -> khong ghi audit; "
             "action khong set resp.data (xem code ReviewController)")

    # --- Phu dinh: auth chan that ---
    p = {"blh": "11000", "zjh": "142726200001010001", "kh": "10000"}
    b = dict(p); b.update({"TokenType": "CIS", "Timestamp": now_ts()})  # khong Token
    st, body = post(f"{CIS}/api/MzBespeakRegister/MzBespeakRegisterQuery", b)
    rec("N1", "api/MzBespeakRegister/MzBespeakRegisterQuery (khong token)",
        {"blh": "11000"}, st, body, note="ky vong 40004 TOKEN_IS_REQUIRED")
    p = {"blh": "11000", "zjh": "142726200001010001", "kh": "10000"}
    b = dict(p); b.update({"Token": token, "TokenType": "CIS"})  # khong Timestamp
    st, body = post(f"{CIS}/api/MzBespeakRegister/MzBespeakRegisterQuery", b)
    rec("N2", "api/MzBespeakRegister/MzBespeakRegisterQuery (thieu Timestamp)",
        {"blh": "11000"}, st, body, note="ky vong 40004 TIMESTAMP_IS_REQUIRED")
    p = {"blh": "11000", "zjh": "142726200001010001", "kh": "10000"}
    b = dict(p); b.update({"Token": token, "TokenType": "WRONG",
                           "Timestamp": now_ts()})
    st, body = post(f"{CIS}/api/MzBespeakRegister/MzBespeakRegisterQuery", b)
    rec("N3", "api/MzBespeakRegister/MzBespeakRegisterQuery (sai TokenType)",
        {"blh": "11000"}, st, body, note="ky vong 40004 TOKEN_TYPE_NOT_MATCH")

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"token_kind": token_kind, "token_type_used": token_type,
                   "org_id": ORG, "results": RESULTS},
                  f, ensure_ascii=False, indent=2)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
