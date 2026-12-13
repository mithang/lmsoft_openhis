#!/usr/bin/env bash
# Staging dot-109 — web-base-hosp production trên cổng 3540 (không động 3527/3533).
# Dùng binary trực tiếp, không `pnpm --filter`. Chạy foreground (Playwright
# webServer hoặc chạy tay rồi nohup); log ra /tmp/dot109-staging.log.
# Env lấy từ apps/web-base-hosp/.env.local (gitignored, NEXT_PUBLIC_APP_URL=3540).
# RAM: chỉ 1 build/staging lúc này (K138 LOOP-1000 chạy song song — không build nặng cùng lúc).
set -euo pipefail
cd "$(dirname "$0")"
export NODE_OPTIONS="--max-old-space-size=1024"
export BASE_API_URL="${BASE_API_URL:-http://127.0.0.1:7001}"
export SSO_URL="${SSO_URL:-http://127.0.0.1:5208}"
export AUTHCENTER_URL="${AUTHCENTER_URL:-http://127.0.0.1:8015}"
export SETT_API_URL="${SETT_API_URL:-http://127.0.0.1:7002}"
export MANAGE_API_URL="${MANAGE_API_URL:-http://127.0.0.1:8016}"
export NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-http://127.0.0.1:3540}"
export NEXT_PUBLIC_SSO_URL="${NEXT_PUBLIC_SSO_URL:-http://127.0.0.1:5208}"
# .env.local (nếu có) được Next.js tự nạp; các export trên chỉ là fallback.
exec taskset -c 0 ./node_modules/.bin/next start --hostname 127.0.0.1 --port 3540
