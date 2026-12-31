# Vòng 78 S1 — strip identitySig/identityNonce fold mở rộng (web-base-web)

Nền V2.2 `57a925cce`, branch `dot-r78-baseweb-s1`, worktree tiền cấp
`~/workspace/wt-r78-s1`. Quy trình Planning → Review → Development →
Testing → Review → Publishing (Publishing do parent tích hợp; slice
không merge/push).

## Residual vòng 77

Chuẩn hóa khóa đầy đủ (NFKC/toàn chiều, ký tự vô hình, dấu phân
cách, đồng dạng Cyrillic/Hy Lạp, dấu tổ hợp, leet) đã áp cho chốt
phiên/secret vòng 74/76/77, nhưng strip `identitySig`/`identityNonce`
ở `src/lib/identity-sig.ts` và `src/lib/base-bff.ts` còn fold
hoa-thường thuần. Biến thể ngụy trang (`identity-sig`,
`identityS1g`, `identityN0nce`, khóa toàn chiều, chèn ký tự vô
hình, đồng dạng) sống sót qua cả hai lớp strip, đi upstream cạnh
chữ ký/nonce thật của BFF.

## Thay đổi

- Cả hai file: thêm `foldIdentityKey`/`isIdentitySigKey` cùng chuẩn
  `foldKey` vòng 77 (`must-change-password.ts`); strip mọi cấp lồng
  cắt khóa gấp trùng `identitysig`/`identitynonce`, fail-closed.
- `identity-sig.ts`: `identityPayloadHash` loại trừ khóa chữ ký/nonce
  theo fold mở rộng (biến thể bị strip khỏi payload gửi upstream nên
  phải ngoài hash). Khóa envelope còn lại giữ fold hoa-thường như cũ
  vì biến thể của chúng vẫn đi upstream và backend hash nguyên văn.
- Khóa nghiệp vụ gần giống (`identitySignature`, `identitySig2`,
  `nonce`) không gấp trùng nên giữ nguyên; giá trị thật
  `[]`/`false`/`null`/`0` của khóa khác không đổi. Không đổi nghiệp
  vụ/route/chữ ký canonical.

## Kiểm chứng

- Test đỏ trước: `tests/unit/round78-s1-session.test.ts` 3 FAIL /
  1 PASS trên nền chưa sửa.
- Sau sửa, targeted vitest (heap768): vòng 78 S1 (4) + dot3382 (15)
  + dot3383 (12) + vòng 19 S5 (17) + vòng 77 S1 (7) = 55/55 PASS.
- `tsc --noEmit` heap768: OOM (JavaScript heap out of memory) trên
  VM hiện tại — ghi trung thực, không ép; parent chạy lại khi RAM đủ.

## Residual

- `tsc` toàn cổng chưa xanh trong slice này do OOM heap768.
- Các lớp fold khác ngoài phạm vi slice (sanitize `base-actions.ts`
  BASE_FORBIDDEN_FIELDS) không đụng theo phân công; strip lớp hai ở
  `base-bff.ts` nay đã chặn biến thể ngụy trang trước upstream.
