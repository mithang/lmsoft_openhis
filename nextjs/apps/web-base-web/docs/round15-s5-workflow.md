# Vòng 15 slice S5 — Premium ocean và tiếng Việt có dấu (web-base-web)

- **Nền:** `V2.2` tại `e55bec24a`, nhánh `dot-r15-baseweb-s5-premium`,
  cây làm việc riêng `~/workspace/wt-r15-s5`.
- **Phạm vi duy nhất:** `src/app/globals.css`; thành phần khung trang,
  bố cục, đăng nhập và trang chủ (`src/components/Shell.tsx`,
  `src/components/LogoutButton.tsx`, `src/app/layout.tsx`,
  `src/app/login/page.tsx`, `src/components/LoginForm.tsx`,
  `src/app/page.tsx`, cùng hai trang hệ thống `src/app/error.tsx`,
  `src/app/not-found.tsx` thuộc họ bố cục); kiểm thử mới
  `tests/unit/dot-r15-s5*.test.ts`; tài liệu này. Không đụng route
  nghiệp vụ họ F2–F7, không dựng bản nặng, không đăng nhập trực tiếp,
  không hợp nhất, không đẩy mã, không đụng HO71.

## 1. Planning (lập kế hoạch)

Nghiên cứu mẫu đã phê duyệt trong `docs/ux-redesign-senior-approve.md`:
Epic/Oracle Health (bàn làm việc theo vai trò, trạng thái kèm chữ),
Bahmni/OpenMRS (hệ thống thiết kế có kỷ luật, nhãn chữ rõ), bảng điều
khiển quản trị dữ liệu nền (mã là danh tính, hiệu lực là vòng đời,
xác nhận theo hậu quả), FPT eHospital/VNPT HIS/Viettel HIS (thuật ngữ
nghiệp vụ Việt Nam, trạng thái hiệu lực và kết nối hiện rõ). Mục 4, 5
và 6.1 của hồ sơ đó chốt: khung xanh biển sâu, thẻ trắng trên nền
xanh rất nhạt, một hành động chính nổi bật, trạng thái không chỉ dựa
vào màu, tiếng Việt có dấu đầy đủ, điện thoại không tràn ngang.

Hiện trạng đo trên nền `e55bec24a`: khung trang, trang chủ và đăng
nhập đã premium ocean từ các vòng trước, nhưng còn bốn khoảng trống
nhìn thấy được: (1) trang lỗi và trang không tìm thấy vẫn là chữ
phẳng xám/xanh ngọc cũ, không thương hiệu, không thẻ; (2) thẻ chỉ số
trang chủ chỉ báo trạng thái kết nối bằng chấm màu khi đã kết nối,
chưa có chữ trạng thái đi kèm; (3) nút đăng xuất và nút về trang chủ
đăng nhập chung cấm xuống dòng nên dễ đẩy tràn thanh trên cùng trên
điện thoại hẹp; (4) nút hiện/ẩn mật khẩu nằm trong nhãn bao quanh ô
mật khẩu, bấm nút có thể kéo tiêu điểm về ô nhập. Ngoài ra chuỗi
hiển thị “Menu theo vai trò” và “mục menu” ở trang chủ là tiếng Việt
thiếu dấu (từ mượn chưa Việt hoá), trái quy tắc mục 4.6 của hồ sơ.

Bảng màu giữ nguyên và chỉ dùng đúng vai: xanh biển đậm `#073B5C`,
xanh biển tiêu đề `#0A4D73`, xanh biển chính `#0A5C8C` (nút chính,
liên kết, chữ nhỏ), xanh biển sáng `#1283C3` chỉ làm vạch trang trí,
viền và vòng tiêu điểm thành phần giao diện — không làm chữ nhỏ vì
trắng trên `#1283C3` chỉ đạt 4,15:1. Trắng sạch và nền `#F4F9FC`
nghiêm túc kiểu hệ thống thông tin bệnh viện, không xanh ngọc chủ đạo,
không cầu vồng.

Tiêu chí hoàn thành đo được: trang lỗi/không tìm thấy có thẻ trắng,
dải thương hiệu xanh biển và hành động xếp dọc không tràn ở 390px;
thẻ chỉ số có chữ “Đang kết nối”/“Chưa kết nối” kèm chấm; nút đăng
xuất xuống dòng được trong khung; nhãn biểu mẫu đăng nhập gắn bằng
`htmlFor` tường minh; không còn chuỗi “Menu”/“mục menu” hiển thị ở
trang chủ; quét phạm vi không có ký tự CJK; mọi cặp chữ/nền mới đạt
tương phản AA tối thiểu 4,5:1; kiểm thử mới và kiểm thử liên quan
xanh; kiểm tra kiểu toàn ứng dụng thoát 0.

## 2. Review (rà soát kế hoạch — senior tự phê duyệt)

Quyết định của senior, tự phê duyệt và ghi tại đây:

1. **Không thêm chức năng giả.** Không thêm ô tìm kiếm toàn cục hay
   nút không có dữ liệu thật phía sau; nâng cấp chỉ gồm trình bày,
   trạng thái kèm chữ, khả năng tiếp cận và chống tràn. Liên kết
   “Về đầu nội dung” ở chân trang neo tới đúng nội dung chính sẵn có.
2. **Trang lỗi và trang không tìm thấy thuộc họ bố cục** nên nằm
   trong phạm vi slice này; chúng không phải route nghiệp vụ F2–F7.
   Mã tra cứu lỗi vẫn hiện nguyên văn để báo kỹ thuật, chỉ đổi khung
   trình bày thành thẻ trắng có vạch nhấn xanh biển.
3. **Trạng thái phải đọc thành chữ.** Chấm trạng thái luôn đi cùng
   chữ “Đang kết nối” hoặc “Chưa kết nối” trên thẻ chỉ số, đúng
   nguyên tắc “chữ đi cùng màu” của hồ sơ thiết kế.
4. **Việt hoá chuỗi hiển thị thiếu dấu trong phạm vi:** “Menu theo
   vai trò” thành “Danh mục theo vai trò”, “mục menu” thành “mục
   danh mục”. Tên riêng “Viet HIS”, “Base Web”, viết tắt “SSO” kèm
   giải thích tiếng Việt và mã kỹ thuật trong chú thích giữ nguyên.
   Chuỗi “Menu theo vai trò” còn ở `src/app/api/connection-status`
   nằm ngoài phạm vi slice này, để slice sở hữu route đó sửa.
5. **Không đổi logic phiên, đăng nhập, dữ liệu hay đường dẫn.**
   Khoá gửi lặp, đích chuyển hướng an toàn, liên kết đăng nhập
   chung và mọi lời gọi dữ liệu thật của trang chủ giữ nguyên.

## 3. Development (phát triển)

- `src/app/globals.css`: lớp vòng 15 ở cuối tệp — phông chữ ưu tiên
  tiếng Việt, thẻ trang hệ thống (lỗi/không tìm thấy), nhãn trạng
  thái thẻ chỉ số, chống tràn nút phiên, điện thoại hẹp, giảm chuyển
  động, tương phản cưỡng bức và in ấn trả nền trắng.
- `src/app/error.tsx`, `src/app/not-found.tsx`: thẻ trắng trên nền
  xanh rất nhạt, huy hiệu thương hiệu, nhãn loại trang, mã lỗi trong
  chip xuống dòng được, hành động chính xanh biển xếp dọc trên điện
  thoại; bỏ hẳn lớp xám/xanh ngọc cũ.
- `src/app/page.tsx`: thẻ chỉ số thêm chữ trạng thái kết nối kèm
  chấm, Việt hoá “Danh mục theo vai trò”/“mục danh mục”.
- `src/components/Shell.tsx`: thẻ phiên thêm dòng nhắc kiểm tra mã,
  tên và trạng thái hiệu lực trước khi lưu; chân trang thêm liên kết
  “Về đầu nội dung”.
- `src/components/LogoutButton.tsx`: nút cho phép xuống dòng và thu hẹp
  trong khung thay vì cấm xuống dòng; thông báo lỗi chiếm hết bề
  ngang hàng nút.
- `src/components/LoginForm.tsx`: nhãn gắn `htmlFor` tường minh, nút
  hiện/ẩn mật khẩu ra khỏi nhãn, thêm gợi ý tiếng Việt có dấu dưới
  hai ô nhập; nối lỗi `aria-describedby` giữ nguyên như cũ.
- `src/app/login/page.tsx`, `src/app/layout.tsx`: giữ nguyên bố cục
  và siêu dữ liệu đã đạt chuẩn; chỉ chạm khi quét chuỗi phát hiện
  thiếu dấu (kết quả quét ghi ở mục 5).

## 4. Testing (kiểm thử)

Kiểm thử mới `tests/unit/dot-r15-s5-premium-ocean.test.ts` khoá:
bảng màu và tương phản AA tính trực tiếp từ mã màu, thẻ trang hệ
thống, chữ trạng thái thẻ chỉ số, nhãn `htmlFor`, nút phiên không
cấm xuống dòng, không CJK và không chuỗi thiếu dấu trong phạm vi,
cân bằng ngoặc của `globals.css`, lớp điện thoại/giảm chuyển
động/tương phản cưỡng bức/in ấn. Chạy kiểm thử mới cùng các kiểm thử
liên quan khung trang/trang chủ/đăng nhập/tiếng Việt của các vòng
trước và `tsc --noEmit` toàn ứng dụng. Không dựng bản nặng, không
đăng nhập trực tiếp theo đúng phạm vi được giao; kiểm chứng trực
tiếp trên web thật thuộc về người kiểm tra web sau khi hợp nhất.

## 5. Review (rà soát sau kiểm thử)

Kết quả chạy thật trên cây làm việc này: kiểm thử mới vòng 15 S5
12/12 xanh; đợt kiểm thử liên quan 11 tệp (kiểm thử mới, vòng 13
S1/S2, dot-3345, dot-3357, dot-3379, dot-3396, dot-3410, dot-3418,
dot-3419, dot-3422) 94/94 xanh; `tsc --noEmit` toàn ứng dụng thoát
0. Quét phạm vi: 0 ký tự CJK ở cả 9 tệp; chuỗi hiển thị đã sửa là
“Menu theo vai trò” thành “Danh mục theo vai trò” và “mục menu”
thành “mục danh mục” ở trang chủ; trang đăng nhập và bố cục không
phát hiện chuỗi thiếu dấu nên giữ nguyên. Lớp CSS mới dùng biến mã
thiết kế thay mã màu trực tiếp để không phá các kiểm thử bảng màu
của vòng trước quét tới cuối tệp. Chưa dựng bản nặng, chưa đăng
nhập trực tiếp và chưa chụp ảnh theo đúng phạm vi được giao; bằng
chứng trực tiếp trên web thật (máy tính và điện thoại 390px) thuộc
về người kiểm tra web sau khi parent hợp nhất, slice không tự nâng
kết quả trực tiếp nào.

## 6. Publishing (phát hành)

Commit cục bộ trên nhánh `dot-r15-baseweb-s5-premium` cho parent kiểm
chứng, hợp nhất và đẩy mã. Slice không tự hợp nhất, không đẩy mã,
không xoá Web MVC.
