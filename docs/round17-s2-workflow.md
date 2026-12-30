# Vòng 17 — Slice S2: họ F5 (chức vụ / chẩn đoán / quốc tịch / dân tộc) — web-base-web

Phạm vi duy nhất: 4 danh mục F5 trong `nextjs/apps/web-base-web`
(chức vụ, chẩn đoán, quốc tịch, dân tộc) cùng BFF/component riêng của chúng.
Không đụng họ khác, `Shell.tsx`, `globals.css`, HO71. Không đăng nhập,
không dựng bản (build), không gộp (merge), không đẩy (push) — chỉ rà soát
sẵn sàng kiểm tra trực tiếp L5, sửa defect thật, kiểm thử targeted, commit.

## 1. Planning (lập kế hoạch)

- Đối chiếu gốc .NET: `Views/Duty`, `Views/SysDiagnosis`, `Views/SysNation`,
  `Views/SysNationality` (Index/Form) và repository lọc tương ứng — kế thừa
  kết quả vòng 15 S3 (placeholder, trường bắt buộc, checkbox `zt` tick sẵn).
- Rà soát 4 trang Next.js, BFF `api/danh-muc/{chuc-vu,bac-si-theo-chuc-vu,
  chan-doan,quoc-tich,dan-toc}`, `ChucVuClient`, `DutyDoctors`,
  `DiagnoseLookup` theo tiêu chí sẵn sàng L5: số liệu hiển thị không ghi
  cứng, placeholder đúng gốc, tham số truy vấn chặn fail-closed, trạng
  thái rỗng/lỗi tiếng Việt có dấu, không bịa dữ liệu khi vendor trả rỗng.

## 2. Review (rà soát trước khi sửa)

Defect thật tìm được:

1. Trang chức vụ ghi cứng “Danh sách 10 chức vụ” trên giao diện — cùng lớp
   lỗi vòng 15 đã bỏ ở quốc tịch/dân tộc (262/71 dòng): số thật đổi theo
   dữ liệu, kiểm tra L5 đối chiếu tổng thật sẽ lệch chữ hiển thị.
2. Mục quản trị chức vụ (cùng action `Duty_*` như trang vị trí) thiếu
   `keywordPlaceholder: 'Tên/Mã'` nên rơi về mặc định “Tìm theo mã / tên”,
   lệch Index gốc Duty (`placeholder="Tên/Mã"`) và lệch chính trang vị trí.
3. BFF bác sĩ theo chức vụ nhận `dutyCode` không giới hạn độ dài và phản
   hồi nguyên văn trong JSON — tham số khổng lồ không bị chặn fail-closed
   như BFF chẩn đoán (tối đa 200 ký tự, vòng 15).
4. Tra cứu chẩn đoán: ô từ khóa không chặn phía trình duyệt, nhập quá
   200 ký tự chỉ nhận lỗi 400 chung chung “Tham số truy vấn không hợp lệ”
   từ BFF, người dùng không biết giới hạn để sửa.
5. Tiêu đề bảng bác sĩ theo chức vụ hiện `“” ()` khi dòng gốc thiếu
   tên/mã chức vụ (schema cho phép null) — chữ rỗng khó hiểu khi L5.

Không sửa (đã đúng, giữ nguyên): placeholder chẩn đoán/quốc tịch/dân tộc
“Tên/Mã/Mã đầu chữ”, trường bắt buộc + `py` tự sinh, ghi chú trung thực
vendor `GetStaffByDutyCode` luôn trả rỗng, phân trang server-side chẩn
đoán 15 dòng/trang, tổng số dòng quốc tịch/dân tộc theo dữ liệu tải về.

## 3. Development (phát triển)

- `chuc-vu/page.tsx`: bỏ số 10 ghi cứng, giới thiệu ghi tổng số dòng hiển
  thị theo dữ liệu tải về; thêm `keywordPlaceholder: 'Tên/Mã'` cho mục
  quản trị chức vụ.
- `api/danh-muc/bac-si-theo-chuc-vu/route.ts`: `dutyCode` dài quá 200 ký
  tự trả 400 “Tham số truy vấn không hợp lệ” trước khi gọi vendor.
- `DiagnoseLookup.tsx`: chặn từ khóa quá 200 ký tự ngay khi bấm tìm, báo
  rõ giới hạn bằng tiếng Việt có dấu, không gọi BFF.
- `DutyDoctors.tsx`: tiêu đề dùng tên dự phòng “chưa rõ tên chức vụ” và
  chỉ hiện mã trong ngoặc khi có mã thật.

## 4. Testing (kiểm thử)

- Thêm `tests/unit/dot-r17-s2-f5.test.ts`: khóa 5 defect trên bằng đối
  chiếu gốc + nguồn Next.js, đồng thời khóa các điểm đã đúng không hồi quy
  (action quản trị 4 danh mục, placeholder gốc, ghi chú vendor trả rỗng).
- Chạy targeted: test mới + `dot-r15-s3-f5` + các test chẩn đoán/chức vụ
  liên quan. Không build, không đăng nhập theo phân công.

## 5. Review (rà soát sau sửa)

- Kiểm tra diff chỉ nằm trong phạm vi F5 + tài liệu vòng này; không chuỗi
  tiếng Việt hiển thị thiếu dấu mới; không đổi action/payload ghi thật.

## 6. Publishing (công bố)

- Commit trên nhánh `dot-r17-baseweb-s2-f5`, báo cáo cho controller kèm
  bằng chứng kiểm thử targeted; chờ live L5 kiểm tra thật 4 trang sau
  đăng nhập (tổng số dòng thật, tìm kiếm, trạng thái rỗng bác sĩ theo
  chức vụ) — slice này không tự tuyên bố PASS live.
