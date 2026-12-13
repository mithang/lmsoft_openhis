# @his-next/ui-web

Component web dùng chung (React 19, class Tailwind — app web cung cấp Tailwind).

- `AppButton` — min-height 44px, trạng thái loading/disabled, a11y (`aria-busy`).
- `AppAlert` — cảnh báo lâm sàng: tone + icon + text; cảnh báo nghiêm trọng
  **không** dismiss bằng toast.
- `AppTable` — bảng thay jqGrid: server-side pagination, sticky header,
  trạng thái loading/empty.
- `AppCard`, `LoadingState`, `EmptyState`, `ErrorState` — mọi màn hình phải
  đủ 4 trạng thái (§10.2).

Mẫu dùng thật nằm ở `apps/web-sample/src/components/` (wrapper mỏng trên các
component này).
