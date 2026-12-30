# Vòng 29 S1 — Liên kết đổi mật khẩu trong Shell (web-base-web)

Nền: V2.2 `3886acac5`. Nhánh: `dot-r29-baseweb-s1-shell-link`.
Phạm vi: `src/components/Shell.tsx`, test targeted, tài liệu này.
Không merge/push (parent), không đụng HO71 hay file slice khác.

## 1. Planning (kế hoạch)

Vòng 28 đã có trang `/doi-mat-khau` cho phiên hạn chế
MustChangePassword, nhưng phiên thường đã đăng nhập không có lối
vào tự nguyện đổi mật khẩu từ khung Shell. Slice này thêm liên kết
đó, tiếng Việt có dấu, đúng premium ocean xanh biển + trắng.

## 2. Review (rà soát trước khi làm — senior tự phê duyệt)

- Mẫu HIS/EMR và cổng quản trị: đổi mật khẩu là hành động tài khoản,
  nằm cạnh danh tính phiên/đăng xuất, không nằm trong menu nghiệp
  vụ tĩnh (menu tĩnh đối chiếu bản gốc, thêm mục sẽ lệch đối chiếu
  và đếm mục) và không chiếm ô điều hướng nhanh điện thoại (5 ô
  nghiệp vụ thường dùng).
- Senior tự phê duyệt: nút trắng chữ xanh biển đậm `#073B5C` kèm
  biểu tượng khiên trang trí trong thẻ phiên thanh bên (máy tính);
  nút trắng viền xanh biển chữ `#0A5C8C` ở thanh trên cùng cạnh
  đăng xuất (điện thoại/máy tính bảng). Vùng bấm tối thiểu 44px,
  vòng focus nhìn rõ trên cả nền xanh biển lẫn nền trắng.
- Phù hợp phiên: chỉ hiện khi Shell phục vụ phiên đã đăng nhập có
  danh tính (`userCode` không rỗng) và không ở chính trang
  `/doi-mat-khau`. Phiên hạn chế MustChangePassword không bao giờ
  thấy Shell (`requireOperator` chuyển thẳng về trang đổi mật khẩu,
  trang đó không dùng Shell); chưa đăng nhập bị chuyển về `/login`.
  Không đổi logic phiên, guard, route hay nghiệp vụ đổi mật khẩu.

## 3. Development (phát triển)

`Shell.tsx`: hằng `SHELL_CHANGE_PASSWORD_HREF`, hàm thuần
`shellChangePasswordLinkVisible(userCode, pathname)`, component
`ChangePasswordLink` hai biến thể `sidebar`/`topbar`
(`prefetch={false}` như mọi liên kết Shell), đặt cạnh
`LogoutButton` ở cả hai vị trí.

## 4. Testing (kiểm thử)

Test targeted `tests/unit/round29-s1-shell-link.test.ts` khóa:
đúng href/nhãn có dấu, điều kiện hiện theo phiên, phiên hạn chế
không qua Shell, hiện cả hai khung hình, không lọt vào menu
tĩnh/điều hướng nhanh, 44px + focus ocean. Kèm `tsc --noEmit`.
Kết quả ghi trong báo cáo slice gửi parent (không ghi số chưa chạy).

## 5. Review (rà soát sau khi làm)

Đối chiếu diff chỉ gồm 3 file trong phạm vi; không sửa
`globals.css`, route, guard hay file slice song song. Liên kết
dùng `next/link` nội bộ nên không hủy phiên như liên kết SSO gốc.

## 6. Publishing (phát hành)

Commit trên nhánh riêng, không merge/push — parent kiểm tra, merge
và kiểm tra trực tiếp trên web thật cùng các slice vòng 29.
