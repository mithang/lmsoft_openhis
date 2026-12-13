#!/bin/bash
# Staging dot-77: next start production, portal Base HOSP, cong 3526.
# Env HOSP.API + tai khoan dich vu chi export luc chay (nguon tu
# ~/workspace/.svc-nextjs.env mode 600); KHONG ghi gia tri vao file/log/commit.
# .env.local trong worktree (gitignored) da co BASE_API_URL/SSO_URL +
# NEXT_PUBLIC_APP_URL=http://127.0.0.1:3526.
set -e
source ~/workspace/.svc-nextjs.env
export HOSP_API_URL=http://127.0.0.1:5333
export SVC_NEXTJS_ACCOUNT SVC_NEXTJS_PASSWORD
cd ~/workspace/openhis-next-wt-dot77/apps/web-base-hosp
exec ./node_modules/.bin/next start --hostname 127.0.0.1 --port 3526
