# Vòng 69 S3 — a11y AppOrgAuthClient + BaseDot160Tools (web-base-web)

Nền: V2.2 `b069a0668`, nhánh `dot-r69-baseweb-s3-a11y`, worktree `~/workspace/wt-r69-s3`.
Phạm vi đúng 4 tệp: `src/components/AppOrgAuthClient.tsx`,
`src/components/BaseDot160Tools.tsx`, `tests/unit/round69-s3-a11y.test.ts`,
tài liệu này. Không merge/push, không đăng nhập, không ghi cơ sở dữ liệu,
không đụng HO71.

## Planning → Review

Rà hai tệp theo bốn họ lỗi được giao (tiêu điểm trả về khi nút tự gỡ,
forced-colors Highlight/GrayText, aria-pressed/expanded khớp trạng thái,
đích chạm 44px), đối chiếu vòng 27/32/51/55/57/62 đã sửa trước đó trên
chính hai tệp này và vòng 64–68 đã ép Highlight ở các tệp khác:

- Đích chạm: mọi nút/ô nhập/nhãn ô tích đã ≥44px (ô tích 20px nằm trong
  nhãn cao ≥44px bấm được toàn dòng) — không còn lỗi, chỉ giữ guard.
- aria-pressed/aria-expanded: hai tệp không có nút bật/tắt hay nút mở
  rộng; trạng thái tích khớp `checked` thật, khóa khớp aria-disabled +
  guard vòng 25/32 — không thêm thuộc tính giả.
- Nút tự gỡ: xóa từ khóa, ba nút tải lại, ghi xong đã trả tiêu điểm từ
  vòng 22/27; hộp thoại xác nhận tự trả tiêu điểm về nút mở. Còn sót
  bốn họ lỗi thật dưới đây.

## Development — lỗi thật và sửa tối thiểu

1. **Forced-colors thiếu Highlight (cả hai tệp chưa từng có):** 15 viền
   `focus-visible` + 1 nhãn `focus-within` của AppOrgAuthClient và 7
   viền `focus-visible` + 2 nhãn `focus-within` của BaseDot160Tools chỉ
   có màu tác giả `#003087`; chế độ tương phản cao của Windows thay màu
   tác giả làm viền mất dấu hệ thống. Thêm
   `focus-visible:forced-colors:outline-[Highlight]` /
   `focus-within:forced-colors:outline-[Highlight]` ở cuối chuỗi class
   như vòng 64–68, giữ nguyên GrayText khi khóa của vòng 62.
2. **Đích tiêu điểm chương trình vô hình khi bấm chuột:** bốn đích
   `tabIndex={-1}` của AppOrgAuthClient (hộp lỗi ×2, thông báo, dòng
   đếm) chỉ có `focus:outline-none` + viền `focus-visible`; ghi/tải
   lại bằng chuột rồi mã đưa tiêu điểm tới đó thì trình duyệt không coi
   là focus-visible nên tiêu điểm nhảy đi không thấy. Thêm ring
   `focus:` thật kèm viền Highlight ép ở forced-colors (nơi bóng ring
   bị gỡ; đã kiểm chứng Tailwind sinh đúng `outline-style/width/offset/
   color: Highlight !important`). Hai nút Ủy quyền tất cả/Hủy tất cả
   nhận lại tiêu điểm chương trình từ hộp thoại xác nhận khi hủy/đang
   ghi nên cùng bổ sung; nút Lưu không qua hộp thoại thì không thêm.
3. **Nhãn đã tích mất dấu ở forced-colors:** nhãn cột xuất và nhãn ghi
   từ khóa lọc của BaseDot160Tools chỉ phân biệt đã tích bằng viền/nền
   màu tác giả, bị forced-colors ép về màu hệ thống của nhãn chưa tích.
   Thêm viền Highlight quanh nhãn đã tích như BaseCrudClient, giữ chữ
   đậm và dấu tích gốc.
4. **Đổi ứng dụng bị cướp tiêu điểm:** bấm tải lại cơ sở/trạng thái
   (`pendingFocusRef = 'orgs-result'`) rồi đổi ứng dụng trước khi tải
   xong thì lần tải của ứng dụng mới vẫn kéo tiêu điểm khỏi ô chọn về
   dòng đếm, trái ý định vòng 27. `switchApp` nay xóa ý định chờ.

Không đổi API, nghiệp vụ, nhãn, data-testid hay điều kiện khóa.

## Testing

- Test đỏ trước khi sửa: `round69-s3-a11y.test.ts` 8 fail / 1 pass.
- Sau sửa, targeted + hồi quy liên quan:
  `vitest run round69-s3-a11y round62-s3-a11y round57-s2-ui
  round27-s3-a11y round51-s3-a11y` → 5 tệp, 41/41 pass.
- `tsc --noEmit -p tsconfig.json` → exit 0.
- Kiểm chứng Tailwind sinh CSS cho lớp mới bằng PostCSS trên chuỗi
  class mẫu (chỉ đọc, không build).
- Hồi quy a11y vòng 60–68 + dot-r23-s3: pass; riêng
  `dot-r22-s4-a11y.test.ts` đỏ 2 test ngay trên nền `b069a0668`
  (kiểm chứng ở cây chính trước khi sửa, không phải hồi quy vòng này).

## Residual

- Kiểm chứng trình đọc màn hình thật vẫn **BLOCKED trong VM** (không có
  NVDA/VoiceOver/Orca); guard tĩnh không thay web-checker live của
  controller (desktop + mobile, forced-colors thật trên Windows).
- Ô tìm kiếm `type="search"` còn nút xóa gốc của trình duyệt nhỏ hơn
  44px và không có nhãn riêng — hành vi gốc của trình duyệt, ngoài
  phạm vi sửa tối thiểu vòng này, ghi nhận để controller cân nhắc.
- Mã định danh tĩnh `ybbl-*`/`staff-export-col-*` chỉ an toàn khi mỗi
  biểu mẫu gắn một lần trên trang (đúng hiện trạng hai trang dùng);
  gắn trùng hai bản sẽ trùng id, cần vòng riêng nếu nhu cầu đó xuất hiện.
