# @his-next/design-tokens

1 nguồn token cho cả Web (Tailwind) và Mobile (Gluestack).

- `tokens` — màu, typo, spacing, radius, shadow, touch target.
- `tailwindPreset` — spread vào `tailwind.config` của app web.
- `gluestackTokens` — map cho theme Gluestack ở app mobile (P2).

## Nguyên tắc (§10.1 — pattern HIS/EMR hiện đại)

- Màu trạng thái **luôn kèm text/icon**, không bao giờ chỉ dùng màu.
- Tương phản chữ >= 4.5:1 (WCAG AA) — có unit test kiểm chứng.
- Touch target tối thiểu 44px.
- Cảnh báo lâm sàng nghiêm trọng không được dismiss bằng toast (quy tắc cho
  component `Alert` ở `ui-web`/`ui-mobile`).
