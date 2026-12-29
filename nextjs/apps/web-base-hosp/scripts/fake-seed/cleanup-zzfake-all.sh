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

if [ "$#" -gt 1 ]; then
  echo "TU CHOI: chi nhan 0 hoac 1 doi so [--dry-run|--verify|--execute]; thua doi so khong chay gi ca." >&2
  exit 2
fi
mode="${1:---dry-run}"
case "$mode" in
  --dry-run)
    echo "DRY-RUN (mac dinh): chi in ke hoach, 0 ghi DB, khong goi rs2-sql.sh"
    echo "Thu tu cleanup khi parent chay --execute:"
    i=1
    for f in "${CLEANUPS[@]}"; do echo "  $i. $f"; i=$((i + 1)); done
    echo "Sau cleanup chay verify chi doc:"
    for f in "${VERIFIES[@]}"; do echo "  - $f"; done
    echo "Moi cleanup mac dinh @DryRun = 1 noi bo (dot-3104), chay truc tiep cung 0 ghi DB."
    echo "Chi go-live khi verify-zzfake-all-zero.sql bao total = 0 (tru Sys_Log)."
    ;;
  --verify)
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
    tmp_files=()
    cleanup_tmp() { rm -f "${tmp_files[@]}"; }
    trap cleanup_tmp EXIT
    for f in "${CLEANUPS[@]}"; do
      echo "== cleanup that: $f"
      if [[ "$DRYRUN_SCRIPTS" == *" $f "* ]]; then
        tmp="$(mktemp)"
        tmp_files+=("$tmp")
        sed 's/@DryRun bit = 1/@DryRun bit = 0/' "$SCRIPT_DIR/$f" > "$tmp"
        grep -q '@DryRun bit = 0' "$tmp"
        "$RS2_SQL" -d "$DB" -i "$tmp"
      else
        "$RS2_SQL" -d "$DB" -i "$SCRIPT_DIR/$f"
      fi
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
