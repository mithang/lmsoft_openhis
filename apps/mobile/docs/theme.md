# Theme / Tokens — đồng bộ Web

Nguồn duy nhất: `packages/design-tokens/src/tokens.ts` (màu, typo, spacing,
radius, shadow) + `gluestack.ts` (`gluestackTokens` map sang Gluestack).

## Token đang dùng

| Nhóm | Giá trị | Dùng ở đâu |
|---|---|---|
| Brand teal | `#0f766e` (700) → `#14b8a6` (500) | Nút chính, link, spinner, splash |
| Text primary / secondary | `#0f172a` / `#475569` | Mọi text (tương phản ≥ 4.5:1 trên nền trắng) |
| Surface page / card | `#f8fafc` / `#ffffff` | Nền màn hình / thẻ |
| Border subtle | `#e2e8f0` | Viền thẻ |
| Status success/warning/danger/info | bg + fg + border riêng | Trạng thái — **luôn kèm text**, không chỉ màu |

## Cách dùng trong code

- Component Gluestack: dùng trực tiếp `tokens.colors.*` (vd `color={tokens.colors.text.primary}`),
  không hardcode mã màu trong màn hình.
- NativeWind: màu `brand` đã khai trong `tailwind.config.js` (đồng bộ token).
- `gluestackTokens` (design-tokens) map sẵn colors/radii/space cho Gluestack —
  vòng này dùng theme mặc định `@gluestack-ui/config` + token lẻ từng chỗ;
  **vòng sau** (khi cài dep xong) cần tạo theme Gluestack tuỳ biến từ
  `gluestackTokens` (ghi rõ trong `docs/limitations.md`) rồi verify bằng
  typecheck + chụp màn hình.

## Chuẩn duyệt (§10.2)

- Mọi màn đủ trạng thái loading/empty/error/success.
- Không tràn ngang ở mobile 390x844 (kiểm chứng bằng chụp màn hình sau khi chạy được).
- Touch target ≥ 44px, tương phản text ≥ 4.5:1.
