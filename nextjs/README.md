# OpenHIS Next.js + Expo — Monorepo (Phase 0)

Monorepo cho chương trình refactor 11 portal ASP.NET MVC sang Next.js + 1 app
mobile Expo. Backend .NET (BaseAPI 7001, Sett.API 7002, SSO 5208, SQL Server,
Redis) **giữ nguyên** — chỉ thay lớp Web, theo chiến lược Strangler Fig.

Plan đầy đủ: `~/workspace/research-loop/PORTAL-NEXTJS-EXPO-PLAN.md`
(đọc §3 kiến trúc, §4 thứ tự portal, §6 rủi ro, §7 quyết định chờ user,
§10 chuẩn chất lượng & vận hành 24/7).

## Cấu trúc

```
nextjs/            # mọi code Next.js/Expo gom trong 1 thư mục (từ 2026-12-13; repo root giữ code .NET)
  apps/
    web-sample/     # App Next.js MẪU (Phase 0) — chứng minh BFF + auth SSO, KHÔNG phải portal thật
    web-sso/ web-sett/ web-cis/ web-pds/ web-herp/ web-emr/
    web-mrms/ web-or/ web-mrqc/ web-base-hosp/ web-base-web/  # scaffold trống, migrate ở P1+
    mobile/         # App Expo — skeleton ở P2 (sau khi chốt auth mobile, §7-Q4)
  packages/
    shared-types/   # type + enum + Zod schema, sinh từ DTO .NET thật (có nguồn trích dẫn)
    api-client/     # fetch client tập trung: env base URL, timeout, retry, error mapping, trace-id
    design-tokens/  # 1 nguồn token cho Web (Tailwind) + Mobile (Gluestack)
    ui-web/         # component web (shadcn-style, không phụ thuộc Radix ở Phase 0)
    ui-mobile/      # component mobile (Gluestack wrappers — ở P2)
    i18n/           # dictionary vi-VN + format ngày/tiền/số Intl vi-VN
  package.json pnpm-workspace.yaml pnpm-lock.yaml eslint.config.mjs tsconfig.base.json .env.example
```
`docs/` (repo root) và `proxy/nginx.conf` (repo root) không thuộc monorepo JS nên vẫn ở ngoài:
```
docs/
  architecture/frontend-architecture.md
  architecture/research-references.md   # §10.1 — pattern HIS/EMR hiện đại đã tham khảo
  operations/proxy-parallel.md          # proxy song song (nginx)
proxy/nginx.conf  # cấu hình mẫu: route mẫu → Next.js, còn lại → .NET cũ
```

## Yêu cầu

- Node.js **24.22.1** (`node --version`), pnpm **9.15.4** (`pnpm --version`).
  Cài pnpm: `npm install -g pnpm@9.15.4` (corepack không có sẵn trên VM này).
- Backend .NET đang chạy: SSO `http://127.0.0.1:5208`, BaseAPI
  `http://127.0.0.1:7001`. Kiểm tra trước khi chạy app mẫu:
  `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:5208/`
  (200). Nếu stack down: `bash ~/workspace/recovery.sh`.

## Cài đặt & chạy

```bash
pnpm install
pnpm lint          # ESLint toàn workspace
pnpm typecheck     # TypeScript strict toàn workspace
pnpm test          # Vitest các package (đặc biệt i18n: 37.5 phải ra "37,5")
pnpm build         # build toàn workspace (từng app một, không song song — VM yếu)
```

App mẫu:

```bash
cp nextjs/apps/web-sample/.env.local.example nextjs/apps/web-sample/.env.local
pnpm --filter @his-next/web-sample dev   # http://127.0.0.1:3000
```

> Mọi package/app dùng scope `@his-next` (vd: `@his-next/shared-types`,
> `@his-next/api-client`, `@his-next/web-sample`).

Đăng nhập app mẫu bằng tài khoản demo của hệ .NET (xem
`nextjs/apps/web-sample/README.md` — credential **không** ghi trong repo này).

## Quy tắc (bắt buộc)

- **Không bịa API/schema:** chỉ type/call những gì kiểm chứng được từ code
  .NET/API thật; chỗ chưa rõ ghi `TODO` + nguồn cần kiểm tra.
- **Không mock dữ liệu production**, không hardcode dữ liệu bệnh nhân/doanh
  nghiệp thật, không tự dịch bừa chuỗi chưa dịch.
- **Không lộ secret/token/password** trong code/log/doc. Log của `api-client`
  đã redact header `Authorization` và mọi trường chứa token/password.
- **Không commit/push lên GitHub** từ repo này nếu chưa có lệnh rõ ràng.
- Tiền tệ/số thập phân: **luôn** dùng `Intl.NumberFormat('vi-VN')` qua
  `nextjs/packages/i18n` — bài học xương máu: sai culture biến `37.5` thành `375`.
- `~/workspace/openhis-core` là **chỉ đọc** đối với chương trình này.
