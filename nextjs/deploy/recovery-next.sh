#!/usr/bin/env bash
# Mẫu recovery cho 11 cổng Next.js (dot-212) — CHƯA gắn vào recovery.sh prod.
# Idempotent: chỉ khởi động app đang tắt, không đụng app đang khỏe.
# App liệt kê trong ~/workspace/shed-next.txt (mỗi dòng 1 tên app) là cố tình
# tắt để giảm RAM — bỏ qua, giống shed-apps.txt của web .NET.
# Chặn RAM: nếu RAM available < NEXT_MIN_AVAILABLE_MB (mặc định 400) thì dừng
# khởi động thêm và ghi log, tránh làm sập SQL/backend đang chạy.
set -u

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
shed_file="${SHED_NEXT_FILE:-$HOME/workspace/shed-next.txt}"
log_dir="${NEXT_LOG_DIR:-$HOME/workspace/next-logs}"
min_avail="${NEXT_MIN_AVAILABLE_MB:-400}"
mkdir -p "$log_dir"

declare -A ports=(
  [web-sso]=3520 [web-sett]=3521 [web-mrqc]=3020 [web-or]=3531
  [web-mrms]=3532 [web-base-hosp]=3533 [web-cis]=3534 [web-emr]=3535
  [web-herp]=3536 [web-pds]=3537 [web-base-web]=3538
)
# Thứ tự khởi động: SSO trước (đăng nhập), rồi cổng nghiệp vụ chính.
order=(web-sso web-sett web-cis web-pds web-herp web-emr web-mrms web-or web-mrqc web-base-hosp web-base-web)

for app in "${order[@]}"; do
  port="${ports[$app]}"
  if [ -f "$shed_file" ] && grep -qx "$app" "$shed_file"; then
    continue
  fi
  if ss -ltn 2>/dev/null | grep -qE "127\.0\.0\.1:$port[[:space:]]"; then
    continue
  fi
  avail="$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)"
  if [ "$avail" -lt "$min_avail" ]; then
    echo "[$(date '+%F %T')] RAM available ${avail}MB < ${min_avail}MB — dừng khởi động thêm (còn $app)" >> "$log_dir/recovery-next.log"
    break
  fi
  echo "[$(date '+%F %T')] start $app port=$port avail=${avail}MB" >> "$log_dir/recovery-next.log"
  nohup "$script_dir/run-next-portal.sh" "$app" < /dev/null >> "$log_dir/$app.log" 2>&1 &
  sleep 3
done
