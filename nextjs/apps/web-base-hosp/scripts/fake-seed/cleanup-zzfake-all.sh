#!/usr/bin/env bash
# cleanup-zzfake-all.sh — dieu phoi cleanup toan bo ZZFAKE
# web-base-hosp (dot-3098). MAC DINH CHAY KHO: khong doi so
# hoac --dry-run chi in ke hoach theo thu tu, KHONG goi
# rs2-sql.sh, KHONG ghi DB. Tu dot-3104 MOI cleanup trong danh
# sach deu co @DryRun = 1 noi bo (ke ca khi chay truc tiep tung
# file); wrapper la lop cong thu hai va khong goi script nao o
# che do kho.
#   --verify   chi chay verify CHI DOC tung ho + all-zero.
#   --execute  chay cleanup that theo thu tu roi verify;
#              bat buoc ZZFAKE_CLEANUP_EXECUTE=1 tuong minh,
#              thieu la tu choi (exit 2). Moi cleanup @DryRun
#              duoc sao sang file tam va doi dung mot dong
#              "@DryRun bit = 1" thanh 0; ban goc khong bi sua.
# Chi parent chay --execute sau demo, truoc go-live, khi da
# sao luu DB demo va tat co moi truong demo. Slice dot-3098
# khong chay --verify/--execute (khong ghi DB).
# dot-3110: chi nhan 0 hoac 1 doi so. Thua doi so (vi du
# "--execute extra" hay "--dry-run --execute") bi TU CHOI
# exit 2 truoc moi lenh goi DB, ke ca khi da co co xac nhan:
# doi so mo ho khong bao gio duoc hieu thanh chay that. Co
# ZZFAKE_CLEANUP_EXECUTE=1 mot minh (khong --execute) van la
# chay kho mac dinh.
# dot-3116: PREFLIGHT truoc moi lenh goi DB o ca ba che do.
# Truoc dot-3116, loi (thieu file, co kho sai, rs2-sql.sh
# khong chay duoc) chi lo ra GIUA --execute, sau khi vai
# cleanup da ghi that: cleanup nua voi. Nay kiem tra truoc:
# du 9 cleanup + 10 verify ton tai; moi cleanup co dung mot
# khai bao "DECLARE @DryRun bit = 1;" va khong co khai bao
# = 0; moi verify chi doc (khong lenh ghi trong dong code,
# EXEC chi la sp_executesql mang SELECT); rs2-sql.sh chay
# duoc (tru che do kho, khong can DB). --execute chuan bi va
# kiem chung CA 9 file tam da lat co TRUOC lenh goi DB dau
# tien; khong con nhanh chay cleanup khong lat co. Preflight
# loi la TU CHOI exit 2 voi 0 lenh goi DB.
# dot-3125: dong ba khe ho hinh thuc con lai. (1) Quet verify
# chi doc KHONG phan biet hoa thuong: T-SQL khong phan biet
# hoa thuong nen "delete ..." hay "exec sp_executesql
# N'delete ...'" chu thuong truoc day lot qua grep hoa.
# (2) Tu choi moi lenh gan lai @DryRun (SET @DryRun ... ke
# ca chu thuong/khong cach, va SELECT @DryRun = ...) trong
# cleanup: DECLARE = 1 dung mot dong chua du, SET = 0 sau do
# bien chay truc tiep thanh ghi that, SET = 1 vo hieu hoa
# --execute thanh thanh cong gia. (3) Kiem ke fake-seed la:
# moi tep *.sql (ke ca duoi .SQL hoa) trong thu muc nay phai
# nam trong so da biet 9 cleanup + 10 verify + 7 seed; tep
# SQL la (ho ZZFAKE moi chua vao so, chua co cleanup/verify/
# all-zero) la TU CHOI o ca ba che do, ke ca chay kho.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RS2_SQL="${RS2_SQL:-$HOME/workspace/rs2-sql.sh}"
DB="NewtouchHIS_Base"

# Thu tu an toan theo phu thuoc: co must-change -> vai tro
# demo -> chuyen gia hoi chan -> cap quyen 149 -> menu 146 ->
# tai khoan root 142 (gom khoa/phong ma ZZFAKE) -> to chuc
# 137/TOP (sau khi user/staff/dept tham chieu da don) ->
# 153 truoc 139 (153 sua mien gia tri dong 139).
CLEANUPS=(
  cleanup-zzfake-must-change.sql
  cleanup-demo-zzfake3036.sql
  cleanup-zzfake169-consult.sql
  cleanup-zzfake149-isroot-grant.sql
  cleanup-zzfake146-menu.sql
  cleanup-zzfake142-root.sql
  cleanup-zzfake137-top.sql
  cleanup-zzfake153.sql
  cleanup-zzfake139.sql
)
VERIFIES=(
  verify-zzfake-must-change.sql
  verify-demo-zzfake3036.sql
  verify-zzfake169-consult.sql
  verify-zzfake149-isroot-grant.sql
  verify-zzfake146-menu.sql
  verify-zzfake142-root.sql
  verify-zzfake137-top.sql
  verify-zzfake153.sql
  verify-zzfake139.sql
  verify-zzfake-all-zero.sql
)
# dot-3104: ca 9 cleanup deu co @DryRun noi bo mac dinh 1.
DRYRUN_SCRIPTS=" cleanup-zzfake-must-change.sql cleanup-demo-zzfake3036.sql cleanup-zzfake169-consult.sql cleanup-zzfake149-isroot-grant.sql cleanup-zzfake146-menu.sql cleanup-zzfake142-root.sql cleanup-zzfake137-top.sql cleanup-zzfake153.sql cleanup-zzfake139.sql "
# dot-3125: so seed da biet (wrapper khong bao gio goi seed,
# nhung kiem ke de ho ZZFAKE moi khong lot ngoai so). Cung
# 9 cleanup + 10 verify o tren la toan bo 26 tep SQL hop le.
SEEDS=(
  seed-demo-zzfake3036.sql
  seed-zzfake139.sql
  seed-zzfake142-root.sql
  seed-zzfake146-menu.sql
  seed-zzfake149-isroot-grant.sql
  seed-zzfake153.sql
  seed-zzfake169-consult.sql
)

fail_preflight() {
  echo "TU CHOI (preflight dot-3116): $1; 0 lenh goi DB." >&2
  exit 2
}

# Dem so lan xuat hien cua mot chuoi co dinh trong file.
count_fixed() {
  local n
  n="$(grep -o -F "$2" "$1" | wc -l || true)"
  echo "${n//[[:space:]]/}"
}

preflight_inventory() {
  local f n1 n0 path base lower known code
  for f in "${CLEANUPS[@]}" "${VERIFIES[@]}" "${SEEDS[@]}"; do
    [ -f "$SCRIPT_DIR/$f" ] || fail_preflight "thieu file $f"
  done
  # dot-3125 kiem ke fake-seed la: tep SQL nao trong thu muc
  # nay khong nam trong so 26 tep da biet deu bi tu choi.
  # Ho ZZFAKE moi phai vao so (cleanup + verify + all-zero +
  # tai lieu) truoc khi bat ky che do nao duoc chay; khong
  # de seed la tao dong gia ma cleanup khong don, all-zero
  # khong dem. Duoi tep xet khong phan biet hoa thuong.
  known=" ${CLEANUPS[*]} ${VERIFIES[*]} ${SEEDS[*]} "
  for path in "$SCRIPT_DIR"/*; do
    [ -f "$path" ] || continue
    base="${path##*/}"
    lower="${base,,}"
    case "$lower" in
      *.sql)
        case "$known" in
          *" $base "*) ;;
          *) fail_preflight "file fake-seed la ngoai so dot-3125: $base" ;;
        esac
        ;;
    esac
  done
  for f in "${CLEANUPS[@]}"; do
    # Moi cleanup phai nam trong danh sach lat co; ngoai danh
    # sach thi khong bao gio chay thang khong lat co.
    case "$DRYRUN_SCRIPTS" in
      *" $f "*) ;;
      *) fail_preflight "$f khong nam trong DRYRUN_SCRIPTS" ;;
    esac
    n1="$(count_fixed "$SCRIPT_DIR/$f" 'DECLARE @DryRun bit = 1;')"
    n0="$(count_fixed "$SCRIPT_DIR/$f" 'DECLARE @DryRun bit = 0;')"
    [ "$n1" = "1" ] || fail_preflight "$f co $n1 khai bao @DryRun bit = 1, can dung 1"
    [ "$n0" = "0" ] || fail_preflight "$f da co khai bao @DryRun bit = 0, khong con chay kho mac dinh"
    # Cum lat co phai duy nhat toan file de sed lat dung dong
    # khai bao, khong lat nham dong chu thich hay chuoi.
    n1="$(count_fixed "$SCRIPT_DIR/$f" '@DryRun bit = 1')"
    [ "$n1" = "1" ] || fail_preflight "$f co $n1 cum '@DryRun bit = 1', can dung 1"
    # dot-3125: cam gan lai @DryRun sau khai bao, moi dang
    # hoa/thuong va khoang cach (SET @DryRun = 0, set
    # @dryrun=0, SELECT @DryRun = 1). Chi xet dong code,
    # bo dong chu thich SQL nguyen dong.
    code="$(grep -vE '^[[:space:]]*--' "$SCRIPT_DIR/$f" || true)"
    if printf '%s' "$code" | tr '\n' ' ' | grep -Eqi '\b(SET|SELECT)[[:space:]]+@DryRun[[:space:]]*='; then
      fail_preflight "$f chua lenh gan lai @DryRun (SET/SELECT @DryRun =), dot-3125 tu choi"
    fi
  done
}

preflight_verify_readonly() {
  local f code bad
  for f in "${VERIFIES[@]}"; do
    # Bo dong chu thich SQL: chi xet dong code that.
    code="$(grep -vE '^[[:space:]]*--' "$SCRIPT_DIR/$f" || true)"
    # dot-3125: moi quet duoi day KHONG phan biet hoa thuong
    # (T-SQL cung vay): delete/DeLeTe/exec chu thuong khong
    # con lot qua nhu truoc dot-3125.
    if printf '%s\n' "$code" | grep -Eqi '\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|BACKUP|RESTORE|DBCC)\b'; then
      fail_preflight "$f chua lenh ghi/DDL, verify phai chi doc"
    fi
    if printf '%s\n' "$code" | grep -Eqi '\bSELECT\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua SELECT INTO tao bang, verify phai chi doc"
    fi
    # Moi EXEC phai la sp_executesql va payload mo dau SELECT.
    bad="$(printf '%s\n' "$code" | grep -Ei '\bEXEC(UTE)?\b' | grep -vi 'sp_executesql' || true)"
    [ -z "$bad" ] || fail_preflight "$f chua EXEC khong phai sp_executesql"
    # Payload co the nam o dong ke tiep: dem tren ban da noi
    # dong, moi sp_executesql phai di kem N'SELECT ngay sau,
    # khong phan biet hoa thuong o ca ten thu tuc lan payload.
    local n_exec n_sel
    n_exec="$(printf '%s' "$code" | grep -oi 'sp_executesql' | wc -l || true)"
    n_sel="$(printf '%s' "$code" | tr '\n' ' ' | grep -oiE "sp_executesql[[:space:]]+N'SELECT" | wc -l || true)"
    [ "${n_exec//[[:space:]]/}" = "${n_sel//[[:space:]]/}" ] || fail_preflight "$f chua sp_executesql khong mang SELECT"
  done
}

preflight_rs2() {
  case "$RS2_SQL" in
    */*) [ -x "$RS2_SQL" ] || fail_preflight "rs2-sql.sh khong chay duoc: $RS2_SQL" ;;
    *) command -v "$RS2_SQL" >/dev/null 2>&1 || fail_preflight "khong tim thay lenh $RS2_SQL" ;;
  esac
}

if [ "$#" -gt 1 ]; then
  echo "TU CHOI: chi nhan 0 hoac 1 doi so [--dry-run|--verify|--execute]; thua doi so khong chay gi ca." >&2
  exit 2
fi
mode="${1:---dry-run}"
case "$mode" in
  --dry-run)
    preflight_inventory
    preflight_verify_readonly
    echo "DRY-RUN (mac dinh): chi in ke hoach, 0 ghi DB, khong goi rs2-sql.sh"
    echo "PREFLIGHT OK (dot-3116): du 9 cleanup + 10 verify, moi cleanup dung mot co kho @DryRun = 1, verify chi doc."
    echo "PREFLIGHT dot-3125: kiem ke du 7 seed, khong file SQL la ngoai so 26 tep, khong SET @DryRun, quet verify khong phan biet hoa thuong."
    echo "Thu tu cleanup khi parent chay --execute:"
    i=1
    for f in "${CLEANUPS[@]}"; do echo "  $i. $f"; i=$((i + 1)); done
    echo "Sau cleanup chay verify chi doc:"
    for f in "${VERIFIES[@]}"; do echo "  - $f"; done
    echo "Moi cleanup mac dinh @DryRun = 1 noi bo (dot-3104), chay truc tiep cung 0 ghi DB."
    echo "Chi go-live khi verify-zzfake-all-zero.sql bao total = 0 (tru Sys_Log)."
    ;;
  --verify)
    preflight_inventory
    preflight_verify_readonly
    preflight_rs2
    for f in "${VERIFIES[@]}"; do
      echo "== verify (chi doc): $f"
      "$RS2_SQL" -d "$DB" -i "$SCRIPT_DIR/$f"
    done
    ;;
  --execute)
    if [ "${ZZFAKE_CLEANUP_EXECUTE:-}" != "1" ]; then
      echo "TU CHOI: --execute can ZZFAKE_CLEANUP_EXECUTE=1 tuong minh (parent, sau sao luu DB demo)." >&2
      exit 2
    fi
    preflight_inventory
    preflight_verify_readonly
    preflight_rs2
    # Chuan bi va kiem chung CA 9 file tam truoc lenh goi DB
    # dau tien: loi o file cuoi cung cung khong de lai cleanup
    # nua voi. Ban goc khong bi sua, khong nhanh nao chay
    # cleanup ma khong lat co.
    tmp_files=()
    cleanup_tmp() {
      if [ "${#tmp_files[@]}" -gt 0 ]; then rm -f "${tmp_files[@]}"; fi
    }
    trap cleanup_tmp EXIT
    for f in "${CLEANUPS[@]}"; do
      tmp="$(mktemp)"
      tmp_files+=("$tmp")
      sed 's/@DryRun bit = 1/@DryRun bit = 0/' "$SCRIPT_DIR/$f" > "$tmp"
      n0="$(count_fixed "$tmp" 'DECLARE @DryRun bit = 0;')"
      n1="$(count_fixed "$tmp" '@DryRun bit = 1')"
      [ "$n0" = "1" ] || fail_preflight "file tam cua $f co $n0 khai bao @DryRun bit = 0 sau khi lat, can dung 1"
      [ "$n1" = "0" ] || fail_preflight "file tam cua $f con cum '@DryRun bit = 1' sau khi lat"
    done
    echo "PREFLIGHT OK (dot-3116): 9 file tam da lat co va kiem chung truoc lenh goi DB dau tien."
    idx=0
    for f in "${CLEANUPS[@]}"; do
      echo "== cleanup that: $f"
      "$RS2_SQL" -d "$DB" -i "${tmp_files[$idx]}"
      idx=$((idx + 1))
    done
    for f in "${VERIFIES[@]}"; do
      echo "== verify sau cleanup (chi doc): $f"
      "$RS2_SQL" -d "$DB" -i "$SCRIPT_DIR/$f"
    done
    ;;
  *)
    echo "Cach dung: $0 [--dry-run|--verify|--execute]" >&2
    exit 2
    ;;
esac
