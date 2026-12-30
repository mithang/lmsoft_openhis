# Vòng 43 slice S4 web-base-web — biểu đồ số lượng người khám trang chủ

Phạm vi duy nhất: `src/components/VisitNumChart.tsx`,
`tests/unit/round43-s4-chart.test.ts`, tài liệu này. Nền V2.2
`a3111ee05`, nhánh `dot-r43-baseweb-s4-chart`, worktree riêng
`../lmsoft_openhis-wt-r43-s4` (sparse-checkout chỉ
`nextjs/apps/web-base-web` + `nextjs/packages` vì checkout đầy đủ
chạm quota đĩa ở ảnh chụp portal khác; không đụng HO71).

## 1. Planning

Rà biểu đồ trang chủ theo các tiêu chí: dữ liệu thật, trạng thái
rỗng, fail-closed khi payload sai shape, màu đơn sắc xanh biển,
nhãn trục tiếng Việt có dấu, a11y.

Hiện trạng trước sửa:

- Dữ liệu thật từ HOSP.API `Home_GetVisitNum` qua BFF;
  `src/lib/visit-num.ts` đã fail-closed ở tầng chuẩn hóa
  (dot-3366), lỗi/không số liệu hiện cảnh báo tiếng Việt có dấu,
  không vẽ số 0 giả (dot-3387).
- Màu đã đơn sắc xanh biển `#003087` + xám/trắng mẫu 3; nhãn
  tháng "Tháng N" có dấu; SVG `role="img"` + `aria-label` ghi
  tổng ngoại trú/nội trú, kèm bảng 12 tháng thay thế.
- Lỗi thật còn lại: (a) component tin tuyệt đối kiểu tĩnh
  `VisitNumData` — payload sai shape lọt tới nơi vẽ (tháng
  thiếu/lệch thứ tự, số âm/NaN/lẻ/chuỗi, tổng không khớp tháng)
  vẫn vẽ đường/bảng sai thay vì báo lỗi; (b) dữ liệu thật toàn 0
  (demo chưa có lượt khám năm hiện tại) vẽ phẳng số 0 không ghi
  chú, dễ bị hiểu là lỗi tải hoặc số liệu mẫu; (c) trục tung chỉ
  có con số, không ghi đơn vị.

Senior tự duyệt: sửa đúng ba điểm trên trong component, không
đổi lib/route/trang chủ/API/nghiệp vụ/data-testid hiện có.

## 2. Review kế hoạch

- Khóa cũ dot3387 khóa chuỗi `if (!data || !data.hasData)` và thứ
  tự `visit-num-error` trước `outpatientTotal`: giữ nguyên nhánh
  đó, nhánh sai shape đặt ngay sau, hàm kiểm tra đặt cuối tệp.
- Khóa cũ round39-s5 đếm đúng 2 chỗ `fontSize="12"`: nhãn đơn vị
  trục tung dùng 13px.
- Ghi chú rỗng chỉ hiện khi tổng thật bằng 0 và vẫn giữ biểu
  đồ/bảng số 0 thật hệ thống trả về — không thay bằng số bịa,
  không ẩn dữ liệu.

## 3. Development

- `isValidVisitNumData` (export, cuối tệp): chỉ chấp nhận đủ 12
  tháng đúng thứ tự 1..12, số người nguyên không âm, tổng khớp
  từng tháng; mọi lệch chuẩn trả `false` (kể cả ngoại lệ khi đọc
  thuộc tính).
- Sai shape: hiện `AppAlert` danger tiếng Việt có dấu "Dữ liệu
  số lượng người khám trả về không đúng định dạng…" kèm nút thử
  lại/xem trạng thái kết nối, `data-testid="visit-num-error"`.
- Tổng thật bằng 0: ghi chú `visit-num-empty-note` "chưa ghi
  nhận lượt khám… không phải số liệu mẫu" trên nền `#F0F4F5`,
  viền trái xanh biển, chiều cao tối thiểu 44px.
- Nhãn đơn vị trục tung "Số người" 13px màu xám `#5A6B76`.

## 4. Testing

- Test mới `round43-s4-chart.test.ts` (9 test): đỏ 7/9 trước sửa
  (màu + a11y đã đạt), xanh 9/9 sau sửa.
- Targeted kèm khóa cũ liên quan biểu đồ: dot3387, visit-num
  dot161, dot3366, round35-s2, dot-r28-s3, round13-s2,
  round39-s5, round40-s4, dot3412, dot3390, dot2110, dot3375 —
  tất cả PASS (chạy bằng vitest của cây chính qua symlink
  `node_modules`, gỡ symlink trước commit).
- Không build, không login, không POST thật trong slice này.

## 5. Review kết quả

- Quét hex trong component: chỉ còn `#00215C`, `#003087`,
  `#5A6B76`, `#768692`, `#D0D7DE`, `#F0F4F5`, `#FFFFFF` — đơn
  sắc xanh biển + xám/trắng, không màu lạ.
- Nhãn trục có dấu: "Tháng N" và "Số người"; a11y giữ nguyên
  `aria-label` tổng + bảng 12 tháng thay thế.
- Diff chỉ trong ba tệp được phân công.

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r43-baseweb-s4-chart`, không
merge, không push. Parent verify/merge/push.

Residual trung thực: chưa kiểm live/screenshot trong slice;
web-checker của vòng cần xác nhận trang chủ demo (chưa có lượt
khám năm hiện tại) hiện ghi chú rỗng kèm biểu đồ/bảng 0 thật, và
nhãn "Số người" không chồng nhãn trục trên desktop + mobile.
