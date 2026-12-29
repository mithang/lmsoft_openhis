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
# dot-3133: bit khe hinh thuc da dong (SELECT INTO xuong
# dong/comment, SET/SELECT @DryRun compound va comment chen,
# FETCH INTO, OUTPUT). Preflight chuan hoa ma SQL truoc khi
# quet: bo comment dong va comment khoi (ke ca long nhau)
# nhung giu nguyen chuoi ky tu (dau comment trong chuoi khong
# an ma that sau chuoi), roi noi dong. Verify cam SELECT
# INTO / FETCH INTO / OUTPUT INTO o moi dang xuong dong hay
# comment chen; tham so OUTPUT cua sp_executesql (khong co
# INTO) van hop le. Cleanup cam gan lai @DryRun qua SET/
# SELECT compound (SET @x = 1, @DryRun = 0), comment chen
# quanh SET/@DryRun/dau =, FETCH ... INTO @DryRun, tham so
# @DryRun OUTPUT va OUTPUT ... INTO; DECLARE @DryRun phai
# dung mot lan. Can perl cho buoc chuan hoa; thieu perl la
# TU CHOI, khong quet thieu roi cho qua.
# dot-3138: bit khe EXEC cung dong, dau cham phay trong
# chuoi va lenh quan tri/rowset ngoai. (1) Truoc day quet
# EXEC cua verify xet tung dong va loai dong chua
# sp_executesql, nen "EXEC sp_executesql N'SELECT 1'; EXEC
# xp_cmdshell ..." cung dong lot qua, ke ca EXEC thu hai
# trong payload va EXECUTE(@sql). Nay ba so dem tren ban
# chuan hoa phai bang nhau: token EXEC/EXECUTE, token
# sp_executesql va dang hop le EXEC [sys.|dbo.]
# sp_executesql N'SELECT (verify) hay EXEC sp_executesql
# (cleanup, payload co the la @sql); chen chuoi/dinh danh
# gia mao khong can bang duoc vi moi dang gia deu tang ca
# ba so dem, EXEC that xau chi tang so dem thu nhat.
# (2) Dau cham phay trong chuoi/dinh danh duoc chuan hoa
# thanh khoang trang (chi trong ban quet, tep goc khong
# doi) nen khong con cat dut cac quet [^;]*: SELECT ';'
# INTO, SET @x = ';', @DryRun = 0 va DECLARE @x = ';',
# @DryRun bit = 0 deu bi tu choi. (3) Verify va cleanup
# cam SHUTDOWN/KILL/CHECKPOINT/OPENROWSET/OPENQUERY/
# OPENDATASOURCE (khong ghi nhung pha hoai/doc ngoai DB)
# va USE chi duoc toi NewtouchHIS_Base.
# dot-3152: bit bon khe con lai da chung minh tren ban sao
# tam o co so d9570ea55. (1) Gan compound @DryRun: quet cu
# chi bat "@DryRun =" nen "SET @DryRun -= 1;" va
# "SELECT @DryRun -= 1;" lat co kho 1 thanh 0 ma van qua
# preflight; nay moi toan tu gan compound (+= -= *= /= %=
# &= |= ^=) truc tiep va trong danh sach compound deu bi
# tu choi. (2) Ma hoa: tep verify nguyen ban UTF-16 co BOM
# chua DELETE lot qua moi quet byte ASCII (chu cai cach
# nhau bang byte NUL) trong khi sqlcmd doc tep Unicode;
# nay ca 26 tep SQL trong so khong duoc chua byte NUL hay
# BOM (UTF-8/UTF-16/UTF-32), chi UTF-8 khong BOM. (3) Kiem
# ke de quy: tep .sql an (.evil.sql), trong thu muc con,
# dang lien ket hay duoi kep (.sql.bak) truoc day khong bi
# thay vi glob chi xet cap tren cung; nay moi tep o bat ky
# dau duoi fake-seed ma ten chua ".sql" phai la dung mot
# trong 26 tep cap tren cung da biet, va tep an cap tren
# cung bi tu choi. (4) Verify cam them DENY, DISABLE/
# ENABLE TRIGGER, WAITFOR, RECONFIGURE, RAISERROR, SETUSER
# va goi y khoa UPDLOCK/XLOCK/TABLOCKX/HOLDLOCK (khong ghi
# dong nhung doi quyen/trigger, treo, doi cau hinh hay giu
# khoa ghi); cleanup cam them WAITFOR/RECONFIGURE.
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
  # Dem bang bash thuan, khong spawn grep/wc cho tung tep:
  # preflight chay o ca ba che do nen phai nhanh duoi tai.
  local content n=0
  content="$(<"$1")"
  while [[ "$content" == *"$2"* ]]; do
    content="${content#*"$2"}"
    n=$((n + 1))
  done
  echo "$n"
}

# dot-3133: chuan hoa ma SQL de quet hinh thuc khong bi
# xuong dong/comment danh lua. Bo comment -- den cuoi dong
# va comment khoi /* */ (long nhau), thay bang khoang trang;
# giu nguyen chuoi '...' (ke ca '' thoat), dinh danh [...]
# va "..." nen dau comment trong chuoi/dinh danh khong an
# ma that phia sau, va tu khoa trong chuoi van bi quet nhu
# truoc. Khong phai trinh phan tich T-SQL day du.
# Dem so khop cua mot bieu thuc grep -E khong phan biet hoa
# thuong trong chuoi da noi dong (dot-3138).
count_matches() {
  local n
  n="$(printf '%s' "$1" | grep -oiE "$2" | wc -l || true)"
  echo "${n//[[:space:]]/}"
}

declare -A NORMALIZED_CODE=()
load_normalized_code() {
  # Mot lan goi perl duy nhat chuan hoa ca 26 tep SQL trong
  # so (9 cleanup + 10 verify + 7 seed, seed chi kiem ma
  # hoa dot-3152); ban ghi cach nhau bang RS/US, hai ky tu dieu
  # khien nay bi thay bang khoang trang trong ban chuan hoa
  # nen khong the gia mao ranh gioi ban ghi.
  command -v perl >/dev/null 2>&1 || fail_preflight "thieu perl cho chuan hoa preflight dot-3133"
  local record name
  while IFS= read -r -d $'\x1e' record; do
    name="${record%%$'\x1f'*}"
    NORMALIZED_CODE["$name"]="${record#*$'\x1f'}"
  done < <(perl - "$@" <<'PERL'
use strict;
use warnings;
for my $file (@ARGV) {
  open(my $fh, '<', $file) or die "open $file: $!";
  local $/;
  my $src = <$fh>;
  close($fh);
  $src = '' unless defined $src;
  # dot-3152: tu choi byte NUL va BOM moi dang. Tep UTF-16
  # chua DELETE lot qua quet ASCII vi chu cai cach nhau
  # bang NUL, nhung sqlcmd van doc tep Unicode co BOM; tep
  # trong so chi duoc la UTF-8 khong BOM, khong NUL.
  die "tep $file chua byte NUL (ma hoa la, dot-3152)"
    if index($src, "\0") >= 0;
  die "tep $file chua BOM (ma hoa la, dot-3152)"
    if $src =~ /\A(?:\xEF\xBB\xBF|\xFF\xFE|\xFE\xFF)/;
  my $out = '';
  my $i = 0;
  my $len = length($src);
  while ($i < $len) {
    my $two = substr($src, $i, 2);
    if ($two eq '--') {
      my $nl = index($src, "\n", $i);
      if ($nl < 0) { $out .= ' '; last; }
      $out .= " \n";
      $i = $nl + 1;
      next;
    }
    if ($two eq '/*') {
      my $depth = 1;
      $i += 2;
      while ($i < $len && $depth > 0) {
        my $pair = substr($src, $i, 2);
        if ($pair eq '/*') { $depth++; $i += 2; }
        elsif ($pair eq '*/') { $depth--; $i += 2; }
        else { $i++; }
      }
      $out .= ' ';
      next;
    }
    my $ch = substr($src, $i, 1);
    if ($ch eq "'" || $ch eq '"' || $ch eq '[') {
      my $close = $ch eq '[' ? ']' : $ch;
      $out .= $ch;
      $i++;
      while ($i < $len) {
        my $c = substr($src, $i, 1);
        # dot-3138: ';' trong chuoi/dinh danh khong phai
        # ranh gioi lenh; thay bang khoang trang trong ban
        # quet de khong cat dut cac quet [^;]* (SELECT ';'
        # INTO, SET @x = ';', @DryRun = 0). Tep goc va
        # payload thuc thi khong bi doi.
        $out .= $c eq ';' ? ' ' : $c;
        $i++;
        if ($c eq $close) {
          if ($i < $len && substr($src, $i, 1) eq $close) {
            $out .= $close;
            $i++;
            next;
          }
          last;
        }
      }
      next;
    }
    $out .= $ch;
    $i++;
  }
  $out =~ tr/\x1e\x1f/  /;
  my $base = $file;
  $base =~ s{.*/}{};
  print $base . "\x1f" . $out . "\x1e";
}
PERL
  )
  [ "${#NORMALIZED_CODE[@]}" = "$#" ] || fail_preflight "chuan hoa dot-3133 thieu tep (${#NORMALIZED_CODE[@]}/$#)"
}

preflight_inventory() {
  local f n1 n0 path rel base lower known code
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
  # dot-3152: kiem ke de quy ke ca tep an, thu muc con va
  # lien ket. Moi tep ma ten chua ".sql" (ke ca .sql.bak,
  # .SQL hoa, .evil.sql an, sub/evil.sql) phai la dung mot
  # trong 26 tep cap tren cung da biet; tep an cap tren
  # cung duoi nao cung bi tu choi. Tep khong phai SQL trong
  # thu muc con (vi du chuong trinh gia lap cua khoa test)
  # khong nam trong kiem ke nay va wrapper khong bao gio
  # goi chung; gioi han ghi thang trong tai lieu dot-3152.
  command -v find >/dev/null 2>&1 || fail_preflight "thieu find cho kiem ke de quy dot-3152"
  while IFS= read -r -d '' path; do
    rel="${path#"$SCRIPT_DIR"/}"
    base="${path##*/}"
    lower="${base,,}"
    case "$rel" in
      .*) fail_preflight "file fake-seed an ngoai so dot-3152: $rel" ;;
    esac
    case "$lower" in
      *.sql*)
        case "$known" in
          *" $rel "*) ;;
          *) fail_preflight "file fake-seed la ngoai so dot-3125: $rel (kiem ke de quy dot-3152)" ;;
        esac
        ;;
    esac
  done < <(find "$SCRIPT_DIR" \( -type f -o -type l \) -print0)
  load_normalized_code "${CLEANUPS[@]/#/$SCRIPT_DIR/}" "${VERIFIES[@]/#/$SCRIPT_DIR/}" "${SEEDS[@]/#/$SCRIPT_DIR/}"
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
    # dot-3125 + dot-3133: cam gan lai @DryRun sau khai bao
    # o moi dang: SET/SELECT truc tiep, compound sau dau
    # phay (SET @x = 1, @DryRun = 0 ke ca bieu thuc chua dau
    # phay), comment chen quanh SET/@DryRun/dau =, FETCH
    # ... INTO @DryRun (ke ca danh sach compound), tham so
    # @DryRun OUTPUT cua sp_executesql/thu tuc, OUTPUT ...
    # INTO, va DECLARE @DryRun lan thu hai (compound hay
    # comment chen). Quet tren ban da chuan hoa comment va
    # noi dong; so sanh CASE WHEN @DryRun = 1 hop le khong
    # bi cam vi khong dung sau SET/SELECT truc tiep hay sau
    # dau phay trong lenh SET/SELECT.
    code="${NORMALIZED_CODE[$f]//$'\n'/ }"
    # Quet nhanh mot grep hop nhat; chi khi trung moi quet
    # tung dang de bao ly do cu the o duoi.
    # dot-3152: toan tu gan compound cung la gan lai:
    # SET @DryRun -= 1 lat 1 thanh 0, SELECT @DryRun += 1
    # vo hieu hoa --execute; ca hai dang truc tiep va trong
    # danh sach compound sau dau phay deu bi tu choi.
    if printf '%s' "$code" | grep -Eqi '\b(SET|SELECT)[[:space:]]+@DryRun[[:space:]]*(\+=|-=|\*=|/=|%=|&=|\|=|\^=|=)|\b(SET|SELECT)\b[^;]*,[[:space:]]*@DryRun[[:space:]]*(\+=|-=|\*=|/=|%=|&=|\|=|\^=|=)|\bFETCH\b[^;]*\bINTO\b[^;]*@DryRun\b|@DryRun[[:space:]]+OUTPUT\b|\bOUTPUT\b[^;]*\bINTO\b'; then
    if printf '%s' "$code" | grep -Eqi '\b(SET|SELECT)[[:space:]]+@DryRun[[:space:]]*(\+=|-=|\*=|/=|%=|&=|\|=|\^=)'; then
      fail_preflight "$f chua lenh gan compound @DryRun (SET/SELECT @DryRun -= ...), dot-3152 tu choi"
    fi
    if printf '%s' "$code" | grep -Eqi '\b(SET|SELECT)[[:space:]]+@DryRun[[:space:]]*='; then
      fail_preflight "$f chua lenh gan lai @DryRun (SET/SELECT @DryRun =), dot-3125 tu choi"
    fi
    if printf '%s' "$code" | grep -Eqi '\b(SET|SELECT)\b[^;]*,[[:space:]]*@DryRun[[:space:]]*(\+=|-=|\*=|/=|%=|&=|\|=|\^=|=)'; then
      fail_preflight "$f chua lenh gan lai @DryRun compound (SET/SELECT ..., @DryRun =), dot-3133 tu choi (dot-3152 gom ca gan compound)"
    fi
    if printf '%s' "$code" | grep -Eqi '\bFETCH\b[^;]*\bINTO\b[^;]*@DryRun\b'; then
      fail_preflight "$f chua FETCH INTO @DryRun gan lai co kho, dot-3133 tu choi"
    fi
    if printf '%s' "$code" | grep -Eqi '@DryRun[[:space:]]+OUTPUT\b'; then
      fail_preflight "$f chua tham so @DryRun OUTPUT gan lai co kho, dot-3133 tu choi"
    fi
    if printf '%s' "$code" | grep -Eqi '\bOUTPUT\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua OUTPUT INTO, dot-3133 tu choi"
    fi
    fail_preflight "$f chua lenh gan lai @DryRun, dot-3133 tu choi"
    fi
    n1="$(printf '%s' "$code" | grep -oiE '\bDECLARE\b[^;]*@DryRun\b' | wc -l || true)"
    [ "${n1//[[:space:]]/}" = "1" ] || fail_preflight "$f co ${n1//[[:space:]]/} khai bao DECLARE @DryRun sau chuan hoa dot-3133, can dung 1"
    # dot-3138: ky luat EXEC cho cleanup nhu verify (payload
    # sp_executesql co the la @sql hoac N'...'): ba so dem
    # token EXEC/EXECUTE, token sp_executesql va dang hop le
    # phai bang nhau, nen EXEC xp_cmdshell/thu tuc la,
    # EXECUTE(@sql) va EXEC thu hai trong payload deu bi tu
    # choi truoc moi lenh goi DB.
    local n_exec n_sp n_legit n_admin n_use n_use_ok
    n_exec="$(count_matches "$code" '\bEXEC(UTE)?\b')"
    n_sp="$(count_matches "$code" 'sp_executesql')"
    n_legit="$(count_matches "$code" "\bEXEC(UTE)?[[:space:]]+(\[?(sys|dbo)\]?[[:space:]]*\.[[:space:]]*)?\[?sp_executesql\]?\b")"
    { [ "$n_exec" = "$n_sp" ] && [ "$n_exec" = "$n_legit" ]; } || fail_preflight "$f chua EXEC khong phai sp_executesql (dot-3138: EXEC=$n_exec sp_executesql=$n_sp hop le=$n_legit)"
    n_admin="$(count_matches "$code" '\b(SHUTDOWN|KILL|CHECKPOINT|OPENROWSET|OPENQUERY|OPENDATASOURCE|WAITFOR|RECONFIGURE)\b')"
    [ "$n_admin" = "0" ] || fail_preflight "$f chua lenh quan tri/rowset ngoai (dot-3138), cleanup khong duoc dung"
    n_use="$(count_matches "$code" '\bUSE\b')"
    n_use_ok="$(count_matches "$code" '\bUSE[[:space:]]+\[?NewtouchHIS_Base\]?\b')"
    [ "$n_use" = "$n_use_ok" ] || fail_preflight "$f chua USE toi DB khac NewtouchHIS_Base (dot-3138)"
  done
}

preflight_verify_readonly() {
  local f code joined
  for f in "${VERIFIES[@]}"; do
    # dot-3133: chuan hoa comment (dong + khoi long nhau,
    # giu chuoi) roi noi dong truoc khi quet, nen SELECT
    # INTO / FETCH INTO / OUTPUT INTO xuong dong hay co
    # comment chen khong con lot; tu khoa trong comment
    # that khong con bi chan oan, tu khoa trong chuoi van
    # bi quet. Tham so OUTPUT cua sp_executesql khong co
    # INTO nen van hop le.
    code="${NORMALIZED_CODE[$f]}"
    joined="${code//$'\n'/ }"
    # dot-3125: moi quet duoi day KHONG phan biet hoa thuong
    # (T-SQL cung vay): delete/DeLeTe/exec chu thuong khong
    # con lot qua nhu truoc dot-3125.
    # dot-3152: DENY cung doi quyen nhu GRANT/REVOKE;
    # DISABLE/ENABLE TRIGGER khong can ALTER; WAITFOR treo
    # verify, RECONFIGURE doi cau hinh, RAISERROR WITH LOG
    # ghi nhat ky, SETUSER doi ngu canh, goi y khoa ghi
    # UPDLOCK/XLOCK/TABLOCKX/HOLDLOCK giu khoa tren bang
    # that: tat ca khong phai chi doc.
    if printf '%s' "$joined" | grep -Eqi '\bFETCH\b[^;]*\bINTO\b|\bOUTPUT\b[^;]*\bINTO\b|\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|DENY|BACKUP|RESTORE|DBCC|SHUTDOWN|KILL|CHECKPOINT|OPENROWSET|OPENQUERY|OPENDATASOURCE|WAITFOR|RECONFIGURE|RAISERROR|SETUSER|UPDLOCK|XLOCK|TABLOCKX|HOLDLOCK)\b|\b(DISABLE|ENABLE)[[:space:]]+TRIGGER\b|\bSELECT\b[^;]*\bINTO\b'; then
    if printf '%s' "$joined" | grep -Eqi '\b(SHUTDOWN|KILL|CHECKPOINT|OPENROWSET|OPENQUERY|OPENDATASOURCE|WAITFOR|RECONFIGURE|RAISERROR|SETUSER)\b|\b(DISABLE|ENABLE)[[:space:]]+TRIGGER\b'; then
      fail_preflight "$f chua lenh quan tri/rowset ngoai (dot-3138), verify phai chi doc (dot-3152 mo rong danh sach)"
    fi
    if printf '%s' "$joined" | grep -Eqi '\b(UPDLOCK|XLOCK|TABLOCKX|HOLDLOCK)\b'; then
      fail_preflight "$f chua goi y khoa ghi (dot-3152), verify phai chi doc"
    fi
    if printf '%s' "$joined" | grep -Eqi '\bFETCH\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua FETCH INTO, verify phai chi doc (dot-3133)"
    fi
    if printf '%s' "$joined" | grep -Eqi '\bOUTPUT\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua OUTPUT INTO, verify phai chi doc (dot-3133)"
    fi
    if printf '%s' "$joined" | grep -Eqi '\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|DENY|BACKUP|RESTORE|DBCC)\b'; then
      fail_preflight "$f chua lenh ghi/DDL, verify phai chi doc"
    fi
    if printf '%s' "$joined" | grep -Eqi '\bSELECT\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua SELECT INTO tao bang, verify phai chi doc"
    fi
    fail_preflight "$f chua lenh ghi/DDL, verify phai chi doc"
    fi
    # dot-3138: moi EXEC phai la sp_executesql mang SELECT,
    # xet bang ba so dem tren ban da noi dong thay vi loai
    # dong chua sp_executesql nhu truoc dot-3138 (EXEC xau
    # cung dong, EXEC thu hai trong payload, EXECUTE(@sql)
    # va sp_executesql tran khong EXEC deu lam lech so dem).
    local n_exec n_sp n_legit n_use n_use_ok
    n_exec="$(count_matches "$joined" '\bEXEC(UTE)?\b')"
    n_sp="$(count_matches "$joined" 'sp_executesql')"
    n_legit="$(count_matches "$joined" "\bEXEC(UTE)?[[:space:]]+(\[?(sys|dbo)\]?[[:space:]]*\.[[:space:]]*)?\[?sp_executesql\]?[[:space:]]+N'SELECT")"
    { [ "$n_exec" = "$n_sp" ] && [ "$n_exec" = "$n_legit" ]; } || fail_preflight "$f chua EXEC khong phai sp_executesql mang SELECT (dot-3138: EXEC=$n_exec sp_executesql=$n_sp hop le=$n_legit)"
    n_use="$(count_matches "$joined" '\bUSE\b')"
    n_use_ok="$(count_matches "$joined" '\bUSE[[:space:]]+\[?NewtouchHIS_Base\]?\b')"
    [ "$n_use" = "$n_use_ok" ] || fail_preflight "$f chua USE toi DB khac NewtouchHIS_Base (dot-3138)"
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
    echo "PREFLIGHT dot-3133: chuan hoa comment/noi dong; cam SELECT INTO, FETCH INTO, OUTPUT INTO da dong; cam SET/SELECT @DryRun compound/comment, FETCH INTO @DryRun, @DryRun OUTPUT."
    echo "PREFLIGHT dot-3138: ky luat EXEC ba so dem (khong EXEC cung dong/payload/EXECUTE(@sql) lot qua), dau cham phay trong chuoi khong cat quet, cam SHUTDOWN/KILL/CHECKPOINT/OPENROWSET/OPENQUERY/OPENDATASOURCE, USE chi toi NewtouchHIS_Base."
    echo "PREFLIGHT dot-3152: cam gan compound @DryRun (+= -= *= /= %= &= |= ^=), ca 26 tep SQL khong byte NUL/BOM (UTF-16 khong lot quet), kiem ke de quy tep .sql an/thu muc con/duoi kep, verify cam DENY/DISABLE-ENABLE TRIGGER/WAITFOR/RECONFIGURE/RAISERROR/SETUSER/goi y khoa ghi."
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
