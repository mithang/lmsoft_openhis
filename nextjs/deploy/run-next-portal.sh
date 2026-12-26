#!/usr/bin/env bash
# Launcher production cho 1 cổng Next.js OpenHIS (dot-212, standalone dot-213).
# Dùng: run-next-portal.sh <web-sso|web-sett|web-cis|web-pds|web-herp|web-emr|web-mrms|web-or|web-mrqc|web-base-hosp|web-base-web>
# Bind 127.0.0.1 duy nhất — mở public/reverse proxy là quyết định riêng của user.
# Env tùy chọn: OPENHIS_NEXT_ROOT (mặc định: thư mục nextjs/ chứa deploy/),
#               NEXT_HEAP_MB (mặc định 256 thống nhất mọi template dot-502;
#               dot-213 đo warm RSS thấp hơn heap 512, median đáp ứng không
#               đổi; chỉ tăng qua env cho cổng tải nặng đã đo lại RSS).
# CẢNH BÁO BUILD CŨ (dot-501 gap 1/5): launcher chỉ kiểm tra BUILD_ID TỒN TẠI,
# không chứng minh bản build khớp source hiện tại. Nếu app/packages đã đổi
# sau lần build (BUILD_ID cũ hơn commit chạm app/packages) thì khởi động sẽ
# chạy CODE CŨ lặng lẽ — phải rebuild tuần tự từng app trước khi deploy.
# NEXT_PUBLIC_* là biến BUILD-TIME đã đóng vào client bundle: đổi port/URL
# public trong .env.local sau build KHÔNG có hiệu lực với client, copy
# .env.local vào standalone lúc start chỉ đổi biến server-runtime. Đổi bất
# kỳ NEXT_PUBLIC_* nào cũng phải rebuild app đó.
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

# dot-2807 (review145 X-04/X-09): web-base-hosp production fail-closed
# BFF_SESSION_SECRET — thiếu/mặc định dev/<32 ký tự sau trim/placeholder
# thì từ chối khởi động thay vì chạy envelope identity không ký lặng lẽ
# (dispatch /api/base chặn thêm 502 IDENTITY_CONFIG). Secret hiệu lực:
# env tiến trình nếu đã đặt, không thì dòng BFF_SESSION_SECRET cuối
# trong .env.local (parse tay, KHÔNG source file, KHÔNG in giá trị).
# Portal khác chưa áp (chưa có identity signing tương ứng).
if [ "$app" = "web-base-hosp" ]; then
  bff_secret="${BFF_SESSION_SECRET:-}"
  if [ -z "$bff_secret" ]; then
    while IFS= read -r line || [ -n "$line" ]; do
      case "$line" in
        BFF_SESSION_SECRET=*|export\ BFF_SESSION_SECRET=*)
          bff_secret="${line#*BFF_SESSION_SECRET=}"
          ;;
      esac
    done < "$app_dir/.env.local"
  fi
  # Bỏ quote bao quanh (dotenv) rồi trim trắng hai đầu như env.ts.
  case "$bff_secret" in
    \"*\") bff_secret="${bff_secret#\"}"; bff_secret="${bff_secret%\"}" ;;
    \'*\') bff_secret="${bff_secret#\'}"; bff_secret="${bff_secret%\'}" ;;
  esac
  bff_secret="$(printf '%s' "$bff_secret" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
  if [ -z "$bff_secret" ] || [ "$bff_secret" = "dev-only-change-me" ] \
    || [ "${#bff_secret}" -lt 32 ] \
    || case "$bff_secret" in *'<'*|*'>'*|*__set*) true ;; *) false ;; esac; then
    echo "$app thiếu BFF_SESSION_SECRET production hợp lệ (đặt secret riêng >=32 ký tự qua env/secret store, không dùng mặc định dev/placeholder) — không khởi động" >&2
    exit 1
  fi
  unset bff_secret line
fi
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

build_id="$(cat "$app_dir/.next/BUILD_ID")"
build_mtime="$(stat -c %Y "$app_dir/.next/BUILD_ID" 2>/dev/null || echo 0)"
case "$build_mtime" in ''|*[!0-9]*) build_mtime=0 ;; esac
if [ "$build_mtime" -gt 0 ]; then
  build_time="$(date -d "@$build_mtime" '+%F %T' 2>/dev/null || echo unknown)"
else
  build_time="unknown"
fi
echo "[$(date '+%F %T')] start $app port=$port heap=${NEXT_HEAP_MB:-256}MB build=$build_id build_time=$build_time"
# Cảnh báo (không chặn) khi HEAD repo mới hơn bản build: commit mới có thể
# không chạm app này, nhưng cũng có thể là code chưa build — người deploy
# phải đối chiếu commit chạm app/packages sau build_time trước khi tin bản
# chạy là bản mới. Không có git/repo thì bỏ qua, cảnh báo đầu file vẫn áp dụng.
head_time="$(git -C "$next_root" log -1 --format=%ct 2>/dev/null || echo 0)"
case "$head_time" in ''|*[!0-9]*) head_time=0 ;; esac
if [ "$build_mtime" -gt 0 ] && [ "$head_time" -gt "$build_mtime" ]; then
  echo "CẢNH BÁO: HEAD repo ($(date -d "@$head_time" '+%F %T' 2>/dev/null || echo unknown)) mới hơn BUILD_ID của $app — nếu commit sau build chạm app/packages thì bản sắp chạy là CODE CŨ, rebuild tuần tự app này trước khi deploy. Đổi NEXT_PUBLIC_* cũng bắt buộc rebuild (build-time)." >&2
fi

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
