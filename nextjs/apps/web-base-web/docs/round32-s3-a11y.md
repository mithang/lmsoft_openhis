# Vòng 32 S3 web-base-web — a11y/biểu mẫu: ủy quyền cơ sở còn disabled gốc gỡ tiêu điểm, lỗi nhóm chưa gắn vào ô tích

Nền V2.2 `1724b0198`, nhánh `dot-r32-baseweb-s3-a11y`, worktree
`~/workspace/wt-r32-s3`. Không merge/push, không đụng HO71,
tránh Shell.tsx và file premium S2 có thể chạm.

## 1. Planning

Họ disjoint vòng này: `src/components/AppOrgAuthClient.tsx`
(ủy quyền cơ sở cho ứng dụng). Vòng 22 S4 đã làm nhãn ô
tích/nút và cuộn bàn phím, vòng 27 S3 đã đưa tiêu điểm tới
kết quả sau ghi/tải lại, nhưng chưa chạm thuộc tính vô hiệu
gốc của chính các điều khiển; vòng 21–31 đã xử lưới CRUD,
phân trang, tab, hộp thoại xác nhận, panel chọn/cây chọn,
nút tải lại/đăng xuất/đăng nhập, biểu mẫu đổi mật khẩu,
trang hệ thống, tỉ lệ BHYT/xuất Excel — không trùng. Rà
WCAG 2.2 AA (2.4.3 thứ tự tiêu điểm, 2.4.7 tiêu điểm nhìn
thấy, 3.3.1 nhận diện lỗi, 4.1.2 tên/vai trò/trạng thái,
4.1.3 thông báo trạng thái, 1.4.3 tương phản, 2.5.8 đích
chạm) tìm được lỗi thật:

- Nút Lưu/Ủy quyền tất cả/Hủy tất cả, ô chọn ứng dụng, ô
  tích cơ sở và hai nút tải lại đều dùng `disabled` gốc: bấm
  Lưu bằng Enter thì nút đang giữ tiêu điểm tự vô hiệu, tiêu
  điểm rơi về body suốt lúc ghi (vòng 27 chỉ cứu tiêu điểm
  sau khi ghi xong); thay đổi bên ngoài đặt `staleAuth`
  trong lúc ô tích đang giữ tiêu điểm cũng gỡ tiêu điểm khỏi
  ô tích. Điều khiển `disabled` gốc còn bị trình đọc màn
  hình bỏ qua nên trạng thái khóa không đọc được tại chỗ.
- Lỗi nhóm "chưa chọn cơ sở" chỉ gắn `aria-describedby` lên
  thẻ `ul`; ô tích đầu tiên được đưa tiêu điểm tới không
  mang mô tả lỗi nên người dùng nghe tên cơ sở mà không nghe
  lý do bị đưa tới đó.
- Vùng ủy quyền chưa có `aria-busy` cấp vùng khi đang ghi.

Senior tự duyệt: mọi điều khiển chuyển sang `aria-disabled`
đúng điều kiện khóa cũ + guard ở đầu handler (mẫu vòng 25
S4b/28/31), tiêu điểm ở lại điều khiển trong lúc
busy/stale, kết quả vẫn đưa tiêu điểm tới như vòng 27; ô
tích mang `aria-describedby` trỏ lỗi nhóm khi có lỗi;
`section` có `aria-busy` khi đang ghi; Enter trong ô tìm cơ
sở giữ nguyên không gửi (lọc trực tiếp, tuyệt đối không kích
hoạt Lưu gây ghi ngoài ý định). Không đổi
API/nghiệp vụ/nhãn/data-testid, đích chạm ≥44px, tương phản
AA, focus-visible xanh nước biển giữ nguyên. DOD: test đỏ
trước, targeted xanh, tsc phạm vi xanh, tiếng Việt có dấu.

## 2. Review (kế hoạch)

Phạm vi 1 file mã (`src/components/AppOrgAuthClient.tsx`) +
test mới `round32-s3-a11y.test.ts` + tài liệu này + cập nhật
tương đương năm khóa cũ (`dot-r22-s3-premium`, `round14-s3`,
`round16-s1` khóa chuỗi `disabled` của nút hành động;
`dot3397`, `dot3407` khóa `disabled:text` của tệp này),
không nới điều kiện chặn. Không chồng slice khác vòng 32,
không Shell/globals/gói dùng chung.

## 3. Development

- Nút Lưu: `aria-disabled={busy || !dirty || staleAuth}` +
  guard cùng điều kiện trước `save()`; Ủy quyền tất cả/Hủy
  tất cả: `aria-disabled={busy || staleAuth}` + guard trước
  khi mở hộp xác nhận. Lớp `disabled:` thành `aria-disabled:`
  tương đương, giữ màu chữ phụ đạt AA, không mờ opacity.
- Ô tích cơ sở: `aria-disabled={busy || staleAuth}` + guard
  đầu `onChange`; thêm `aria-describedby` trỏ lỗi nhóm khi
  có lỗi. Ô chọn ứng dụng: `aria-disabled={busy}` + guard
  khôi phục giá trị đang chọn khi đang ghi. Hai nút tải lại
  (lỗi danh sách cơ sở, trạng thái cũ): `aria-disabled={busy}`
  + guard.
- `runWrite` chặn ghi chồng bằng `busyRef` ngay tại đầu
  (nút `aria-disabled` vẫn bấm được về mặt DOM trước khi
  React render lại), nhả cờ trong `finally`.
- `section` ủy quyền có `aria-busy={busy || undefined}`.

## 4. Testing

- Test đỏ trước: `round32-s3-a11y.test.ts` 9 đỏ / 4 xanh trên
  nền chưa sửa.
- Sau sửa: targeted + hồi quy liên quan xanh (ghi số thật ở
  báo cáo commit), kèm `round14-s3`, `round14-s4`,
  `round16-s1`, `round27-s3`, `dot3359`, `dot3347`,
  `round13-s3`, `dot-r22-s4`, tsc phạm vi app. Không build,
  không login, không POST thật.
- Bốn tệp test cũ (`dot-r22-s3-premium` 5 mục, `round18-s2`
  1 mục, `dot3397` 1 mục, `dot3407` 1 mục) đỏ 8 mục ngay
  trên nền chưa sửa (đã đối chiếu bằng stash), sau sửa vẫn
  đúng 8 mục đó, không phải do slice này.

## 5. Review (kết quả)

Đối chiếu: điều kiện khóa bằng đúng điều kiện cũ (`busy`,
`!dirty`, `staleAuth`) ở cả thuộc tính lẫn guard; tiêu điểm
ở lại điều khiển trong lúc busy/stale thay vì rơi về body;
lỗi nhóm đọc kèm ô tích được đưa tiêu điểm tới; nhãn, API
(đúng ba action ghi cũ), đích chạm ≥44px, tương phản AA,
focus-visible xanh nước biển không đổi (khóa bằng test);
không tabIndex dương; tiếng Việt có dấu.

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r32-baseweb-s3-a11y`, không
merge/push — parent merge/push sau review.

Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
(NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
trong slice này. Web-checker live của vòng cần xác nhận bằng
bàn phím thật: Enter ở nút Lưu giữ tiêu điểm ở nút trong lúc
ghi rồi tới thông báo kết quả, ô tích giữ tiêu điểm khi
trạng thái cũ khóa danh sách, lỗi nhóm được đọc kèm ô tích
đầu tiên, đổi ứng dụng trong lúc đang ghi không đổi lựa chọn.
