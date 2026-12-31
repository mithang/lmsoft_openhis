# Vòng 70 S3 — a11y sáu component chưa làm vòng 69 (web-base-web)

Nền: `f38561ccd`, nhánh `dot-r70-baseweb-s3-a11y`, worktree
`~/workspace/wt-r70-s3-a11y`. Phạm vi: `LoginForm.tsx`,
`LogoutButton.tsx`, `ChargeFeeBrowse.tsx`,
`OceanConfirmDialog.tsx`, `tests/unit/round70-s3-a11y.test.ts`,
tài liệu này. `TopOrgsClient.tsx`/`ServerPagedBrowse.tsx` rà
lại không còn lỗi thuộc bốn họ được giao nên không sửa, chỉ
giữ guard trong test. Không merge/push, không đăng nhập,
không build, không đụng Shell/globals.css/HO71.

## Planning → Review

Rà sáu tệp theo bốn họ lỗi (forced-colors Highlight/GrayText,
tiêu điểm trả về khi nút tự gỡ, aria khớp chữ nhìn thấy, đích
chạm 44px), đối chiếu vòng 22/27/28/33/40/44/60–69 đã sửa
trước đó trên chính các tệp này:

- Đích chạm: mọi nút/ô nhập/liên kết tự khai đã ≥44px (ô nhập
  đăng nhập 48px, nút hiện mật khẩu 44×44px) — không còn lỗi,
  chỉ giữ guard quét `min-h-[<44px]`.
- Aria khớp chữ nhìn thấy: nhãn Hiện/Ẩn mật khẩu, Về trang
  chủ SSO, Xóa từ khóa, Xem chi tiết, Xóa điều kiện tìm đều
  mở đầu đúng chữ trên nút (Label in Name) — giữ guard, không
  thêm thuộc tính giả.
- ServerPagedBrowse đã đủ Highlight/GrayText/tiêu điểm về
  dòng đếm từ vòng 22/33/61/67; TopOrgsClient không tự khai
  phần tử tương tác, thừa hưởng lưới dùng chung BaseCrudClient
  đã ép Highlight vòng 64–68.
- Còn sót bốn lỗi thật dưới đây.

## Development — lỗi thật và sửa tối thiểu

1. **Forced-colors thiếu Highlight (LoginForm + LogoutButton
   chưa từng có, chỉ có GrayText khi khóa vòng 62/63):** 6
   viền `focus-visible` của LoginForm (hộp lỗi, 2 ô nhập, nút
   hiện mật khẩu, nút gửi, liên kết SSO) và 3 viền của
   LogoutButton (nút đăng xuất, liên kết về trang chủ, hộp
   lỗi) chỉ có màu tác giả `#003087`. Thêm
   `focus-visible:forced-colors:outline-[Highlight]` như vòng
   64–69, giữ nguyên GrayText khi khóa.
2. **Đích tiêu điểm chương trình vô hình khi bấm chuột:** hộp
   lỗi `tabIndex={-1}` của LoginForm/LogoutButton chỉ có
   `focus:outline-none` + viền `focus-visible`; gửi/đăng xuất
   bằng chuột rồi mã đưa tiêu điểm tới hộp lỗi thì trình duyệt
   không coi là focus-visible nên tiêu điểm nhảy đi không
   thấy. Thêm ring `focus:` thật kèm viền Highlight ép ở
   forced-colors như vòng 69.
3. **Xóa từ khóa bị cướp tiêu điểm (ChargeFeeBrowse):** bấm
   Tìm (`pendingResultFocusRef = true`) rồi bấm Xóa từ khóa
   trước khi tải xong thì nút xóa trả tiêu điểm về ô tìm đúng
   ý định vòng 22, nhưng ý định chờ cũ vẫn còn nên tải xong
   tiêu điểm bị kéo khỏi ô tìm về dòng đếm. Nút xóa nay xóa ý
   định chờ trước, như `switchApp` vòng 69.
4. **Hộp thoại tự gỡ / nút mở bị ẩn (OceanConfirmDialog):**
   cha gỡ hẳn component khi đang mở (không qua
   `request -> null`) thì tiêu điểm rơi về đầu trang; nút mở
   còn trong DOM nhưng bị ẩn (menu đóng `display:none`) thì
   `focus()` lặng lẽ thất bại cùng kết quả. Tách `restoreFocus`
   dùng chung cho đóng thường và gỡ component (chỉ trả khi
   tiêu điểm thật sự mất sau gỡ, không cướp khi cha đã chủ
   động đưa tiêu điểm đi nơi khác/StrictMode gắn lại); nút mở
   ẩn được coi như đã gỡ qua `getClientRects().length > 0`,
   lùi về `main` như vòng 27.

Không đổi API, nghiệp vụ, nhãn, data-testid hay điều kiện khóa.

## Testing

- Test đỏ trước khi sửa: `round70-s3-a11y.test.ts` 5 fail /
  4 pass.
- Sau sửa, targeted + hồi quy liên quan: `vitest run
  round70-s3-a11y round69-s3-a11y round67-s3-a11y
  round62-s3-a11y round49-s3-a11y round44-s3-a11y
  round27-s3-a11y dot3359-baseweb-forms-a11y
  dot3365-baseweb-confirm-a11y` → 9 tệp, 85/85 pass (trong đó
  round70 9/9).
- `tsc --noEmit -p tsconfig.json` → exit 0.
- Đỏ sẵn trên nền `f38561ccd`, không phải hồi quy vòng này
  (kiểm chứng chuỗi khẳng định đã vắng mặt ở HEAD):
  `dot-r22-s4-a11y.test.ts` 2 test (nhãn nút xóa điều kiện đã
  đổi vòng 60, nút tải lại dữ liệu khởi tạo đã đổi trước đó)
  và `round28-s4-a11y.test.ts` 1 test cùng nút tải lại đó.
- Vitest/tsc chạy qua symlink `node_modules` mượn cây chính
  (heap giới hạn, RAM thấp), symlink đã gỡ trước khi commit;
  không build, không đăng nhập.

## Residual

- Kiểm chứng trình đọc màn hình thật vẫn **BLOCKED trong VM**
  (không có NVDA/VoiceOver/Orca); guard tĩnh không thay
  web-checker live của controller (desktop + mobile,
  forced-colors thật trên Windows).
- Ô tìm `type="search"` của ChargeFeeBrowse còn nút xóa gốc
  của trình duyệt nhỏ hơn 44px và không có nhãn riêng — hành
  vi gốc của trình duyệt, ngoài phạm vi sửa tối thiểu vòng
  này (cùng ghi nhận vòng 69).
- Nút mở hộp thoại bị ẩn bằng `visibility:hidden` (vẫn có
  `getClientRects`) chưa được coi như đã gỡ; hiện trạng menu
  của cổng đóng bằng gỡ khỏi DOM/`display:none` nên chưa gặp
  thật, ghi nhận để vòng sau cân nhắc nếu xuất hiện.
