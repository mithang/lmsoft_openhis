# Quyết định giao diện mẫu 3 — web-base-hosp

## Quyết định

Người dùng đã chọn **mẫu 3** cho portal web-base-hosp và yêu cầu áp dụng
**toàn màn hình** (full màn hình) cho hệ thống, thông báo, biểu mẫu và hộp
thoại. Senior tự duyệt thiết kế theo quy trình bắt buộc
(Planning → Review → Development → Testing → Review → Publishing) và ghi
quyết định tại tài liệu này để toàn portal áp dụng thống nhất, không hỏi lại.

Mẫu 3 thay thế hướng "premium gradient" trước đó: giao diện phải **trắng,
nghiêm túc, xanh biển đậm một màu** — đúng tính chất hệ thống thông tin
bệnh viện (HIS), không trang trí phô trương.

## Chuẩn màu

- Nền chính: trắng `#FFFFFF`. Thẻ/panel trắng, viền `#D7E6F0`/`#E3F0F7`.
- Màu nhấn duy nhất: xanh biển đậm `#003087` ở dạng **đặc** (nút chính,
  vạch trên đầu trang/thẻ, đầu bảng, biểu tượng, tiêu đề chính, trạng thái
  đang chọn). Rê chuột nút chính dùng sắc cùng họ `#003087`.
- Sắc nhạt cùng họ xanh biển chỉ để phân lớp nhẹ: nền `#F4F9FC`, viền
  `#C7DFEE`, dòng đang chọn `#EAF2F8`, khung chờ `#D7E6EF`.
- Chữ: slate-900 cho tiêu đề/nội dung chính, slate-600/700 cho mô tả.
- **Cấm gradient** mọi hình thức (nền, nút, đầu bảng, vạch nhấn, khung chờ
  shimmer, quầng sáng blur, thẻ kính mờ). Khung chờ dùng màu đặc nhịp mờ dần.
- **Cấm nhiều màu trang trí**: không amber/sky/teal/emerald/violet/hồng/cam
  làm điểm nhấn. Cảnh báo thường dùng trắng + viền/vạch xanh biển đậm kèm
  biểu tượng và chữ rõ nghĩa, không dựa vào màu đơn thuần.
- Ngoại lệ ngữ nghĩa duy nhất: đỏ (red-700/800) cho lỗi/xóa/nguy hiểm, luôn
  kèm chữ và biểu tượng; không dùng đỏ làm trang trí.

## Chuẩn bố cục toàn màn hình

- Nội dung **trải hết chiều ngang** vùng chứa: bỏ `max-width` gom giữa cho
  trang hệ thống, thông báo, biểu mẫu và hộp thoại; bảng dùng `w-full`
  (cuộn ngang trong khung riêng khi cột quá rộng, không bóp bảng vào giữa).
- Ngoại lệ duy nhất: biểu mẫu đăng nhập hẹp hợp lý (`max-w-[26rem]`) ở giữa
  màn hình trắng, vì đăng nhập là tác vụ một cột ngắn.
- Đầu trang: panel trắng toàn ngang, vạch trên 4px xanh biển đậm, nhãn phân
  hệ chữ hoa nhỏ màu xanh biển đậm, tiêu đề xanh biển đậm, mô tả slate-600,
  hộp tóm tắt phạm vi nền xanh nhạt cùng họ. Không hero nền đậm, không hoa
  văn/ECG/vòng trang trí.
- Thẻ/biểu mẫu: trắng, bo góc vừa (`rounded-md`/`rounded-lg`), bóng nhẹ
  `shadow-sm`, không nâng thẻ khi rê chuột, không vạch gradient.
- Đăng nhập: thẻ trắng hẹp, một điểm nhấn xanh biển đậm (vạch trên thẻ,
  tiêu đề, nút chính đặc, biểu tượng kiểm chứng); dấu hiệu tin cậy đúng sự
  thật của hệ thống trình bày dạng danh sách phẳng dưới biểu mẫu. Khung chờ
  đăng nhập đúng hình thẻ này.
- Vùng bấm tối thiểu 44px, focus-visible rõ bằng xanh biển đậm, tôn trọng
  `prefers-reduced-motion`, không tràn ngang trên điện thoại.
- Toàn bộ nội dung tiếng Việt hiển thị phải có dấu đầy đủ.

## Phạm vi slice S6 và nguyên tắc giữ nguyên

Slice S6 áp dụng chuẩn trên cho: `src/app/he-thong/**`, `src/app/thong-bao/**`,
`src/app/login/**`, `src/app/chon-co-so/**`, `src/app/doi-mat-khau/**` và các
component `LoginForm`, `NoticeCenter`, `NoticeSendForm`, `NoticeRealtime`,
`premium-he-thong`, `BaseDot160Tools`, `CommonLibraryTabs`, `DataStates`.

Chỉ thay trình bày: giữ nguyên nghiệp vụ, API/BFF, route, handler, id, aria,
`data-testid` và nguyên văn dữ liệu hệ thống gốc. Khung chứa toàn cục
(Shell/globals) thuộc slice khác; các màn trong S6 tự chứa màu/bố cục bằng
class tại chỗ để không phụ thuộc class trang trí cũ (`his-hero`, thẻ kính,
skeleton gradient).

## Kiểm chứng

- Test riêng `tests/unit/mau3-s6-mau3-he-thong-thong-bao.test.ts` khóa:
  không gradient/nhiều màu trong phạm vi S6, đăng nhập trắng hẹp một điểm
  nhấn, đổi mật khẩu và biểu mẫu/bảng trải hết ngang, đầu trang trắng.
- Chạy test riêng và `tsc --noEmit` trước khi commit; không merge/push ở
  cấp slice (parent kiểm chứng, merge và chụp màn hình thật sau khi gộp).
