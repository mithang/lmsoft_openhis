#!/usr/bin/env bash
# Launcher production cho 1 cổng Next.js OpenHIS (dot-212).
# Dùng: run-next-portal.sh <web-sso|web-sett|web-cis|web-pds|web-herp|web-emr|web-mrms|web-or|web-mrqc|web-base-hosp|web-base-web>
# Bind 127.0.0.1 duy nhất — mở public/reverse proxy là quyết định riêng của user.
# Env tùy chọn: OPENHIS_NEXT_ROOT (mặc định: thư mục nextjs/ chứa deploy/),
#               NEXT_HEAP_MB (mặc định 512).
set -euo pipefail

app="${1:-}"
case "$app" in
  web-sso)       port=3520 ;;
  web-sett)      port=3521 ;;
  web-mrqc)      port=3020 ;;
  web-or)        port=3531 ;;
  web-mrms)      port=3532 ;;
  web-base-hosp) port=3533 ;;
  web-cis)       port=3534 ;;
  web-emr)       port=3535 ;;
  web-herp)      port=3536 ;;
  web-pds)       port=3537 ;;
  web-base-web)  port=3538 ;;
  *) echo "app không hợp lệ: '$app'" >&2; exit 2 ;;
esac

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
next_root="${OPENHIS_NEXT_ROOT:-$(dirname "$script_dir")}"
app_dir="$next_root/apps/$app"

[ -d "$app_dir" ] || { echo "không thấy thư mục app: $app_dir" >&2; exit 1; }
[ -f "$app_dir/.next/BUILD_ID" ] || { echo "$app chưa build (.next/BUILD_ID thiếu) — build trước, từng app một" >&2; exit 1; }
[ -f "$app_dir/.env.local" ] || { echo "$app thiếu .env.local (xem .env.local.example, không commit file này)" >&2; exit 1; }
[ -x "$app_dir/node_modules/.bin/next" ] || { echo "$app thiếu node_modules/.bin/next — chạy pnpm install ở nextjs/ trước" >&2; exit 1; }

# Từ chối chạy nếu cổng đã có tiến trình nghe (tránh 2 bản cùng cổng).
if ss -ltn 2>/dev/null | grep -qE "127\.0\.0\.1:$port[[:space:]]"; then
  echo "cổng $port đã có tiến trình nghe — không khởi động thêm $app" >&2
  exit 1
fi

cd "$app_dir"
unset http_proxy https_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY all_proxy
export NODE_ENV=production
export NODE_OPTIONS="--max-old-space-size=${NEXT_HEAP_MB:-512}"

echo "[$(date '+%F %T')] start $app port=$port heap=${NEXT_HEAP_MB:-512}MB build=$(cat .next/BUILD_ID)"
exec ./node_modules/.bin/next start --hostname 127.0.0.1 --port "$port"
