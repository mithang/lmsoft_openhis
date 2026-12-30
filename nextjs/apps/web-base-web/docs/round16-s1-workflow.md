# Vòng 16 slice S1 — defect checkstate ủy quyền cơ sở/ứng dụng (LC-030/036..038)

- Nền: V2.2 `146084352`, branch `dot-r16-baseweb-s1-auth-checkstate`,
  worktree riêng `~/workspace/wt-r16-s1`.
- Phạm vi duy nhất: component ủy quyền cơ sở cho ứng dụng
  (`src/components/AppOrgAuthClient.tsx`), thư viện checkstate của
  chính component đó (`src/lib/app-org-auth.ts`), kiểm thử liên quan
  (`tests/unit/round16-s1-auth-checkstate.test.ts` mới và một dòng
  khẳng định trong `tests/unit/round14-s3-ui-auth.test.ts` theo mã
  mới), tài liệu này.
- Ngoài phạm vi: không sửa BFF/backend/hợp đồng `appid` (đã chốt ở
  vòng 14), không chạy bản dựng (RAM thấp, web-checker giữ khóa
  dựng), không đăng nhập, không hợp nhất, không đẩy mã, không đụng
  cây HO71, không tự nâng PASS live cho mục nào.

## 1. Planning (lập kế hoạch)

Bốn mục thuộc slice: LC-030 `Organize/GetAuthOrganizeList`, LC-036
`Application/Organizes`, LC-037 `Application/UpdateAuthOrganizeList`,
LC-038 `Application/AuthAllOrganize`. Vòng 14 đã sửa đường đọc/ghi
(`appid` qua BFF, khóa ghi/xóa, wildcard ủy quyền tất cả); vòng này
rà riêng phía hiển thị và đồng bộ checkstate trong component, tìm
được bốn defect còn lại:

1. Số đếm "Đã ủy quyền X / Y cơ sở" lấy từ lựa chọn đang sửa dở
   (`checked.size`) nên tích thêm chưa lưu đã hiện như đã ủy quyền,
   bỏ tích chưa lưu đã hiện như đã thu quyền — số đếm nói dối trạng
   thái đã lưu (LC-030/036).
2. Ghi xong (lưu từng cơ sở, ủy quyền tất cả) chỉ hiện thông báo
   thành công của backend sau khi đọc lại, không đối chiếu
   checkstate đọc lại với thao tác vừa thực hiện; đọc lại lệch vẫn
   hiện thành công trơn (LC-037/038).
3. Nút hàng ở mục quản trị bên dưới ghi cấp/thu quyền mọi cơ sở
   trong lúc danh sách tích đang ghi (`busy`) bị bỏ qua lặng lẽ:
   lần đọc lại của lần ghi đang chạy có thể đã lấy dữ liệu trước
   thay đổi bên ngoài nên checkstate hiện cũ mà không có dấu hiệu;
   khi đã đánh dấu trạng thái cũ (stale) thì nút Lưu khóa nhưng
   "Ủy quyền tất cả"/"Hủy tất cả" vẫn bấm được, ghi đè kết quả mới
   (LC-036/038). Xác nhận ủy quyền/hủy tất cả khi đang sửa dở cũng
   không nói sẽ bỏ thay đổi chưa lưu.
4. Đọc lại danh sách cơ sở không xóa lựa chọn tích cũ: đổi ứng
   dụng mà lần đọc lỗi thì `checked` của ứng dụng trước còn nguyên
   trong bộ nhớ, lỗi nhóm "chưa chọn cơ sở" của lần lưu rỗng trước
   cũng ở lại sau khi tải lại (LC-036).

Tiêu chí hoàn thành đo được: số đã ủy quyền luôn từ checkstate đã
lưu, lựa chọn sửa dở hiện riêng; sau ghi có đối chiếu checkstate
đọc lại và cảnh báo khi lệch; thay đổi bên ngoài lúc đang ghi được
đọc lại thêm có trần, trạng thái cũ khóa cả ba nút ghi; đọc lại xóa
lựa chọn cũ ngay từ đầu; kiểm thử mới và kiểm thử liên quan xanh,
kiểm tra kiểu thoát 0; giao diện giữ premium ocean, tiếng Việt đủ
dấu, không ký tự CJK trong phạm vi.

## 2. Review (rà soát kế hoạch — senior tự phê duyệt)

Quyết định của senior, tự phê duyệt và ghi tại đây:

1. **Không tự suy trạng thái sau ghi, chỉ đối chiếu.** Trạng thái
   tích vẫn lấy từ lần đọc lại thật như vòng 14; vòng này chỉ thêm
   phép đối chiếu kỳ vọng (lưu từng cơ sở khớp đúng tập đã gửi, ủy
   quyền tất cả thì mọi cơ sở đều tích) để cảnh báo khi lệch, không
   tự sửa hiển thị theo nút vừa bấm. Dòng dùng chung toàn cục
   `ApplicationId='*'` nếu có vẫn làm checkstate lớn hơn 0 theo
   SQL gốc — cảnh báo lệch là trung thực, không che.
2. **Thay đổi bên ngoài lúc đang ghi: đọc lại thêm, có trần.**
   Đánh dấu chờ và đọc lại thêm tối đa ba lượt sau lần ghi hiện
   tại; còn tồn đọng hoặc ghi thất bại mà đã có thay đổi bên ngoài
   thì đánh dấu trạng thái cũ và khóa ghi tới khi người dùng tải
   lại, thay vì bỏ qua lặng lẽ hoặc lặp vô hạn.
3. **Trạng thái cũ khóa mọi nút ghi của danh sách tích.** Lưu, ủy
   quyền tất cả và hủy tất cả cùng khóa khi stale; banner nói rõ
   tải lại sẽ bỏ thay đổi chưa lưu. Đổi ứng dụng vẫn cho phép vì
   không ghi đè dữ liệu của ứng dụng đang cũ.
4. **Số đếm tách bạch đã lưu và đang chọn.** "Đã ủy quyền" chỉ từ
   checkstate đã lưu; khi sửa dở hiện thêm "đang chọn N cơ sở, có
   thay đổi chưa lưu"; đang tìm kiếm hiện thêm số cơ sở khớp từ
   khóa để không đọc nhầm số tổng.
5. **Không mở rộng phạm vi.** Không sửa BFF, backend, trang lưới
   quản trị hay nút hàng; sự kiện đồng bộ sẵn có của vòng 14 giữ
   nguyên hợp đồng, chỉ sửa phía nhận trong component ủy quyền.

## 3. Development (thực hiện)

- `src/lib/app-org-auth.ts`: thêm `savedAuthCount` (đếm node
  checkstate đã lưu) và `authCheckstateMatches` (đối chiếu kỳ vọng
  sau ghi cho lưu từng cơ sở/ủy quyền tất cả/hủy tất cả, fail-closed
  khi thiếu hoặc trùng danh sách đã gửi); ghi chú vòng 16 ở đầu tệp.
- `src/components/AppOrgAuthClient.tsx`:
  - `loadOrgs` trả về danh sách node đọc lại (hoặc `null`), xóa
    `checked` và lỗi nhóm ngay khi bắt đầu đọc.
  - Sự kiện nút hàng đến lúc đang ghi được ghi nhớ bằng
    `pendingExternalReloadRef`; `runWrite` đọc lại thêm tối đa ba
    lượt, còn tồn đọng hoặc ghi lỗi kèm thay đổi bên ngoài thì
    đánh dấu stale.
  - Sau ghi, đối chiếu checkstate đọc lại bằng
    `authCheckstateMatches`; lệch thì thông báo cảnh báo kiểm tra
    trước khi lưu tiếp, đọc lại lỗi giữ thông báo cũ.
  - Nhãn đếm dùng `savedAuthCount`, hiện riêng số đang chọn khi
    sửa dở và số khớp từ khóa khi tìm kiếm.
  - "Ủy quyền tất cả"/"Hủy tất cả" khóa khi stale; hộp thoại xác
    nhận hai thao tác này nói rõ sẽ bỏ thay đổi chưa lưu khi đang
    sửa dở; banner stale cập nhật đúng các nút bị khóa.
- Kiểm thử mới khóa bốn defect; một khẳng định vòng 14 S3 cập nhật
  theo dòng `let reloaded` mới. Toàn bộ chuỗi hiển thị mới tiếng
  Việt đủ dấu, giữ token ocean và nút cao tối thiểu 44px sẵn có.

## 4. Testing (kiểm thử)

- Kiểm thử đích: `round16-s1-auth-checkstate` (10 kiểm thử) cùng
  kiểm thử liên quan vòng 13 S3, vòng 14 S1/S3/S4 — tổng 65 kiểm
  thử, tất cả PASS (chạy bằng vitest trong worktree, giới hạn bộ
  nhớ đệm 512MB vì RAM thấp).
- Kiểm tra kiểu toàn ứng dụng `tsc --noEmit` không báo lỗi.
- Không chạy bản dựng và không đăng nhập theo đúng phạm vi; kiểm
  chứng trực tiếp trên web thật (tích/lưu/ủy quyền tất cả trên ứng
  dụng giả, số đếm trước/sau khớp dữ liệu thật) thuộc web-checker
  sau khi parent hợp nhất.

## 5. Review (rà soát sau thực hiện)

- Diff chỉ nằm trong phạm vi đã giao: component ủy quyền, thư viện
  checkstate của nó, kiểm thử liên quan và tài liệu này; không đụng
  BFF/backend/lưới quản trị, không đổi hợp đồng sự kiện vòng 14.
- Đối chiếu lại bốn defect: số đếm đã lưu tách khỏi lựa chọn sửa
  dở; đối chiếu sau ghi có cảnh báo lệch; thay đổi bên ngoài lúc
  đang ghi không còn bị bỏ qua và stale khóa cả ba nút ghi; đọc
  lại xóa lựa chọn cũ từ đầu. Không mục LC nào được tự nâng PASS
  live trong slice này.

## 6. Publishing (bàn giao)

- Commit trên branch `dot-r16-baseweb-s1-auth-checkstate` và báo mã
  băm (hash) cùng kết quả kiểm thử cho parent; không tự hợp nhất,
  không tự đẩy mã. Parent hợp nhất rồi giao web-checker kiểm chứng
  trực tiếp LC-030/036..038 trên ứng dụng giả và khôi phục nguyên
  trạng trước khi ghi bất kỳ PASS live nào.
