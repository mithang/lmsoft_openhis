# Vòng 69 S2 — giao diện mẫu 3 web-base-web (OrgsClient, SystemAppsClient, TopOrgsClient)

Quy trình bắt buộc: Planning → Review → Development → Testing → Review →
Publishing. Slice này chỉ commit trên branch `dot-r69-baseweb-s2-ui` nền
V2.2 `b069a0668`, không merge/push (Publishing thuộc parent), không đụng
HO71, không đăng nhập, không ghi dữ liệu.

## Planning

- Phạm vi được giao: `src/components/OrgsClient.tsx`,
  `src/components/SystemAppsClient.tsx`,
  `src/components/TopOrgsClient.tsx`, test mới
  `tests/unit/round69-s2-ui.test.ts`, tài liệu này; được cập nhật test cũ
  khóa style cũ nếu chính thay đổi này làm stale, ghi rõ từng tệp.
- Chuẩn mẫu 3 đã chọn: thanh trên xanh đậm, menu ngang, không thanh bên;
  nội dung trắng trải hết chiều ngang, vạch trái một xanh `#003087`, đỏ
  chỉ cho lỗi thật, không gradient/thẻ nhiều màu/căn giữa/cụm giữa,
  tiếng Việt có dấu đầy đủ.
- Việc cần rà trong ba tệp: hộp trạng thái, nền xám, căn giữa còn sót.

## Review (senior tự duyệt, ghi quyết định)

Kết quả rà soát trên nền `b069a0668`:

- Không còn nền xám tĩnh phủ khối. Xám `#f0f4f5` còn lại đúng chỗ mẫu 3
  đã khóa ở vòng 50/65: đầu bảng, di chuột nút/dòng bảng, dòng chứa
  tiêu điểm. Quyết định: giữ nguyên, không gỡ xám đầu bảng/di chuột để
  tránh lệch mọi lưới còn lại của portal; test khóa xám đó (vòng 50/65)
  không sửa phần xám.
- Căn giữa còn lại chỉ là nhãn trong nút bấm 44px (`justify-center`),
  không phải hộp trạng thái hay cụm nội dung; giữ nguyên đích chạm.
- Lệch thật còn sót, sửa trong vòng này:
  - Hộp lỗi, hộp tải và panel chi tiết của OrgsClient/SystemAppsClient
    đã trắng vạch trái từ vòng 57/65 nhưng chưa khai căn trái tường
    minh như hộp trạng thái vòng 68.
  - Khung gốc còn `min-w-0 max-w-full`; hàng tìm kiếm, dòng đếm kết quả,
    đầu panel chi tiết và lưới chi tiết chưa khai trắng hết ngang căn
    trái.
  - Khung bảng còn `max-w-full` mâu thuẫn với `w-full` ở đuôi chuỗi lớp
    và bo góc `rounded` lớn hơn hộp trạng thái `rounded-sm`.
- TopOrgsClient không tự khai màu/lớp trình bày (test vòng 35/67 khóa:
  không mã màu, không `className`), toàn bộ trình bày thừa hưởng lưới
  dùng chung trắng hết ngang. Quyết định: chỉ ghi nhận rà soát vòng 69
  trong chú thích, không thêm lớp riêng để tránh hai khung lồng nhau.

## Development

- OrgsClient và SystemAppsClient (đối xứng nhau, chỉ trình bày):
  - Hộp lỗi/hộp tải/panel chi tiết thêm `text-left`, giữ nguyên vạch
    trái đỏ cho lỗi thật, một xanh `#003087` cho tải/chi tiết, chữ,
    vai trò live, `data-testid`, ref/tiêu điểm và nút thử lại.
  - Khung gốc, hàng tìm kiếm, dòng đếm, đầu panel chi tiết, lưới chi
    tiết (và đoạn ghi chú dưới chi tiết cơ sở) về
    `w-full min-w-0 max-w-none bg-white text-left`.
  - Khung bảng bỏ `max-w-full`, về `min-w-0 max-w-none`, bo
    `rounded-sm`, thêm `text-left`; giữ nguyên cuộn ngang, nhãn truy
    cập, `data-testid`, xám đầu bảng/di chuột và khử khung lồng của
    AppTable dùng chung.
- TopOrgsClient: chỉ thêm chú thích rà soát vòng 69, không đổi cấu hình
  lưới, cột, tìm kiếm hay tính chỉ-đọc.
- Không đổi điều kiện hiện, câu chữ hiển thị, API, logic tải/lọc/chi
  tiết, phân quyền hay dữ liệu.

Test cũ cập nhật vì chính thay đổi này làm stale (ghi rõ, không nới lỏng
khóa):

- `tests/unit/round57-s2-ui.test.ts`: hộp lỗi/tải OrgsClient/
  SystemAppsClient thêm `text-left` (hằng `LOAD_BOX_LEFT`/
  `ERROR_BOX_LEFT`); AppOrgAuthClient ngoài phạm vi vòng 69 giữ hộp cũ.
- `tests/unit/round65-s2-ui.test.ts`: khung chi tiết thêm `text-left`.
- `tests/unit/round20-s3-premium.test.ts`: khung bảng bỏ `max-w-full`,
  bo nhỏ, căn trái; dòng đếm hết ngang căn trái; khung chi tiết thêm
  `text-left`.
- `tests/unit/dot3397-baseweb-ocean-crud2.test.ts`: khung bảng hai
  component bỏ `max-w-full`.
- `tests/unit/dot3403-baseweb-ocean-f3.test.ts`: khung gốc và khung bảng
  SystemAppsClient bỏ `max-w-full`, trắng hết ngang căn trái.

## Testing

- Test mới `tests/unit/round69-s2-ui.test.ts` viết trước, chạy đỏ trên
  nền chưa sửa: 5 failed / 1 passed; sau khi sửa: 6/6 passed.
- Chạy targeted các test liên quan ba component và các test vừa cập
  nhật, cộng `tsc --noEmit`. Kết quả cụ thể ghi trong báo cáo bàn giao
  của slice; test đỏ sẵn trên nền (nếu có) ghi riêng ở mục residual,
  không nhận là do vòng này và không sửa ngoài phạm vi.

## Review sau sửa

- Rà lại diff: chỉ ba tệp component được giao, test mới, tài liệu này
  và năm test cũ liệt kê ở trên. Không gradient, không màu lạ, đỏ chỉ
  ở hộp lỗi thật (vạch trái + chữ), không `text-center`/`mx-auto`/
  viền đứt, không bóng nặng.
- Tiếng Việt hiển thị giữ nguyên câu chữ có dấu; chú thích và tài liệu
  mới viết có dấu đầy đủ.

## Publishing

- Một commit duy nhất trên branch `dot-r69-baseweb-s2-ui` cho parent
  kiểm tra, hợp nhất và đẩy; worker không merge/push, không xóa branch.

## Residual trung thực

- Chưa kiểm trực tiếp trên trình duyệt trong slice này (không đăng
  nhập theo phân công): web-checker xác nhận máy tính và điện thoại sau
  khi parent hợp nhất, gồm hộp lỗi/tải/chi tiết căn trái và bảng hết
  ngang không tràn ngang ngoài vùng cuộn bảng.
- Trạng thái rỗng trong bảng do AppTable dùng chung và
  `mau3EmptyTableCls` vẽ, ngoài ba tệp được giao nên không sửa tại đây.
- Xám đầu bảng/di chuột `#f0f4f5` giữ nguyên có chủ đích theo mẫu 3
  vòng 50/65; nếu parent muốn bỏ hẳn xám này phải là quyết định toàn
  portal, không làm lệch riêng hai màn hình.
- Chín test đỏ sẵn trên nền `b069a0668` trong cụm 44 tệp test liên
  quan ba component (kiểm chứng bằng cách chạy cùng bảy tệp trên cây
  chính ở nền, đỏ giống hệt): `dot-r22-s3-premium` (2),
  `dot-r22-s4-a11y` (2), `dot3363-baseweb-premium-coso` (1),
  `dot3398-baseweb-viet-dau-a11y` (1), `dot3403-baseweb-ocean-f3` mục
  ô nhập `.his-input` (1), `round40-s4-a11y` (1), `round63-s2-ui` (1).
  Ngoài phạm vi ba tệp vòng 69, không sửa trong slice này; thay đổi
  vòng 69 không thêm test đỏ nào (322 passed trong cụm trên).
