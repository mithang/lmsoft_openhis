#!/usr/bin/env bash
# Launcher production cho 1 cổng Next.js OpenHIS (dot-212, standalone dot-213).
# Dùng: run-next-portal.sh <web-sso|web-sett|web-cis|web-pds|web-herp|web-emr|web-mrms|web-or|web-mrqc|web-base-hosp|web-base-web>
# Bind 127.0.0.1 duy nhất — mở public/reverse proxy là quyết định riêng của user.
# Env tùy chọn: OPENHIS_NEXT_ROOT (mặc định: thư mục nextjs/ chứa deploy/),
#               NEXT_HEAP_MB (mặc định 256; dot-213 đo warm RSS thấp hơn 512,
#               median đáp ứng không đổi; tăng qua env nếu cổng tải nặng).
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
standalone_dir="$app_dir/.next/standalone/apps/$app"
if [ ! -f "$standalone_dir/server.js" ] && [ ! -x "$app_dir/node_modules/.bin/next" ]; then
  echo "$app thiếu standalone server.js và node_modules/.bin/next — build/pnpm install trước" >&2
  exit 1
fi

# Từ chối chạy nếu cổng đã có tiến trình nghe (tránh 2 bản cùng cổng).
if ss -ltn 2>/dev/null | grep -qE "127\.0\.0\.1:$port[[:space:]]"; then
  echo "cổng $port đã có tiến trình nghe — không khởi động thêm $app" >&2
  exit 1
fi

unset http_proxy https_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY all_proxy
export NODE_ENV=production
export NODE_OPTIONS="--max-old-space-size=${NEXT_HEAP_MB:-256}"

echo "[$(date '+%F %T')] start $app port=$port heap=${NEXT_HEAP_MB:-256}MB build=$(cat "$app_dir/.next/BUILD_ID")"

if [ -f "$standalone_dir/server.js" ]; then
  # Next standalone không tự chứa static/public/.env.local: đồng bộ từ bản
  # build gốc mỗi lần khởi động để không chạy asset/env cũ.
  mkdir -p "$standalone_dir/.next/static"
  cp -r "$app_dir/.next/static/." "$standalone_dir/.next/static/"
  if [ -d "$app_dir/public" ]; then
    mkdir -p "$standalone_dir/public"
    cp -r "$app_dir/public/." "$standalone_dir/public/"
  fi
  cp "$app_dir/.env.local" "$standalone_dir/.env.local"
  chmod 600 "$standalone_dir/.env.local"
  cd "$standalone_dir"
  export PORT="$port"
  export HOSTNAME=127.0.0.1
  exec node server.js
fi

cd "$app_dir"
exec ./node_modules/.bin/next start --hostname 127.0.0.1 --port "$port"
