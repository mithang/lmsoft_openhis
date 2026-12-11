# web-base-hosp — PLACEHOLDER (chưa migrate)

Portal Next.js thật cho website .NET tương ứng (port .NET hiện tại: 5233).
Migrate ở phase tương ứng theo plan §4 (pilot MRQC ở P1, Sett cuối cùng ở P6).

- KHÔNG code gì ở đây trong Phase 0.
- Khi mở portal này: đối chiếu route inventory với controller .NET, BFF gọi API
  thật qua `@his-next/api-client`, type qua `@his-next/shared-types`,
  UI theo `@his-next/design-tokens` + `@his-next/ui-web`, text vi-VN qua
  `@his-next/i18n`. Xem mẫu ở `apps/web-sample/`.
- DOD: plan §5. Không nút giả, không trang trống, đủ trạng thái
  loading/empty/error/success, E2E Playwright pass rồi mới cutover.
