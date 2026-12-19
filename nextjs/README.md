# OpenHIS Next.js + Expo — Monorepo

Monorepo cho chương trình chuyển 11 portal ASP.NET MVC sang Next.js + 1 app
mobile Expo. Backend .NET/API vẫn là nguồn dữ liệu (BaseAPI 7001, Sett.API
7002, SSO .NET 5208, SQL Server, Redis); lớp Web .NET được thay dần bằng các
portal Next.js dưới đây theo chiến lược Strangler Fig.

Plan đầy đủ: `~/workspace/research-loop/PORTAL-NEXTJS-EXPO-PLAN.md`
(đọc §3 kiến trúc, §4 thứ tự portal, §6 rủi ro, §7 quyết định chờ user,
§10 chuẩn chất lượng & vận hành 24/7).

## 11 portal Next.js

Cổng dưới đây là cổng cấu hình của từng app (script `dev`/`start` trong
`apps/<app>/package.json`, đối chiếu README từng app). Bảng này **không**
nói portal nào đang chạy hay đã deploy — trạng thái deploy/launcher/RAM xem
[`deploy/README.md`](deploy/README.md) trước khi chạy nhiều cổng cùng lúc.

| Portal | App | Cổng Next.js | Tài liệu |
|---|---|---:|---|
| SSO | `apps/web-sso` | 3520 | [README](apps/web-sso/README.md) |
| Sett | `apps/web-sett` | 3521 | [README](apps/web-sett/README.md) |
| MRQC | `apps/web-mrqc` | 3020 | [README](apps/web-mrqc/README.md) |
| OR | `apps/web-or` | 3531 | [README](apps/web-or/README.md) |
| MRMS | `apps/web-mrms` | 3532 | [README](apps/web-mrms/README.md) |
| Base HOSP | `apps/web-base-hosp` | 3533 | [README](apps/web-base-hosp/README.md) |
| CIS | `apps/web-cis` | 3534 | [README](apps/web-cis/README.md) |
| EMR | `apps/web-emr` | 3535 | [README](apps/web-emr/README.md) |
| Herp | `apps/web-herp` | 3536 | [README](apps/web-herp/README.md) |
| PDS | `apps/web-pds` | 3537 | [README](apps/web-pds/README.md) |
| Base Web | `apps/web-base-web` | 3538 | [README](apps/web-base-web/README.md) |

Lưu ý đọc cổng: MRQC dùng 3020 (phá dãy 352x/353x). Ngoài 11 portal còn có
`apps/web-sample` (cổng 3000, app mẫu tham chiếu BFF + auth SSO, **không**
phải portal thật — xem [README](apps/web-sample/README.md)) và `apps/mobile`
(app Expo, không cổng cố định — xem [README](apps/mobile/README.md)).

Deploy/launcher: [`deploy/README.md`](deploy/README.md) (kèm
`deploy/run-next-portal.sh`, `deploy/recovery-next.sh`, `deploy/systemd/`).
Đọc file đó trước khi build/chạy hàng loạt: nó ghi giới hạn RAM, thứ tự
build tuần tự và những việc còn chờ quyết định — README này không lặp lại
trạng thái deploy để tránh hai nguồn sự thật lệch nhau.

## Cấu trúc

```
nextjs/            # mọi code Next.js/Expo gom trong 1 thư mục (từ 2026-12-13; repo root giữ code .NET)
  apps/
    web-sso/ web-sett/ web-mrqc/ web-or/ web-mrms/ web-base-hosp/
    web-cis/ web-emr/ web-herp/ web-pds/ web-base-web/   # 11 portal thật (bảng trên)
    web-sample/     # app mẫu tham chiếu, không phải portal thật
    mobile/         # app Expo
  packages/
    shared-types/   # type + enum + Zod schema, sinh từ DTO .NET thật (có nguồn trích dẫn)
    api-client/     # fetch client tập trung: env base URL, timeout, retry, error mapping, trace-id
    design-tokens/  # 1 nguồn token cho Web (Tailwind) + Mobile (Gluestack)
    ui-web/         # component web dùng chung cho các portal
    ui-mobile/      # component mobile (Gluestack wrappers)
    i18n/           # dictionary vi-VN + format ngày/tiền/số Intl vi-VN
  deploy/           # README deploy/launcher + script + systemd (xem link trên)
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
- Backend .NET tương ứng phải đang chạy thì portal mới có dữ liệu: SSO
  `http://127.0.0.1:5208`, BaseAPI `http://127.0.0.1:7001` (các API module
  khác xem README từng app). Kiểm tra nhanh:
  `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:5208/`
  (200). Nếu stack down: `bash ~/workspace/recovery.sh`.

## Cài đặt & chạy

Mọi lệnh pnpm chạy từ thư mục `nextjs/`:

```bash
cd nextjs
pnpm install
pnpm lint          # ESLint toàn workspace
pnpm typecheck     # TypeScript strict toàn workspace
pnpm test          # Vitest các package (đặc biệt i18n: 37.5 phải ra "37,5")
pnpm build         # build toàn workspace (từng app một, không song song — VM yếu)
```

Chạy một portal (ví dụ SSO; thay tên app theo bảng trên, cổng lấy từ bảng):

```bash
pnpm --filter @his-next/web-sso dev   # http://127.0.0.1:3520
```

Cấu hình env và cách đăng nhập của từng portal: xem README của app đó
(link ở bảng trên) — credential **không** ghi trong repo này. Chạy thường
trực/nhiều cổng: theo [`deploy/README.md`](deploy/README.md), không tự mở
cả 11 cổng trên VM yếu.

> Mọi package/app dùng scope `@his-next` (vd: `@his-next/shared-types`,
> `@his-next/api-client`, `@his-next/web-sso`).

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
