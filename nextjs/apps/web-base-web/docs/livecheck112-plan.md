# Kế hoạch kiểm tra trực tiếp 112 mục — web-base-web (Base Web)

- **Lập:** 2026-12-30, vòng 8 slice 2/6, dot-3389, từ V2.2 `5dc9c9148`.
- **Nguồn đối chiếu:** `docs/review100-matrix.md` (bảng lịch sử 131 mục,
  mẫu số hiệu lực 112), route thật trong `src/app` (37 `page.tsx` và
  34 `route.ts` dưới `src/app/api` tại nền này) và controller gốc
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web/Controllers` (20 controller
  cụ thể + `ControllerBase` trừu tượng; action kế thừa từ base dùng
  chung vẫn nằm trong ma trận).
- **Phạm vi:** đúng 112 mục PASS-code của mẫu số hiệu lực. Mười chín
  mục đã loại (16 `Details` chết ở gốc, 2 hard-ban và
  `Login/GetUALoginAddres` fail-closed không lộ khóa phiên) không nằm
  trong kế hoạch này và không được kiểm tra lại để hồi sinh.
- **Trạng thái hiện tại trung thực:** PASS-code **112/112**, PARTIAL
  **0**, PASS trực tiếp (live) **0/112**, chưa live **112/112**.
- **Cập nhật vòng 14 (slice S6, branch `dot-r14-baseweb-s6-docs`,
  từ V2.2 `5eeac579f`):** kết quả thật vòng 13 là PASS-code
  **112/112** giữ nguyên, đợt L1 đạt trọn 10/10 gồm chứng minh
  phiên trượt (sliding) quá 30 phút, đợt L2 đạt 11/16 với 5 mục
  ủy quyền PARTIAL tầng kiểm tra trực tiếp (defect trạng thái
  tích chọn checkstate, `AuthCancelAll` và số đếm counts), tổng
  **PASS live đề nghị 21/112** chờ parent kiểm chứng. Slice này
  không tự nâng PASS live nên PASS live chính thức vẫn **0/112**,
  bảng 112 mục bên dưới giữ nguyên trạng thái PASS-code — chưa
  live cho tới khi parent kiểm chứng, và cổng xóa Web MVC vẫn
  đóng. Hai defect dữ liệu riêng chưa sửa (mô tả cơ sở còn
  CJK = 6; tên hàng giả ZZFAKE mất dấu do mã hóa cơ sở dữ liệu)
  ghi ở cuối tài liệu, không thuộc 112 mục. Chi tiết ở mục cập
  nhật vòng 14 cuối tài liệu này và `docs/round14-s6-workflow.md`.
- **Cập nhật vòng 12 (dot-3420, từ nền `26670d244`):** trạng thái
  thật vòng 11 là bản dựng bị chặn ở bước kiểm tra mã (lint) và
  **0 lần đăng nhập**, nên đợt L1 (10 mục LC-001 đến LC-010) và đợt
  L2 (16 mục LC-024 đến LC-039 họ F3) vòng 11 đều chưa chạy, trần
  PASS live **26/112** (10 + 16) của vòng 11 chưa đạt và PASS live
  vẫn **0/112**. Kế hoạch vòng 12 ở cuối tài liệu này chạy lại L1
  kèm chứng minh phiên trượt quá 30 phút, L1 đạt trọn mới chạy L2
  họ F3; không nâng mục nào lên PASS live khi chưa có bằng chứng
  trực tiếp vòng 12 và parent kiểm chứng, không mở cổng xóa Web MVC.

## Phân loại theo họ chức năng và thứ tự kiểm tra

Thứ tự ưu tiên nền tảng trước, nghiệp vụ sau: phiên đăng nhập hỏng thì
mọi họ sau đều vô nghĩa; cơ sở/ứng dụng quyết định ủy quyền nên kiểm
trước các danh mục; cấu hình toàn cục và phục hồi để cuối vì ghi sai
ảnh hưởng rộng hoặc chạm số tiền/mã thu phí.

| Họ | Chức năng | Số mục | Đợt live | Lý do thứ tự |
| --- | --- | ---: | --- | --- |
| F1 | Đăng nhập, phiên, trang chủ và từ điển khách | 10 | L1 | Nền phiên/SSO và `identitySig`; hỏng ở đây thì dừng, không kiểm tiếp |
| F3 | Cơ sở và ứng dụng | 16 | L2 | Ủy quyền cơ sở/ứng dụng là điều kiện của mọi danh mục sau |
| F2 | Từ điển dữ liệu và loại dữ liệu | 13 | L3 | Dữ liệu chọn dùng chung cho các biểu mẫu danh mục |
| F4 | Thuốc: đơn vị, dạng bào chế, cách dùng và phân loại | 25 | L4 | Họ lớn nhất, có liên hệ cách dùng và xóa biểu mẫu |
| F5 | Vị trí, chẩn đoán, quốc tịch và dân tộc | 20 | L5 | Bốn danh mục cùng mẫu CRUD, kiểm một lượt trọn họ |
| F6 | Phương thức nhập xuất, chứng hậu đông y và cấu hình toàn cục | 15 | L6 | Cấu hình toàn cục ghi sai ảnh hưởng toàn hệ thống, kiểm muộn và khôi phục ngay |
| F7 | Phục hồi chức năng: phân loại phí và khoản thu | 13 | L7 | Chạm mã và số tiền thu phí, đối chiếu kỹ sau khi các danh mục nền đã đạt |
| **Tổng** |  | **112** | L1–L7 | 10 + 16 + 13 + 25 + 20 + 15 + 13 = 112 |

Sau L1–L7 là **L8 hồi quy toàn bộ**: quét lại đủ 112 mục trong một
lượt (desktop + mobile, phiên để yên quá 30 phút vẫn trượt đúng,
tải lại trang giữa chừng, mất mạng rồi thử lại không phát lại nonce),
rồi mới tính các vòng review100 tiếp theo với trọng tâm luân phiên
(ghi đảo ngược, trợ năng, mobile, phiên dài, lỗi mạng, rotation
secret khi tới lịch). Mỗi vòng review100 phải quét đủ 112 mục, không
đếm hình thức; vòng nào có defect thì sửa, kiểm lại họ chứa defect và
ghi delta thật vào ma trận trước khi tính vòng kế tiếp. Chỉ khi đủ
100 vòng thật, ma trận hiệu lực vẫn 112/112 ở trạng thái PASS live và
parent verify xong mới xóa Web MVC của Base Web.

## Điều kiện tiên quyết trước đợt L1

- Bản dựng phải qua cổng RAM của cổng này (heap1536, RAM khả dụng tối
  thiểu 1400MB, một bản dựng tại một thời điểm); chưa qua cổng thì ghi
  BLOCKED-RAM, không lấy ảnh/bằng chứng cũ thay thế.
- Dịch vụ nền thật đang chạy và kiểm chứng trực tiếp trước khi đăng
  nhập: cơ sở dữ liệu, Redis, BaseAPI, SSO qua `http://127.0.0.1:5208`
  (không dùng `localhost` cho SSO), HOSP.API và cổng Next.js 3538.
- Trạng thái `identitySig` phải đọc lại từ
  `docs/identity-sig-registry.md` tại thời điểm chạy (tại dot-3386 là
  đang làm, chưa live): probe âm không chạm cơ sở dữ liệu (envelope
  không ký, chữ ký giả, chữ ký của action khác, phát lại cùng
  envelope, `GetToken` không ký) đều phải nhận
  `IDENTITY_SIG_INVALID`; luồng thật nhận mã này thì dừng và ghi
  defect, tuyệt đối không tắt kiểm chứng để cho qua.
- Đăng nhập demo tối đa một lần mỗi cổng, kiểm tra script gửi đúng
  hash đã tính trước khi đăng nhập; sai một lần là dừng và điều tra,
  không thử lại.
- Kiểm tra không ghi theo mặc định: probe biểu mẫu phải làm một
  trường không hợp lệ trước khi bấm lưu, kể cả hộp kiểm đã tích sẵn
  phải bỏ tích, không đệm khoảng trắng vào mã thật. Ghi duy nhất trên
  hàng giả đánh dấu rõ và đảo ngược được, đếm bản ghi trước và sau,
  dọn sạch về 0 hàng giả sau mỗi đợt và công khai ngay mọi lần ghi
  ngoài ý muốn kèm cách dọn.

## Tiêu chí nâng trạng thái (promote) từng mục

Một mục chỉ được nâng từ PASS-code/chưa live lên **PASS live** khi đủ
cả năm điều kiện: (1) luồng thật chạy trên dữ liệu thật qua giao diện
thật (không gọi tắt API thay cho thao tác giao diện ở mục trang/biểu
mẫu); (2) tiêu chí riêng của mục trong bảng dưới đạt; (3) bằng chứng
ghi đủ thời gian, route, mã HTTP và `sub_code` khi có, ảnh desktop +
mobile sau đăng nhập (mục không có trang riêng thì ảnh của trang chứa
nó), số lần ghi và số bản ghi trước/sau nếu có ghi; (4) giao diện
ocean xanh biển + trắng, tiếng Việt đủ dấu, phiên không hết hạn sớm;
(5) parent verify bằng chứng rồi mới ghi PASS live vào ma trận.
Thiếu bất kỳ điều kiện nào thì mục giữ nguyên chưa live; phát hiện
defect thì mục hạ xuống PARTIAL (route/action còn nhưng sai) hoặc
MISSING (route/action không còn/không gọi được), sửa xong kiểm lại
toàn bộ họ chứa defect mới được nâng lại. Không nâng theo họ hàng
loạt: từng mục có bằng chứng riêng, mục dùng chung trang vẫn ghi
bằng chứng riêng cho action của nó.

## Bảng 112 mục

Cột trạng thái ghi trạng thái tại dot-3389. Cột đợt là thứ tự kiểm tra
ở các vòng tới theo bảng họ ở trên.

| Mã | Mục ma trận | Controller/Action gốc | Route Next.js / BFF | Họ | Đợt | Trạng thái hiện tại | Tiêu chí promote riêng |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| LC-001 | 1 | `Login/Index` | `/login` | F1 | L1 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-002 | 2 | `Login/CheckLogin` | BFF `POST /api/auth/login` | F1 | L1 | PASS-code — chưa live | Đăng nhập tối đa một lần với hash đã kiểm tra, phiên và cookie đúng, không lộ khóa phiên, đăng xuất/chuyển hướng đúng, sai một lần là dừng |
| LC-003 | 4 | `Login/OutLogin` | BFF `POST /api/auth/logout` + nút Đăng xuất | F1 | L1 | PASS-code — chưa live | Đăng nhập tối đa một lần với hash đã kiểm tra, phiên và cookie đúng, không lộ khóa phiên, đăng xuất/chuyển hướng đúng, sai một lần là dừng |
| LC-004 | 5 | `Login/UALogin` | middleware rewrite → BFF `GET /api/auth/sso-adopt` | F1 | L1 | PASS-code — chưa live | Đăng nhập tối đa một lần với hash đã kiểm tra, phiên và cookie đúng, không lộ khóa phiên, đăng xuất/chuyển hướng đúng, sai một lần là dừng |
| LC-005 | 7 | `Login/ReturnSSOHome` | BFF `GET /api/auth/return-sso-home` + nút Về trang chủ SSO | F1 | L1 | PASS-code — chưa live | Đăng nhập tối đa một lần với hash đã kiểm tra, phiên và cookie đúng, không lộ khóa phiên, đăng xuất/chuyển hướng đúng, sai một lần là dừng |
| LC-006 | 8 | `Home/Index` | `/` (Shell + tổng quan) | F1 | L1 | PASS-code — chưa live | Trang chủ/giới thiệu hiển thị đúng sau đăng nhập, chưa đăng nhập bị chuyển về đăng nhập, nội dung và biểu đồ khớp dữ liệu thật, ảnh desktop + mobile |
| LC-007 | 9 | `Home/Default` | `/` (nội dung tổng quan + biểu đồ) | F1 | L1 | PASS-code — chưa live | Trang chủ/giới thiệu hiển thị đúng sau đăng nhập, chưa đăng nhập bị chuyển về đăng nhập, nội dung và biểu đồ khớp dữ liệu thật, ảnh desktop + mobile |
| LC-008 | 10 | `Home/About` | `/gioi-thieu` | F1 | L1 | PASS-code — chưa live | Trang chủ/giới thiệu hiển thị đúng sau đăng nhập, chưa đăng nhập bị chuyển về đăng nhập, nội dung và biểu đồ khớp dữ liệu thật, ảnh desktop + mobile |
| LC-009 | 11 | `Home/GetVisitNum` | BFF `GET /api/visit-num` → HOSP.API `Home_GetVisitNum` | F1 | L1 | PASS-code — chưa live | Trang chủ/giới thiệu hiển thị đúng sau đăng nhập, chưa đăng nhập bị chuyển về đăng nhập, nội dung và biểu đồ khớp dữ liệu thật, ảnh desktop + mobile |
| LC-010 | 13 | `ClientsData/GetClientsDataJson` | `/tu-dien` (`ClientsDataPanel`) + BFF `GET /api/base?action=ClientsData_GetClientsDataJson` | F1 | L1 | PASS-code — chưa live | Dữ liệu từ điển khách thật hiển thị đúng, parser chặn dữ liệu sai định dạng, không lỗi khi danh mục rỗng |
| LC-011 | 14 | `ItemsData/Index` | `/tu-dien` | F2 | L3 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-012 | 15 | `ItemsData/Form` | `/tu-dien` (biểu mẫu thêm/sửa) | F2 | L3 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-013 | 17 | `ItemsData/GetSelectJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetSelectJson`) | F2 | L3 | PASS-code — chưa live | Danh sách chọn/cây khớp dữ liệu thật, chọn được đúng mã, không lộ mã nội bộ thừa, trạng thái rỗng trung thực |
| LC-014 | 18 | `ItemsData/GetGridJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetGridJson`) | F2 | L3 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-015 | 19 | `ItemsData/GetFormJson` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_GetFormJson`) | F2 | L3 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-016 | 20 | `ItemsData/SubmitForm` | `/tu-dien` + BFF `POST/GET /api/base` (`ItemsData_SubmitForm`) | F2 | L3 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-017 | 21 | `ItemsType/Index` | `/du-lieu-co-ban/sys-items` | F2 | L3 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-018 | 22 | `ItemsType/Form` | `/du-lieu-co-ban/sys-items` (biểu mẫu thêm/sửa) | F2 | L3 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-019 | 24 | `ItemsType/GetTreeSelectJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeSelectJson`) | F2 | L3 | PASS-code — chưa live | Danh sách chọn/cây khớp dữ liệu thật, chọn được đúng mã, không lộ mã nội bộ thừa, trạng thái rỗng trung thực |
| LC-020 | 25 | `ItemsType/GetTreeJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeJson`) | F2 | L3 | PASS-code — chưa live | Danh sách chọn/cây khớp dữ liệu thật, chọn được đúng mã, không lộ mã nội bộ thừa, trạng thái rỗng trung thực |
| LC-021 | 26 | `ItemsType/GetTreeGridJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetTreeGridJson`) | F2 | L3 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-022 | 27 | `ItemsType/GetFormJson` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_GetFormJson`) | F2 | L3 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-023 | 28 | `ItemsType/SubmitForm` | `/du-lieu-co-ban/sys-items` + BFF `POST/GET /api/base` (`ItemsType_SubmitForm`) | F2 | L3 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-024 | 29 | `Organize/Index` | `/co-so` | F3 | L2 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-025 | 30 | `Organize/Form` | `/co-so` (biểu mẫu thêm/sửa) | F3 | L2 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-026 | 31 | `Organize/Details` | `/co-so/chi-tiet` | F3 | L2 | PASS-code — chưa live | Chi tiết cơ sở thật khớp dữ liệu gốc, trạng thái rỗng/không tìm thấy trung thực, ảnh desktop + mobile |
| LC-027 | 32 | `Organize/GetGridJson` | `/co-so` + BFF `POST/GET /api/base` (`Organize_GetGridJson`) | F3 | L2 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-028 | 33 | `Organize/GetFormJson` | `/co-so` + BFF `POST/GET /api/base` (`Organize_GetFormJson`) | F3 | L2 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-029 | 34 | `Organize/SubmitForm` | `/co-so` + BFF `POST/GET /api/base` (`Organize_SubmitForm`) | F3 | L2 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-030 | 35 | `Organize/GetAuthOrganizeList` | `/ung-dung/co-so` + BFF `POST/GET /api/base` (`Organize_GetAuthOrganizeList`) | F3 | L2 | PASS-code — chưa live | Danh sách cơ sở được ủy quyền khớp dữ liệu thật của ứng dụng đã chọn, trạng thái chưa chọn/rỗng trung thực |
| LC-031 | 36 | `Application/Index` | `/ung-dung` | F3 | L2 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-032 | 37 | `Application/Form` | `/ung-dung` (biểu mẫu thêm/sửa) | F3 | L2 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-033 | 39 | `Application/GetGridJson` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_GetGridJson`) | F3 | L2 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-034 | 40 | `Application/GetFormJson` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_GetFormJson`) | F3 | L2 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-035 | 41 | `Application/SubmitForm` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_SubmitForm`) | F3 | L2 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-036 | 42 | `Application/Organizes` | `/ung-dung/co-so` | F3 | L2 | PASS-code — chưa live | Bảng chọn/tab mở đúng ngữ cảnh, trạng thái tích chọn khớp dữ liệu thật, thao tác ghi chỉ trên hàng giả và khôi phục nguyên trạng |
| LC-037 | 43 | `Application/UpdateAuthOrganizeList` | `/ung-dung/co-so` + BFF `POST/GET /api/base` (`Application_UpdateAuthOrganizeList`) | F3 | L2 | PASS-code — chưa live | Chỉ thao tác trên ứng dụng giả đánh dấu rõ, chụp trạng thái ủy quyền trước/sau, khôi phục nguyên trạng, danh sách rỗng bị chặn đúng gốc |
| LC-038 | 44 | `Application/AuthAllOrganize` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_AuthAllOrganize`) | F3 | L2 | PASS-code — chưa live | Chỉ thao tác trên ứng dụng giả đánh dấu rõ, chụp trạng thái ủy quyền trước/sau, khôi phục nguyên trạng, danh sách rỗng bị chặn đúng gốc |
| LC-039 | 45 | `Application/AuthCancelAllOrganize` | `/ung-dung` + BFF `POST/GET /api/base` (`Application_AuthCancelAllOrganize`) | F3 | L2 | PASS-code — chưa live | Chỉ thao tác trên ứng dụng giả đánh dấu rõ, chụp trạng thái ủy quyền trước/sau, khôi phục nguyên trạng, danh sách rỗng bị chặn đúng gốc |
| LC-040 | 46 | `SysMedicineUnit/Index` | `/du-lieu-co-ban/don-vi-thuoc` | F4 | L4 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-041 | 47 | `SysMedicineUnit/Form` | `/du-lieu-co-ban/don-vi-thuoc` (biểu mẫu thêm/sửa) | F4 | L4 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-042 | 49 | `SysMedicineUnit/GetGridJson` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_GetGridJson`) | F4 | L4 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-043 | 50 | `SysMedicineUnit/GetFormJson` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_GetFormJson`) | F4 | L4 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-044 | 51 | `SysMedicineUnit/submitForm` | `/du-lieu-co-ban/don-vi-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUnit_SubmitForm`) | F4 | L4 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-045 | 52 | `SysMedicineFormulation/Index` | `/du-lieu-co-ban/dang-bao-che` | F4 | L4 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-046 | 53 | `SysMedicineFormulation/Form` | `/du-lieu-co-ban/dang-bao-che` (biểu mẫu thêm/sửa) | F4 | L4 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-047 | 55 | `SysMedicineFormulation/GetGridJson` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetGridJson`) | F4 | L4 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-048 | 56 | `SysMedicineFormulation/GetFormJson` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetFormJson`) | F4 | L4 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-049 | 57 | `SysMedicineFormulation/submitForm` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_SubmitForm`) | F4 | L4 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-050 | 58 | `SysMedicineFormulation/CorrelationUsage` | `/du-lieu-co-ban/dang-bao-che` | F4 | L4 | PASS-code — chưa live | Bảng chọn/tab mở đúng ngữ cảnh, trạng thái tích chọn khớp dữ liệu thật, thao tác ghi chỉ trên hàng giả và khôi phục nguyên trạng |
| LC-051 | 59 | `SysMedicineFormulation/GetDosageTree` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_GetDosageTree`) | F4 | L4 | PASS-code — chưa live | Danh sách chọn/cây khớp dữ liệu thật, chọn được đúng mã, không lộ mã nội bộ thừa, trạng thái rỗng trung thực |
| LC-052 | 60 | `SysMedicineFormulation/submitUsage` | `/du-lieu-co-ban/dang-bao-che` + BFF `POST/GET /api/base` (`SysMedicineFormulation_SubmitUsage`) | F4 | L4 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-053 | 61 | `SysMedicineUsage/Index` | `/du-lieu-co-ban/cach-dung-thuoc` | F4 | L4 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-054 | 62 | `SysMedicineUsage/Form` | `/du-lieu-co-ban/cach-dung-thuoc` (biểu mẫu thêm/sửa) | F4 | L4 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-055 | 64 | `SysMedicineUsage/SubmitForm` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_SubmitForm`) | F4 | L4 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-056 | 65 | `SysMedicineUsage/GetGridJson` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_GetGridJson`) | F4 | L4 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-057 | 66 | `SysMedicineUsage/GetFormJson` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_GetFormJson`) | F4 | L4 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-058 | 67 | `SysMedicineUsage/DeleteForm` | `/du-lieu-co-ban/cach-dung-thuoc` + BFF `POST/GET /api/base` (`SysMedicineUsage_DeleteForm`) | F4 | L4 | PASS-code — chưa live | Chỉ xóa hàng giả tạo riêng cho kiểm tra, có hộp thoại xác nhận, đếm bản ghi trước/sau và xác nhận đã sạch |
| LC-059 | 68 | `SysMedicineClassification/Index` | `/du-lieu-co-ban/phan-loai-thuoc` | F4 | L4 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-060 | 69 | `SysMedicineClassification/Form` | `/du-lieu-co-ban/phan-loai-thuoc` (biểu mẫu thêm/sửa) | F4 | L4 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-061 | 71 | `SysMedicineClassification/GetListSelectJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetListSelectJson`) | F4 | L4 | PASS-code — chưa live | Danh sách chọn/cây khớp dữ liệu thật, chọn được đúng mã, không lộ mã nội bộ thừa, trạng thái rỗng trung thực |
| LC-062 | 72 | `SysMedicineClassification/GetGridJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetGridJson`) | F4 | L4 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-063 | 73 | `SysMedicineClassification/GetFormJson` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_GetFormJson`) | F4 | L4 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-064 | 74 | `SysMedicineClassification/submitForm` | `/du-lieu-co-ban/phan-loai-thuoc` + BFF `POST/GET /api/base` (`SysMedicineClassification_SubmitForm`) | F4 | L4 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-065 | 75 | `Duty/Index` | `/du-lieu-co-ban/vi-tri` | F5 | L5 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-066 | 76 | `Duty/Form` | `/du-lieu-co-ban/vi-tri` (biểu mẫu thêm/sửa) | F5 | L5 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-067 | 78 | `Duty/GetGridJson` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_GetGridJson`) | F5 | L5 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-068 | 79 | `Duty/GetFormJson` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_GetFormJson`) | F5 | L5 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-069 | 80 | `Duty/SubmitForm` | `/du-lieu-co-ban/vi-tri` + BFF `POST/GET /api/base` (`Duty_SubmitForm`) | F5 | L5 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-070 | 81 | `SysDiagnosis/Index` | `/du-lieu-co-ban/chan-doan` | F5 | L5 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-071 | 82 | `SysDiagnosis/Form` | `/du-lieu-co-ban/chan-doan` (biểu mẫu thêm/sửa) | F5 | L5 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-072 | 84 | `SysDiagnosis/GetGridJson` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_GetGridJson`) | F5 | L5 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-073 | 85 | `SysDiagnosis/GetFormJson` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_GetFormJson`) | F5 | L5 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-074 | 86 | `SysDiagnosis/SubmitForm` | `/du-lieu-co-ban/chan-doan` + BFF `POST/GET /api/base` (`SysDiagnosis_SubmitForm`) | F5 | L5 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-075 | 87 | `SysNationality/Index` | `/du-lieu-co-ban/quoc-tich` | F5 | L5 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-076 | 88 | `SysNationality/Form` | `/du-lieu-co-ban/quoc-tich` (biểu mẫu thêm/sửa) | F5 | L5 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-077 | 90 | `SysNationality/GetGridJson` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_GetGridJson`) | F5 | L5 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-078 | 91 | `SysNationality/GetFormJson` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_GetFormJson`) | F5 | L5 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-079 | 92 | `SysNationality/SubmitForm` | `/du-lieu-co-ban/quoc-tich` + BFF `POST/GET /api/base` (`SysNationality_SubmitForm`) | F5 | L5 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-080 | 93 | `SysNation/Index` | `/du-lieu-co-ban/dan-toc` | F5 | L5 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-081 | 94 | `SysNation/Form` | `/du-lieu-co-ban/dan-toc` (biểu mẫu thêm/sửa) | F5 | L5 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-082 | 96 | `SysNation/GetGridJson` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_GetGridJson`) | F5 | L5 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-083 | 97 | `SysNation/GetFormJson` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_GetFormJson`) | F5 | L5 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-084 | 98 | `SysNation/SubmitForm` | `/du-lieu-co-ban/dan-toc` + BFF `POST/GET /api/base` (`SysNation_SubmitForm`) | F5 | L5 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-085 | 99 | `SysMedicineStorageIOMode/Index` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | F6 | L6 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-086 | 100 | `SysMedicineStorageIOMode/Form` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` (biểu mẫu thêm/sửa) | F6 | L6 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-087 | 102 | `SysMedicineStorageIOMode/GetGridJson` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_GetGridJson`) | F6 | L6 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-088 | 103 | `SysMedicineStorageIOMode/GetFormJson` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_GetFormJson`) | F6 | L6 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-089 | 104 | `SysMedicineStorageIOMode/submitForm` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` + BFF `POST/GET /api/base` (`SysMedicineStorageIOMode_SubmitForm`) | F6 | L6 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-090 | 105 | `SysTCMSyndrome/Index` | `/du-lieu-co-ban/chung-hau-dong-y` | F6 | L6 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-091 | 106 | `SysTCMSyndrome/Form` | `/du-lieu-co-ban/chung-hau-dong-y` (biểu mẫu thêm/sửa) | F6 | L6 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-092 | 108 | `SysTCMSyndrome/GetGridJson` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_GetGridJson`) | F6 | L6 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-093 | 109 | `SysTCMSyndrome/GetFormJson` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_GetFormJson`) | F6 | L6 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-094 | 110 | `SysTCMSyndrome/SubmitForm` | `/du-lieu-co-ban/chung-hau-dong-y` + BFF `POST/GET /api/base` (`SysTCMSyndrome_SubmitForm`) | F6 | L6 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-095 | 111 | `SysGlobalConfig/Index` | `/cau-hinh-toan-cuc` | F6 | L6 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-096 | 112 | `SysGlobalConfig/Form` | `/cau-hinh-toan-cuc` (biểu mẫu thêm/sửa) | F6 | L6 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-097 | 114 | `SysGlobalConfig/GetGridJson` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_GetGridJson`) | F6 | L6 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-098 | 115 | `SysGlobalConfig/GetFormJson` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_GetFormJson`) | F6 | L6 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-099 | 116 | `SysGlobalConfig/SubmitForm` | `/cau-hinh-toan-cuc` + BFF `POST/GET /api/base` (`SysGlobalConfig_SubmitForm`) | F6 | L6 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-100 | 117 | `RehabChargeClassification/Index` | `/phuc-hoi/phan-loai-phi` | F7 | L7 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-101 | 118 | `RehabChargeClassification/Form` | `/phuc-hoi/phan-loai-phi` (biểu mẫu thêm/sửa) | F7 | L7 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-102 | 120 | `RehabChargeClassification/SubmitForm` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_SubmitForm`) | F7 | L7 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-103 | 121 | `RehabChargeClassification/GetRehabChargeClassificationList` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_GetRehabChargeClassificationList`) | F7 | L7 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-104 | 122 | `RehabChargeClassification/GetFormJson` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_GetFormJson`) | F7 | L7 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-105 | 123 | `RehabChargeClassification/DeleteForm` | `/phuc-hoi/phan-loai-phi` + BFF `POST/GET /api/base` (`RehabChargeClassification_DeleteForm`) | F7 | L7 | PASS-code — chưa live | Chỉ xóa hàng giả tạo riêng cho kiểm tra, có hộp thoại xác nhận, đếm bản ghi trước/sau và xác nhận đã sạch |
| LC-106 | 124 | `RehabChargeItem/Index` | `/phuc-hoi/khoan-thu` | F7 | L7 | PASS-code — chưa live | Trang mở sau đăng nhập, dữ liệu thật hiển thị đủ dấu, tìm kiếm/phân trang đúng, ảnh desktop + mobile, không lỗi giao diện |
| LC-107 | 125 | `RehabChargeItem/Form` | `/phuc-hoi/khoan-thu` (biểu mẫu thêm/sửa) | F7 | L7 | PASS-code — chưa live | Mở biểu mẫu thêm/sửa đúng dữ liệu; probe không hợp lệ trước khi lưu cho lỗi theo trường và 0 lần ghi; chỉ lưu trên hàng giả đánh dấu rõ rồi khôi phục |
| LC-108 | 127 | `RehabChargeItem/GetsfflBindSelect` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetsfflBindSelect`) | F7 | L7 | PASS-code — chưa live | Danh sách chọn/cây khớp dữ liệu thật, chọn được đúng mã, không lộ mã nội bộ thừa, trạng thái rỗng trung thực |
| LC-109 | 128 | `RehabChargeItem/SubmitForm` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_SubmitForm`) | F7 | L7 | PASS-code — chưa live | Chỉ ghi trên hàng giả đánh dấu rõ, đếm bản ghi trước/sau, sửa rồi khôi phục/xóa sạch, probe không hợp lệ cho 0 lần ghi |
| LC-110 | 129 | `RehabChargeItem/GetRehabChargeItemList` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetRehabChargeItemList`) | F7 | L7 | PASS-code — chưa live | HTTP thành công, lưới/cây khớp số bản ghi thật, phân trang và tìm kiếm đúng, dữ liệu rỗng hiển thị trung thực |
| LC-111 | 130 | `RehabChargeItem/GetFormJson` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_GetFormJson`) | F7 | L7 | PASS-code — chưa live | Nạp đúng một bản ghi thật vào biểu mẫu, mọi trường khớp gốc, mã không tồn tại báo lỗi rõ và không ghi |
| LC-112 | 131 | `RehabChargeItem/DeleteForm` | `/phuc-hoi/khoan-thu` + BFF `POST/GET /api/base` (`RehabChargeItem_DeleteForm`) | F7 | L7 | PASS-code — chưa live | Chỉ xóa hàng giả tạo riêng cho kiểm tra, có hộp thoại xác nhận, đếm bản ghi trước/sau và xác nhận đã sạch |

## Ghi bằng chứng và xử lý defect mỗi đợt

- Mỗi đợt L1–L7 kết thúc bằng một bản ghi delta thật: số mục đã kiểm,
  số mục được đề nghị nâng PASS live kèm mã `LC-xxx`, số mục hạ
  PARTIAL/MISSING kèm defect, số lần ghi (bằng 0 ngoài hàng giả), kết
  quả phiên/để yên và đường dẫn ảnh desktop + mobile.
- Defect chặn nền (đăng nhập, phiên, `identitySig`, ủy quyền cơ sở)
  làm dừng các đợt sau cho tới khi sửa và kiểm lại họ chứa defect;
  defect cục bộ một danh mục chỉ chặn họ đó, các họ độc lập vẫn kiểm
  tiếp nhưng không đợt nào được tuyên bố đạt toàn bộ khi còn defect mở.
- Không tuyên bố hoàn thành theo số đợt hay số vòng đã chạy: chỉ
  tuyên bố theo số mục PASS live trên mẫu số hiệu lực 112 kèm bằng
  chứng, và cổng xóa Web MVC chỉ mở sau L8, đủ 100 vòng review thật
  và parent verify.


## Cập nhật vòng 12: trạng thái thật vòng 11 và kế hoạch chạy lại L1, L2 (dot-3420)

Trạng thái thật vòng 11, ghi nguyên không suy diễn thành đạt:

| Chỉ số | Giá trị |
| --- | --- |
| Bản dựng vòng 11 | Bị chặn ở bước kiểm tra mã (lint), không có bản dựng xanh để kiểm tra trực tiếp |
| Đăng nhập vòng 11 | **0 lần đăng nhập** |
| Đợt L1 vòng 11 (10 mục LC-001 đến LC-010) | Chưa chạy vì chưa đăng nhập được |
| Đợt L2 vòng 11 (16 mục LC-024 đến LC-039, họ F3) | Chưa chạy vì L1 chưa đạt |
| Trần PASS live vòng 11 | **26/112** (10 mục L1 + 16 mục L2), chưa đạt |
| PASS live hiện tại | **0/112**, chưa live **112/112** |
| PASS-code trên mẫu số hiệu lực 112 | **112/112**, PARTIAL 0 ở tầng mã nguồn |
| Lịch sử 131 mục | PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18 |
| Cổng xóa Web MVC | Vẫn đóng |

Kế hoạch vòng 12:

1. **Điều kiện mở đợt:** bản dựng phải qua bước kiểm tra mã
   (lint) và qua cổng bộ nhớ đã chốt (heap1536, bộ nhớ khả dụng
   tối thiểu 1400MB, một bản dựng tại một thời điểm); chưa qua
   thì ghi rõ bị chặn và không lấy ảnh hay bằng chứng cũ thay
   thế. Dịch vụ nền thật phải kiểm chứng trực tiếp trước khi
   đăng nhập, SSO qua `http://127.0.0.1:5208`.
2. **Đợt L1 vòng 12:** kiểm đủ 10 mục LC-001 đến LC-010 trong
   cùng một lượt đăng nhập duy nhất, đăng nhập đúng một lần với
   giá trị băm đã kiểm tra, sai một lần là dừng và điều tra.
   Trọng tâm gồm LC-010 (dữ liệu từ điển khách thật ở `/tu-dien`,
   bộ phân tích chặn dữ liệu sai định dạng, danh mục rỗng không
   lỗi) và chứng minh phiên trượt quá 30 phút: có hoạt động
   trước mốc 30 phút thì qua mốc vẫn dùng được, không đăng xuất
   sớm, ghi rõ mốc đăng nhập, mốc hoạt động và mốc kiểm tra sau
   30 phút; để yên quá 30 phút thì hết hạn thật và không hồi
   sinh. Chín mục còn lại phải đạt trong cùng lượt, không lộ
   khóa phiên, số lần ghi bằng 0 ngoài hàng giả đánh dấu rõ,
   ảnh máy tính và điện thoại sau đăng nhập.
3. **Đợt L2 vòng 12:** chỉ chạy khi L1 đạt trọn 10/10. Kiểm đủ
   16 mục LC-024 đến LC-039 họ F3 cơ sở và ứng dụng theo tiêu
   chí riêng từng mục trong bảng 112 mục ở trên: trang cơ sở,
   chi tiết cơ sở, trang ứng dụng và trang ủy quyền trên máy
   tính và điện thoại, lưới và biểu mẫu khớp dữ liệu thật,
   trạng thái tích chọn ủy quyền khớp dữ liệu thật, thao tác
   ghi chỉ trên hàng giả đánh dấu rõ với số bản ghi và trạng
   thái ủy quyền trước và sau rồi khôi phục nguyên trạng và dọn
   sạch hàng giả, thăm dò biểu mẫu không hợp lệ trước khi lưu
   cho 0 lần ghi, phiên không hết hạn sớm trong suốt đợt.
4. **Nâng PASS:** không nâng PASS khi chưa có bằng chứng trực
   tiếp vòng 12. Chỉ nâng từng mục khi bằng chứng vòng 12 của
   chính mục đó đủ năm điều kiện ở mục tiêu chí nâng trạng thái
   và parent kiểm chứng xong; không nâng hàng loạt theo họ,
   không nâng theo kết quả vòng trước, kiểm thử targeted hay
   bản dựng xanh. Nếu cả L1 và L2 vòng 12 đều đạt trọn và parent
   kiểm chứng xong, PASS live tối đa sau vòng 12 là **26/112**
   (10 + 16), còn lại 86 mục chưa live; hiện tại PASS live vẫn
   **0/112** và cổng xóa Web MVC vẫn đóng.

## Cập nhật vòng 14: kết quả vòng 13 và việc kiểm lại L2 (slice S6)

Kết quả thật vòng 13, ghi nguyên không suy diễn thành đạt trọn:

| Chỉ số | Giá trị |
| --- | --- |
| PASS-code trên mẫu số hiệu lực 112 | **112/112**, PARTIAL 0 ở tầng mã nguồn |
| Đợt L1 vòng 13 (10 mục LC-001 đến LC-010, họ F1) | Đạt trọn **10/10**, gồm chứng minh phiên trượt (sliding) quá 30 phút khi có hoạt động, không đăng xuất sớm |
| Đợt L2 vòng 13 (16 mục LC-024 đến LC-039, họ F3) | Đạt **11/16**; 5 mục ủy quyền còn lại PARTIAL tầng kiểm tra trực tiếp |
| PASS live đề nghị sau vòng 13 | **21/112** (10 mục L1 + 11 mục L2), chờ parent kiểm chứng |
| PARTIAL tầng kiểm tra trực tiếp | **5/112** |
| Chưa kiểm tra trực tiếp | **86/112** (đợt L3 đến L7 chưa chạy) |
| PASS live chính thức | Vẫn **0/112** cho tới khi parent kiểm chứng; không tự nâng mục nào ở slice tài liệu này |
| Cổng xóa Web MVC | Vẫn đóng |

Kiểm tra cộng số: 21 + 5 + 86 = 112. Trần 26/112 của hai đợt
L1 và L2 chưa đạt trọn vì L2 mới đạt 11/16.

Năm mục ủy quyền PARTIAL và defect vòng 13: LC-030
`Organize/GetAuthOrganizeList`, LC-036 `Application/Organizes`,
LC-037 `Application/UpdateAuthOrganizeList`, LC-038
`Application/AuthAllOrganize` và LC-039
`Application/AuthCancelAllOrganize`. Defect ghi ở mức nhóm gồm
trạng thái tích chọn (checkstate) chưa khớp dữ liệu thật, số
đếm (counts) chưa khớp và defect riêng của `AuthCancelAll` ở
LC-039. Năm mục này giữ nguyên PASS-code trong bảng 112 mục ở
trên vì route và action vẫn tồn tại; PARTIAL là trạng thái tầng
kiểm tra trực tiếp, nên chưa mục nào trong năm mục được đề nghị
PASS live.

Kế hoạch vòng 14 cho phần còn lại của L2:

1. Sửa ba nhóm defect checkstate, `AuthCancelAll` và counts ở
   các slice mã của vòng 14; slice S6 chỉ ghi tài liệu, không
   sửa mã và không sửa dữ liệu.
2. Kiểm lại trọn họ F3 đủ 16 mục LC-024 đến LC-039 theo tiêu
   chí riêng từng mục trong bảng 112 mục, không chỉ kiểm năm
   mục đã sửa, để chắc chắn 11 mục đã đạt vòng 13 không hồi
   quy. Thao tác ghi vẫn chỉ trên hàng giả đánh dấu rõ, chụp
   trạng thái ủy quyền và số đếm trước và sau, khôi phục nguyên
   trạng và dọn sạch hàng giả; thăm dò biểu mẫu không hợp lệ
   trước khi lưu cho 0 lần ghi.
3. Chỉ đề nghị nâng thêm mục của L2 khi bằng chứng kiểm lại
   vòng 14 của chính mục đó đủ năm điều kiện ở mục tiêu chí
   nâng trạng thái; PASS live chính thức chỉ ghi sau khi parent
   kiểm chứng, không nâng hàng loạt theo họ và không nâng theo
   kết quả vòng trước hay kiểm thử targeted. Nếu kiểm lại L2
   đạt trọn 16/16 và parent kiểm chứng cả phần đề nghị vòng 13
   lẫn phần mới, PASS live tối đa sau vòng 14 là **26/112**
   (10 + 16); đó là trần theo phạm vi hai đợt, không phải kết
   quả hiện tại.
4. Đợt L3 (13 mục LC-011 đến LC-023, họ F2) chỉ mở sau khi
   phần còn lại của L2 đóng hoặc parent quyết định thứ tự khác
   và ghi lại quyết định đó; không mở đợt mới để né defect đang
   mở của họ F3.

### Defect dữ liệu riêng, chưa sửa (không thuộc 112 mục)

1. **Mô tả cơ sở còn CJK = 6:** nội dung mô tả cơ sở hiển thị
   còn 6 ký tự CJK chưa dịch. Đây là dữ liệu trong cơ sở dữ
   liệu, không phải chuỗi giao diện trong mã nguồn, nên không
   đổi trạng thái PASS-code của mục nào trong 112 mục. Trạng
   thái: chưa sửa, chờ slice dữ liệu xử lý rồi kiểm lại trên
   trang cơ sở sau đăng nhập ở máy tính và điện thoại.
2. **Tên hàng giả ZZFAKE mất dấu do mã hóa cơ sở dữ liệu:** tên
   hàng giả đánh dấu rõ ZZFAKE bị mất dấu tiếng Việt khi ghi
   vào cơ sở dữ liệu do mã hóa (encoding) phía cơ sở dữ liệu.
   Trạng thái: chưa sửa; cần xác định đúng tầng mã hóa gây mất
   dấu trước khi ghi lại dữ liệu giả cho các đợt kiểm tra sau,
   và dọn sạch hàng giả về 0 trước khi đưa lên môi trường thật.

## Cập nhật vòng 15: kiểm tra trực tiếp lại 5 mục F3 rồi đợt L3 (slice S6)

Mục này chỉ thêm kế hoạch vòng 15, không đổi bảng 112 mục và
không đổi trạng thái mục nào. Điểm xuất phát giữ nguyên kết quả
vòng 13 đã ghi ở mục cập nhật vòng 14: PASS-code **112/112**,
PASS live đề nghị **21/112** (đợt L1 đạt trọn 10/10, đợt L2 đạt
11/16) chờ parent kiểm chứng, **5/112** mục ủy quyền PARTIAL
tầng kiểm tra trực tiếp, **86/112** mục chưa kiểm tra trực tiếp
và PASS live chính thức vẫn **0/112** cho tới khi parent kiểm
chứng. Kiểm tra cộng số: 21 + 5 + 86 = 112. Các sửa chữa họ F3
của vòng 14 ở tầng mã và kiểm thử chưa phải bằng chứng trực
tiếp, nên năm mục PARTIAL chỉ hết PARTIAL khi web-checker kiểm
lại trên web thật theo kế hoạch dưới đây và parent kiểm chứng
xong.

### Điều kiện tiên quyết của vòng 15

1. Bản dựng phải qua cổng bộ nhớ đã chốt (heap1536, bộ nhớ khả
   dụng tối thiểu 1400MB, một bản dựng tại một thời điểm); chưa
   qua cổng thì ghi rõ bị chặn và không lấy ảnh hay bằng chứng
   cũ thay thế.
2. Dịch vụ nền thật phải kiểm chứng trực tiếp trước khi đăng
   nhập, SSO qua `http://127.0.0.1:5208`. Đăng nhập tối đa một
   lần với giá trị băm đã kiểm tra trước khi đăng nhập; sai một
   lần là dừng và điều tra, không thử lại, không lộ khóa phiên.
3. Đọc lại trạng thái `identitySig` trong
   `docs/identity-sig-registry.md` tại thời điểm chạy; luồng
   thật nhận lỗi chữ ký thì dừng, ghi defect, không tắt kiểm
   chứng để cho qua.
4. Ghi sổ từng yêu cầu theo thời gian, route, mã HTTP và
   `sub_code` khi có. Mọi thăm dò không hợp lệ phải cho 0 lần
   ghi và số bản ghi trước và sau không đổi; bất kỳ lần ghi nào
   ngoài hàng giả đánh dấu rõ đều phải công khai ngay kèm cách
   dọn và dừng đợt cho tới khi parent xử lý.

### Bước 1: kiểm tra trực tiếp lại 5 mục F3 còn PARTIAL

Kiểm đúng năm mục LC-030, LC-036, LC-037, LC-038 và LC-039
trước, theo tiêu chí riêng từng mục trong bảng 112 mục ở trên,
để chứng minh ba nhóm defect vòng 13 đã hết trên dữ liệu thật:

| Mã | Mục ma trận | Controller/Action gốc | Điều phải chứng minh khi kiểm lại |
| --- | ---: | --- | --- |
| `LC-030` | 35 | `Organize/GetAuthOrganizeList` | Danh sách cơ sở được ủy quyền và trạng thái tích chọn khớp dữ liệu thật của ứng dụng đã chọn; ứng dụng chưa có ủy quyền hiện trạng thái rỗng trung thực |
| `LC-036` | 42 | `Application/Organizes` | Trang ủy quyền mở đúng ngữ cảnh ứng dụng đã chọn, trạng thái tích chọn khớp dữ liệu thật trên máy tính và điện thoại, không tích sẵn sai và không mất trạng thái khi tải lại trang |
| `LC-037` | 43 | `Application/UpdateAuthOrganizeList` | Chỉ ghi trên ứng dụng giả đánh dấu rõ; số đếm ủy quyền trước và sau khớp số dòng thật đã thêm và bớt, khôi phục nguyên trạng; danh sách rỗng bị chặn đúng gốc và cho 0 lần ghi |
| `LC-038` | 44 | `Application/AuthAllOrganize` | Chỉ thao tác trên ứng dụng giả đánh dấu rõ; ủy quyền tất cả cho số đếm sau khớp toàn bộ cơ sở thật được phép, không ghi trùng dòng đã có, rồi khôi phục nguyên trạng |
| `LC-039` | 45 | `Application/AuthCancelAllOrganize` | Chỉ thao tác trên ứng dụng giả đánh dấu rõ; hủy ủy quyền tất cả xóa đúng toàn bộ ủy quyền của ứng dụng giả, số đếm sau bằng 0, không chạm ủy quyền của ứng dụng thật, rồi khôi phục nguyên trạng |

Cả năm mục dùng chung một lượt đăng nhập, ảnh máy tính và điện
thoại sau đăng nhập cho từng mục, phiên không hết hạn sớm trong
suốt bước này. Mục nào còn lệch trạng thái tích chọn, lệch số
đếm hoặc hủy ủy quyền tất cả chưa đúng thì giữ nguyên PARTIAL
kèm defect cụ thể của chính mục đó và không mở bước 2, trừ khi
parent quyết định thứ tự khác và ghi lại quyết định đó.

### Bước 2: đợt L3 họ F2, 13 mục LC-011 đến LC-023

Chỉ mở đợt L3 khi bước 1 đạt trọn 5/5 ở mức đề nghị nâng PASS
live, hoặc parent quyết định thứ tự khác và ghi lại quyết định
đó; không mở đợt mới để né defect đang mở của họ F3. Đợt L3
kiểm đủ 13 mục theo tiêu chí riêng từng mục trong bảng 112 mục
và danh sách kiểm tra chi tiết `docs/round14-l3-f2-checklist.md`:

- LC-011 đến LC-016, từ điển dữ liệu `ItemsData` ở `/tu-dien`:
  trang, biểu mẫu thêm và sửa, danh sách chọn, lưới, nạp biểu
  mẫu và lưu biểu mẫu.
- LC-017 đến LC-023, loại dữ liệu `ItemsType` ở
  `/du-lieu-co-ban/sys-items`: trang, biểu mẫu thêm và sửa, cây
  chọn loại cha, cây loại, lưới cây, nạp biểu mẫu và lưu biểu
  mẫu.
- Thứ tự trong đợt: đọc dữ liệu thật trước, rồi thăm dò biểu
  mẫu không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp
  kiểm trạng thái đang tích sẵn trước khi bấm lưu), cuối cùng
  mới ghi trên hàng giả đánh dấu rõ trong một cửa sổ ngắn rồi
  vô hiệu, khôi phục và dọn sạch theo giao thức hàng giả của
  danh sách kiểm tra L3. Không sửa và không lưu bất kỳ bản ghi
  thật nào; mã bản ghi không tồn tại dùng để thăm dò phải thật
  sự không tồn tại, không đệm khoảng trắng vào mã thật.
- Bằng chứng từng mục gồm thời gian, route, mã HTTP và
  `sub_code` khi có, ảnh máy tính và điện thoại sau đăng nhập
  (mục không có trang riêng thì ảnh của trang chứa nó, ghi rõ
  trang chứa), số lần ghi, số bản ghi trước và sau nếu có ghi,
  giao diện xanh nước biển và trắng, tiếng Việt đủ dấu, phiên
  không hết hạn sớm và tải lại trang giữa chừng vẫn giữ phiên.

### Tiêu chí nâng PASS live và trần của vòng 15

- Mức hiện tại là PASS live đề nghị **21/112** chờ parent kiểm
  chứng; PASS live chính thức vẫn **0/112**. Không tự nâng mục
  nào khi chưa có bằng chứng của web-checker và parent kiểm
  chứng: web-checker chỉ đề nghị nâng từng mục khi bằng chứng
  vòng 15 của chính mục đó đủ năm điều kiện ở mục tiêu chí nâng
  trạng thái của tài liệu này, parent kiểm chứng bằng chứng đó
  xong mới ghi PASS live chính thức. Không nâng hàng loạt theo
  họ, không nâng theo kết quả vòng trước, kiểm thử targeted hay
  bản dựng xanh.
- Nếu bước 1 đạt trọn 5/5 và parent kiểm chứng xong cả phần đề
  nghị trước đây lẫn phần mới, PASS live tối đa sau bước 1 là
  **26/112** (21 + 5), đóng trọn hai đợt L1 và L2.
- Trần của vòng này là **39/112** nếu trọn cả hai bước:
  21 + 5 + 13 = 39, còn lại 73 mục của các đợt L4 đến L7 chưa
  kiểm tra trực tiếp (39 + 73 = 112). Đây là trần theo phạm vi
  vòng 15, không phải kết quả hiện tại. Đạt một phần thì chỉ
  cộng số mục đạt thật vào mức đề nghị 21/112, mục còn defect
  giữ nguyên PARTIAL hoặc hạ MISSING kèm defect, mục chưa chạy
  giữ nguyên chưa kiểm tra trực tiếp.
- Cổng xóa Web MVC vẫn đóng sau vòng 15 trong mọi trường hợp;
  chỉ xét xóa sau khi đủ 112 mục PASS live, đủ 100 vòng review
  thật và parent kiểm chứng xong.

## Cập nhật vòng 16: trạng thái thật và kế hoạch đợt L3 (slice S6)

Mục này chỉ thêm cập nhật vòng 16, không đổi bảng 112 mục và
không đổi trạng thái mục nào. Nền vòng 16 là V2.2 `146084352`
sau khi sáu slice vòng 15 đã hợp nhất. Các slice mã vòng 15 chỉ
là chuẩn bị ở tầng mã cho các đợt L3 đến L7 và khung trang
premium; chúng không tạo bằng chứng kiểm tra trực tiếp mới, nên
trạng thái thật giữ nguyên kết quả vòng 13 đã ghi ở mục cập nhật
vòng 14 và kế hoạch vòng 15: PASS-code **112/112** trên mẫu số
hiệu lực 112, PASS live đề nghị **21/112** (đợt L1 đạt trọn
10/10, đợt L2 đạt 11/16) chờ parent kiểm chứng, **5/112** mục
ủy quyền PARTIAL tầng kiểm tra trực tiếp, **86/112** mục chưa
kiểm tra trực tiếp và PASS live chính thức vẫn **0/112** cho tới
khi parent kiểm chứng. Kiểm tra cộng số: 21 + 5 + 86 = 112.
Trần **39/112** của vòng 15 (21 + 5 + 13) chưa đạt và vẫn chỉ là
trần theo phạm vi, không phải kết quả hiện tại. Slice S6 vòng 16
không tự nâng PASS live, không chạy bản dựng, không đăng nhập,
không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và không
đụng cây HO71.

Năm mục PARTIAL tầng kiểm tra trực tiếp giữ nguyên chờ kiểm lại
trên web thật: LC-030 `Organize/GetAuthOrganizeList`, LC-036
`Application/Organizes`, LC-037
`Application/UpdateAuthOrganizeList`, LC-038
`Application/AuthAllOrganize` và LC-039
`Application/AuthCancelAllOrganize`. Defect nhóm vòng 13 gồm
trạng thái tích chọn (checkstate) chưa khớp dữ liệu thật, số đếm
(counts) chưa khớp và defect riêng của `AuthCancelAll` ở LC-039.
Sửa chữa ở tầng mã và kiểm thử của vòng 14 và vòng 15 không tự
làm năm mục hết PARTIAL; chỉ bằng chứng kiểm tra trực tiếp của
chính từng mục, được parent kiểm chứng, mới đổi được trạng thái.

### Điều kiện tiên quyết của vòng 16

1. Bản dựng phải qua cổng bộ nhớ đã chốt (heap1536, bộ nhớ khả
   dụng tối thiểu 1400MB, một bản dựng tại một thời điểm); chưa
   qua cổng thì ghi rõ bị chặn và không lấy ảnh hay bằng chứng
   cũ thay thế.
2. Dịch vụ nền thật phải kiểm chứng trực tiếp trước khi đăng
   nhập, SSO qua `http://127.0.0.1:5208`. Đăng nhập tối đa một
   lần với giá trị băm đã kiểm tra trước khi đăng nhập; sai một
   lần là dừng và điều tra, không thử lại, không lộ khóa phiên.
3. Đọc lại trạng thái `identitySig` trong
   `docs/identity-sig-registry.md` tại thời điểm chạy; luồng
   thật nhận lỗi chữ ký thì dừng, ghi defect, không tắt kiểm
   chứng để cho qua.
4. Ghi sổ từng yêu cầu theo thời gian, route, mã HTTP và
   `sub_code` khi có. Mọi thăm dò không hợp lệ phải cho 0 lần
   ghi và số bản ghi trước và sau không đổi; bất kỳ lần ghi nào
   ngoài hàng giả đánh dấu rõ đều phải công khai ngay kèm cách
   dọn và dừng đợt cho tới khi parent xử lý.

### Bước 1: kiểm tra trực tiếp lại 5 mục F3 còn PARTIAL

Kiểm đúng năm mục LC-030, LC-036, LC-037, LC-038 và LC-039
trước, theo tiêu chí riêng từng mục trong bảng 112 mục ở trên
và bảng điều phải chứng minh ở mục cập nhật vòng 15: danh sách
cơ sở được ủy quyền và trạng thái tích chọn khớp dữ liệu thật
của ứng dụng đã chọn, không tích sẵn sai và không mất trạng thái
khi tải lại trang; chỉ ghi trên ứng dụng giả đánh dấu rõ, số đếm
ủy quyền trước và sau khớp số dòng thật đã thêm và bớt, danh
sách rỗng bị chặn đúng gốc cho 0 lần ghi; ủy quyền tất cả không
ghi trùng dòng đã có; hủy ủy quyền tất cả xóa đúng toàn bộ ủy
quyền của ứng dụng giả, số đếm sau bằng 0, không chạm ủy quyền
của ứng dụng thật; khôi phục nguyên trạng và dọn sạch hàng giả
sau mỗi thao tác. Cả năm mục dùng chung một lượt đăng nhập, ảnh
máy tính và điện thoại sau đăng nhập cho từng mục, phiên không
hết hạn sớm. Mục nào còn lệch trạng thái tích chọn, lệch số đếm
hoặc hủy ủy quyền tất cả chưa đúng thì giữ nguyên PARTIAL kèm
defect cụ thể của chính mục đó và không mở bước 2, trừ khi
parent quyết định thứ tự khác và ghi lại quyết định đó.

### Bước 2: đợt L3 họ F2, 13 mục LC-011 đến LC-023

Chỉ mở đợt L3 khi bước 1 đạt trọn 5/5 ở mức đề nghị nâng PASS
live, hoặc parent quyết định thứ tự khác và ghi lại quyết định
đó; không mở đợt mới để né defect đang mở của họ F3. Đợt L3 kiểm
đủ 13 mục theo tiêu chí riêng từng mục trong bảng 112 mục và
danh sách kiểm tra chi tiết `docs/round14-l3-f2-checklist.md`:

- LC-011 đến LC-016, từ điển dữ liệu `ItemsData` ở `/tu-dien`:
  trang, biểu mẫu thêm và sửa, danh sách chọn, lưới, nạp biểu
  mẫu và lưu biểu mẫu.
- LC-017 đến LC-023, loại dữ liệu `ItemsType` ở
  `/du-lieu-co-ban/sys-items`: trang, biểu mẫu thêm và sửa, cây
  chọn loại cha, cây loại, lưới cây, nạp biểu mẫu và lưu biểu
  mẫu.
- Thứ tự trong đợt: đọc dữ liệu thật trước, rồi thăm dò biểu
  mẫu không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), cuối cùng mới ghi
  trên hàng giả đánh dấu rõ trong một cửa sổ ngắn rồi vô hiệu,
  khôi phục và dọn sạch theo giao thức hàng giả của danh sách
  kiểm tra L3. Không sửa và không lưu bất kỳ bản ghi thật nào;
  mã bản ghi không tồn tại dùng để thăm dò phải thật sự không tồn
  tại, không đệm khoảng trắng vào mã thật.
- Bằng chứng từng mục gồm thời gian, route, mã HTTP và
  `sub_code` khi có, ảnh máy tính và điện thoại sau đăng nhập
  (mục không có trang riêng thì ảnh của trang chứa nó, ghi rõ
  trang chứa), số lần ghi, số bản ghi trước và sau nếu có ghi,
  giao diện xanh nước biển và trắng, tiếng Việt đủ dấu, phiên
  không hết hạn sớm và tải lại trang giữa chừng vẫn giữ phiên.

### Tiêu chí nâng PASS live và trần của vòng 16

- Mức hiện tại là PASS live đề nghị **21/112** chờ parent kiểm
  chứng; PASS live chính thức vẫn **0/112**. Không tự nâng mục
  nào khi chưa có bằng chứng của web-checker và parent kiểm
  chứng: web-checker chỉ đề nghị nâng từng mục khi bằng chứng
  vòng 16 của chính mục đó đủ năm điều kiện ở mục tiêu chí nâng
  trạng thái của tài liệu này, parent kiểm chứng bằng chứng đó
  xong mới ghi PASS live chính thức. Không nâng hàng loạt theo
  họ, không nâng theo kết quả vòng trước, kiểm thử targeted hay
  bản dựng xanh.
- Nếu bước 1 đạt trọn 5/5 và parent kiểm chứng xong cả phần đề
  nghị trước đây lẫn phần mới, PASS live tối đa sau bước 1 là
  **26/112** (21 + 5), đóng trọn hai đợt L1 và L2.
- Trần của vòng này là **39/112** nếu trọn cả hai bước:
  21 + 5 + 13 = 39, còn lại 73 mục của các đợt L4 đến L7 chưa
  kiểm tra trực tiếp (39 + 73 = 112). Đây là trần theo phạm vi
  vòng 16, không phải kết quả hiện tại. Đạt một phần thì chỉ
  cộng số mục đạt thật vào mức đề nghị 21/112, mục còn defect
  giữ nguyên PARTIAL hoặc hạ MISSING kèm defect, mục chưa chạy
  giữ nguyên chưa kiểm tra trực tiếp.
- Cổng xóa Web MVC vẫn đóng sau vòng 16 trong mọi trường hợp;
  chỉ xét xóa sau khi đủ 112 mục PASS live, đủ 100 vòng review
  thật và parent kiểm chứng xong.

## Cập nhật vòng 17: PASS live 26/112, họ F3 đạt 16/16 và kế hoạch đợt L3 (slice S6b)

Mục này chỉ thêm cập nhật vòng 17, không đổi bảng 112 mục và
không tự nâng trạng thái mục nào. Nền vòng 17 là `38451034c` sau
khi các slice vòng 16 đã hợp nhất; slice S6b thay slice S6 bị
chặn execution-risk ở worktree cũ (worktree cũ giữ nguyên, không
đụng), chạy trên worktree mới do controller provision, branch
`dot-r17-baseweb-s6b-docs`.

Kết quả kiểm tra trực tiếp vòng 16 đã đóng họ F3: năm mục ủy
quyền LC-030 `Organize/GetAuthOrganizeList`, LC-036
`Application/Organizes`, LC-037
`Application/UpdateAuthOrganizeList`, LC-038
`Application/AuthAllOrganize` và LC-039
`Application/AuthCancelAllOrganize` kiểm lại đạt trọn 5/5, nên
đợt L2 họ F3 đạt trọn **16/16** (11 mục đạt từ vòng 13 cộng 5
mục kiểm lại). Cộng đợt L1 đạt trọn 10/10, PASS live ghi nhận
**26/112**, PARTIAL tầng kiểm tra trực tiếp còn **0/112** và
**86/112** mục chưa kiểm tra trực tiếp. Kiểm tra cộng số:
26 + 0 + 86 = 112. Slice này không tự nâng PASS: mức 26/112 là
ghi nhận kết quả kiểm tra trực tiếp vòng 16, parent kiểm chứng
bằng chứng để chốt chính thức từng mục; không mục L3 nào được
nâng trước khi có bằng chứng vòng 17 của chính mục đó.

### Điều kiện tiên quyết của vòng 17

1. Điều kiện mở đợt L3 đã thỏa: năm mục F3 còn PARTIAL đã kiểm
   lại đạt trọn 5/5 ở vòng 16, họ F3 đạt 16/16, nên đợt L3 mở
   đúng thứ tự đã chốt, không né defect đang mở nào.
2. Bản dựng phải qua cổng bộ nhớ đã chốt (heap1536, bộ nhớ khả
   dụng tối thiểu 1400MB, một bản dựng tại một thời điểm); chưa
   qua cổng thì ghi rõ bị chặn và không lấy ảnh hay bằng chứng
   cũ thay thế.
3. Dịch vụ nền thật phải kiểm chứng trực tiếp trước khi đăng
   nhập, SSO qua `http://127.0.0.1:5208`. Đăng nhập tối đa một
   lần với giá trị băm đã kiểm tra trước khi đăng nhập; sai một
   lần là dừng và điều tra, không thử lại, không lộ khóa phiên.
4. Đọc lại trạng thái `identitySig` trong
   `docs/identity-sig-registry.md` tại thời điểm chạy; luồng
   thật nhận lỗi chữ ký thì dừng, ghi defect, không tắt kiểm
   chứng để cho qua.
5. Ghi sổ từng yêu cầu theo thời gian, route, mã HTTP và
   `sub_code` khi có. Mọi thăm dò không hợp lệ phải cho 0 lần
   ghi và số bản ghi trước và sau không đổi; bất kỳ lần ghi nào
   ngoài hàng giả đánh dấu rõ đều phải công khai ngay kèm cách
   dọn và dừng đợt cho tới khi parent xử lý.

### Đợt L3 họ F2, 13 mục LC-011 đến LC-023

Đợt L3 kiểm đủ 13 mục theo tiêu chí riêng từng mục trong bảng
112 mục ở trên và danh sách kiểm tra chi tiết
`docs/round14-l3-f2-checklist.md`:

- LC-011 đến LC-016, từ điển dữ liệu `ItemsData` ở `/tu-dien`:
  trang, biểu mẫu thêm và sửa, danh sách chọn, lưới, nạp biểu
  mẫu và lưu biểu mẫu.
- LC-017 đến LC-023, loại dữ liệu `ItemsType` ở
  `/du-lieu-co-ban/sys-items`: trang, biểu mẫu thêm và sửa, cây
  chọn loại cha, cây loại, lưới cây, nạp biểu mẫu và lưu biểu
  mẫu.
- Thứ tự trong đợt: đọc dữ liệu thật trước, rồi thăm dò biểu
  mẫu không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), cuối cùng mới ghi
  trên hàng giả đánh dấu rõ trong một cửa sổ ngắn rồi vô hiệu,
  khôi phục và dọn sạch theo giao thức hàng giả của danh sách
  kiểm tra L3. Không sửa và không lưu bất kỳ bản ghi thật nào;
  mã bản ghi không tồn tại dùng để thăm dò phải thật sự không tồn
  tại, không đệm khoảng trắng vào mã thật.
- Bằng chứng từng mục gồm thời gian, route, mã HTTP và
  `sub_code` khi có, ảnh máy tính và điện thoại sau đăng nhập
  (mục không có trang riêng thì ảnh của trang chứa nó, ghi rõ
  trang chứa), số lần ghi, số bản ghi trước và sau nếu có ghi,
  giao diện xanh nước biển và trắng, tiếng Việt đủ dấu, phiên
  không hết hạn sớm và tải lại trang giữa chừng vẫn giữ phiên.

### Tiêu chí nâng PASS live và trần của vòng 17

- Mức hiện tại là PASS live **26/112** ghi nhận từ vòng 16 (đợt
  L1 10/10, đợt L2 họ F3 16/16), PARTIAL tầng kiểm tra trực tiếp
  0/112, chưa kiểm tra trực tiếp 86/112. Slice này không tự nâng
  PASS và không mục L3 nào được nâng trước bằng chứng của chính
  nó: web-checker chỉ đề nghị nâng từng mục khi bằng chứng vòng
  17 của chính mục đó đủ năm điều kiện ở mục tiêu chí nâng trạng
  thái của tài liệu này, parent kiểm chứng bằng chứng đó xong
  mới ghi PASS live chính thức. Không nâng hàng loạt theo họ,
  không nâng theo kết quả vòng trước, kiểm thử targeted hay bản
  dựng xanh.
- Trần của vòng 17 là **39/112** nếu đợt L3 đạt trọn 13/13:
  26 + 13 = 39, còn lại 73 mục của các đợt L4 đến L7 chưa kiểm
  tra trực tiếp (39 + 73 = 112). Đây là trần theo phạm vi vòng
  17, không phải kết quả hiện tại. Đạt một phần thì PASS live
  bằng 26 cộng số mục L3 đạt thật, mục còn defect giữ nguyên
  PARTIAL hoặc hạ MISSING kèm defect, mục chưa chạy giữ nguyên
  chưa kiểm tra trực tiếp.
- Cổng xóa Web MVC vẫn đóng sau vòng 17 trong mọi trường hợp;
  chỉ xét xóa sau khi đủ 112 mục PASS live, đủ 100 vòng review
  thật và parent kiểm chứng xong.

## Cập nhật vòng 18: đợt L3 bị chặn bộ nhớ ở vòng 17, PASS live giữ nguyên 26/112 (slice S6)

Mục này chỉ thêm cập nhật vòng 18, không đổi bảng 112 mục và
không tự nâng trạng thái mục nào. Nền vòng 18 là `2643fc5c8` trên
`V2.2` sau khi các slice vòng 17 đã hợp nhất, branch
`dot-r18-baseweb-s6-docs`, worktree riêng.

Trạng thái thật tại điểm mở vòng 18: PASS-code **112/112**; đợt
L1 đạt trọn 10/10; đợt L2 họ F3 đạt trọn **16/16** ở vòng 16,
residual ủy quyền đã đóng sau khi năm mục LC-030 và LC-036 đến
LC-039 kiểm lại đạt trọn 5/5; PASS live **26/112**; PARTIAL tầng
kiểm tra trực tiếp **0/112**; chưa kiểm tra trực tiếp **86/112**.
Kiểm tra cộng số: 26 + 0 + 86 = 112. Đợt L3 gồm 13 mục LC-011
đến LC-023 đã bị chặn ở vòng 17 vì chưa qua cổng bộ nhớ
(BLOCKED-RAM): chưa chạy, chưa có bằng chứng trực tiếp của vòng
17, nên 13 mục này giữ nguyên chưa kiểm tra trực tiếp, không mục
nào được tính PASS live hay PARTIAL vì việc bị chặn này và slice
tài liệu này không tự nâng PASS.

### Điều kiện tiên quyết của vòng 18

1. Điều kiện mở đợt L3 vẫn thỏa từ vòng 16: residual ủy quyền đã
   đóng, họ F3 đạt trọn 16/16, không còn defect đang mở nào của
   họ F3 để né; vòng 18 không mở lại họ F3.
2. Bản dựng phải qua cổng bộ nhớ đã chốt (heap1536, bộ nhớ khả
   dụng tối thiểu 1400MB, một bản dựng tại một thời điểm); chưa
   qua cổng thì ghi rõ BLOCKED-RAM, hoãn đợt L3 và không lấy ảnh
   hay bằng chứng cũ thay thế.
3. Dịch vụ nền thật phải kiểm chứng trực tiếp trước khi đăng
   nhập, SSO qua `http://127.0.0.1:5208`. Đăng nhập tối đa một
   lần với giá trị băm đã kiểm tra trước khi đăng nhập; sai một
   lần là dừng và điều tra, không thử lại, không lộ khóa phiên.
4. Đọc lại trạng thái `identitySig` trong
   `docs/identity-sig-registry.md` tại thời điểm chạy; luồng thật
   nhận lỗi chữ ký thì dừng, ghi defect, không tắt kiểm chứng để
   cho qua.
5. Ghi sổ từng yêu cầu theo thời gian, route, mã HTTP và
   `sub_code` khi có. Mọi thăm dò không hợp lệ phải cho 0 lần
   ghi và số bản ghi trước và sau không đổi; bất kỳ lần ghi nào
   ngoài hàng giả đánh dấu rõ đều phải công khai ngay kèm cách
   dọn và dừng đợt cho tới khi parent xử lý.

### Thứ tự đợt L3 so với demo web-base-hosp tối 30/12

- Đợt L3 kiểm đủ 13 mục LC-011 đến LC-023 theo tiêu chí riêng
  từng mục trong bảng 112 mục ở trên và danh sách kiểm tra chi
  tiết `docs/round14-l3-f2-checklist.md`: LC-011 đến LC-016, từ
  điển dữ liệu `ItemsData` ở `/tu-dien`; LC-017 đến LC-023, loại
  dữ liệu `ItemsType` ở `/du-lieu-co-ban/sys-items`.
- Đợt L3 chỉ dựng và chạy trong cửa sổ bộ nhớ qua cổng và phải
  nhường tài nguyên cho việc chuẩn bị cùng buổi demo
  web-base-hosp tối 30/12: không dựng, không đăng nhập kiểm tra
  và không giữ dịch vụ tranh bộ nhớ trong cửa sổ chuẩn bị demo.
  Chưa qua cổng trước cửa sổ demo thì hoãn đợt L3 sang sau demo
  và ghi rõ BLOCKED-RAM; không dựng dưới cổng để kịp tiến độ.
- Demo web-base-hosp tối 30/12 là portal khác: kết quả demo đó
  không đổi PASS live 26/112 hay bất kỳ số liệu nào của
  web-base-web, và không thay thế bằng chứng đợt L3.
- Thứ tự trong đợt giữ nguyên: đọc dữ liệu thật trước, rồi thăm
  dò biểu mẫu không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích
  hộp kiểm trạng thái đang tích sẵn trước khi bấm lưu), cuối
  cùng mới ghi trên hàng giả đánh dấu rõ trong một cửa sổ ngắn
  rồi vô hiệu, khôi phục và dọn sạch theo giao thức hàng giả của
  danh sách kiểm tra L3. Không sửa và không lưu bất kỳ bản ghi
  thật nào; mã bản ghi không tồn tại dùng để thăm dò phải thật
  sự không tồn tại, không đệm khoảng trắng vào mã thật.
- Bằng chứng từng mục gồm thời gian, route, mã HTTP và
  `sub_code` khi có, ảnh máy tính và điện thoại sau đăng nhập
  (mục không có trang riêng thì ảnh của trang chứa nó, ghi rõ
  trang chứa), số lần ghi, số bản ghi trước và sau nếu có ghi,
  giao diện xanh nước biển và trắng, tiếng Việt đủ dấu, phiên
  không hết hạn sớm và tải lại trang giữa chừng vẫn giữ phiên.

### Tiêu chí nâng PASS live và trần sau đợt L3

- Mức hiện tại là PASS live **26/112** (đợt L1 10/10, đợt L2 họ
  F3 16/16 ở vòng 16), PARTIAL tầng kiểm tra trực tiếp 0/112,
  chưa kiểm tra trực tiếp 86/112. Slice này không tự nâng PASS
  và không mục L3 nào được nâng trước bằng chứng của chính nó:
  web-checker chỉ đề nghị nâng từng mục khi bằng chứng của chính
  mục đó đủ năm điều kiện ở mục tiêu chí nâng trạng thái của tài
  liệu này, parent kiểm chứng bằng chứng đó xong mới ghi PASS
  live chính thức. Không nâng hàng loạt theo họ, không nâng theo
  kết quả vòng trước, kiểm thử targeted hay bản dựng xanh.
- Trần PASS live sau đợt L3 là **39/112** nếu đợt L3 đạt trọn
  13/13: 26 + 13 = 39, còn lại 73 mục của các đợt L4 đến L7 chưa
  kiểm tra trực tiếp (39 + 73 = 112). Đây là trần theo phạm vi
  đợt L3, không phải kết quả hiện tại. Đạt một phần thì PASS
  live bằng 26 cộng số mục L3 đạt thật sau khi parent kiểm
  chứng, mục còn defect giữ PARTIAL hoặc hạ MISSING kèm defect,
  mục chưa chạy giữ nguyên chưa kiểm tra trực tiếp.
- Cổng xóa Web MVC vẫn đóng sau vòng 18 trong mọi trường hợp;
  chỉ xét xóa sau khi đủ 112 mục PASS live, đủ 100 vòng review
  thật và parent kiểm chứng xong.

## Cập nhật vòng 19: danh mục kiểm thử 181 → 245, đợt L3 vẫn chờ bằng chứng trực tiếp

- Nền vòng 19 là `9d8bb916c` trên `V2.2`, branch
  `dot-r19-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu.
  Bảng 112 mục và tiêu chí riêng từng mục giữ nguyên.
- Danh mục kiểm thử (counts/inventory) đã cập nhật: ảnh chụp
  181 file tại dot-3369 là số lịch sử đã cũ; mốc khóa tối
  thiểu hiện hành là **245 file** `tests/unit/*.test.ts`
  (nền 244 file cộng 1 file kiểm thử phiên của slice S5 vòng
  18), số file thật tại nền `9d8bb916c` là **249 file**, kiểm
  thử đầu-cuối vẫn 4 file `*.spec.ts` cộng 3 file
  `*.setup.ts`. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào trong 112 mục.
- Trạng thái trực tiếp giữ nguyên tại điểm mở vòng 19: PASS
  live **26/112** (đợt L1 10/10, đợt L2 họ F3 16/16 ở vòng
  16), PARTIAL tầng kiểm tra trực tiếp 0/112, chưa kiểm tra
  trực tiếp 86/112. Đợt L3 gồm 13 mục LC-011 đến LC-023 bị
  chặn bộ nhớ ở vòng 17 và chưa có kết quả trực tiếp nào của
  vòng 18 được ghi vào tài liệu tới nền `9d8bb916c`, nên 13
  mục này giữ nguyên chưa kiểm tra trực tiếp, không mục nào
  được tính PASS live hay PARTIAL vì việc chờ này và slice
  tài liệu không tự nâng PASS.
- Kế hoạch vòng 19 giữ nguyên đợt L3 theo danh sách kiểm tra
  `docs/round14-l3-f2-checklist.md` và điều kiện tiên quyết
  của vòng 18 ở trên: chỉ dựng và chạy khi qua cổng bộ nhớ
  đã chốt (heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một
  bản dựng tại một thời điểm), không tranh tài nguyên với
  buổi demo web-base-hosp tối 30/12, đăng nhập tối đa một lần
  với giá trị băm đã kiểm tra, thăm dò không hợp lệ cho 0 lần
  ghi, ghi duy nhất trên hàng giả đánh dấu rõ rồi khôi phục
  và dọn sạch. Chưa qua cổng thì ghi rõ bị chặn bộ nhớ và
  hoãn đợt, không lấy ảnh hay bằng chứng cũ thay thế.
- Trần PASS live sau đợt L3 vẫn là **39/112** nếu đạt trọn
  13/13 (26 + 13 = 39), còn lại 73 mục của các đợt L4 đến L7
  chưa kiểm tra trực tiếp (39 + 73 = 112). Chỉ đề nghị nâng
  từng mục khi bằng chứng của chính mục đó đủ năm điều kiện
  ở mục tiêu chí nâng trạng thái, parent kiểm chứng xong mới
  ghi PASS live chính thức. Cổng xóa Web MVC vẫn đóng sau
  vòng 19 trong mọi trường hợp; chỉ xét xóa sau khi đủ 112
  mục PASS live, đủ 100 vòng review thật và parent kiểm
  chứng xong.

## Cập nhật vòng 20: PASS live 37/112, đợt L4 là mục tiêu vòng 20

- Nền vòng 20 là `54c209b75` trên `V2.2`, branch
  `dot-r20-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu và
  guard kiểm thử tài liệu. Bảng 112 mục và tiêu chí riêng từng
  mục giữ nguyên.
- Trạng thái trực tiếp tại điểm mở vòng 20: PASS-code
  **112/112**, PASS live **37/112** (đợt L1 10/10, đợt L2 họ
  F3 16/16 ở vòng 16, đợt L3 họ F2 đạt 11/13), PARTIAL tầng
  kiểm tra trực tiếp 2/112 là LC-016 và LC-023 còn chờ quyết
  đường kiểm, chưa kiểm tra trực tiếp 73/112 gồm các đợt L4
  đến L7. Kiểm tra cộng số: 37 + 2 + 73 = 112. Slice tài liệu
  không tự nâng PASS cho bất kỳ mục nào.
- Mục tiêu vòng 20 là đợt L4 họ F4 đủ 25 mục LC-040 đến LC-064
  (thuốc: đơn vị, dạng bào chế, cách dùng và phân loại). Trần
  PASS live sau đợt L4 là **62/112** nếu đạt trọn 25/25
  (37 + 25 = 62), còn lại 48 mục của các đợt L5 đến L7 chưa
  kiểm tra trực tiếp và 2 mục PARTIAL của đợt L3 (62 + 2 + 48
  = 112). Đây là trần theo phạm vi, không phải kết quả hiện
  tại; đạt một phần thì PASS live bằng 37 cộng số mục L4 đạt
  thật sau khi parent kiểm chứng.
- Hai mục LC-016 và LC-023 giữ nguyên PARTIAL trong vòng 20
  cho tới khi có quyết định đường kiểm và bằng chứng của chính
  từng mục; không gộp hai mục này vào đợt L4 và không nâng
  theo kết quả các mục L3 còn lại.
- Điều kiện chạy đợt L4 giữ nguyên giao thức đã chốt: chỉ dựng
  và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ khả dụng tối
  thiểu 1400MB, một bản dựng tại một thời điểm), đăng nhập tối
  đa một lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ
  trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang
  tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh
  dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
  không tồn tại và không đệm khoảng trắng vào mã thật. Bằng
  chứng từng mục gồm thời gian, route, mã HTTP, ảnh máy tính và
  điện thoại sau đăng nhập, số lần ghi, giao diện xanh nước
  biển và trắng, tiếng Việt đủ dấu và phiên không hết hạn sớm.
  Chưa qua cổng thì ghi rõ bị chặn bộ nhớ và hoãn đợt, không
  lấy ảnh hay bằng chứng cũ thay thế.
- Bối cảnh web-base-hosp: ma trận 461/461 mục và pilot demo
  99 PASS + 1 PASS\* + 0 FAIL đã PASS sát giờ demo tối 30/12,
  giao diện ocean chờ user duyệt; kết quả đó không đổi số liệu
  của web-base-web và không thay thế bằng chứng đợt L4.
- Danh mục kiểm thử: số file thật tại nền `54c209b75` là
  **254 file** `tests/unit/*.test.ts` (mốc khóa tối thiểu hiện
  hành 245 file), kiểm thử đầu-cuối vẫn 4 file `*.spec.ts`
  cộng 3 file `*.setup.ts`. Số kiểm thử tăng không tự nâng
  PASS live cho bất kỳ mục nào.
- Chỉ đề nghị nâng từng mục khi bằng chứng của chính mục đó đủ
  năm điều kiện ở mục tiêu chí nâng trạng thái, parent kiểm
  chứng xong mới ghi PASS live chính thức. Cổng xóa Web MVC
  vẫn đóng sau vòng 20 trong mọi trường hợp; chỉ xét xóa sau
  khi đủ 112 mục PASS live, đủ 100 vòng review thật và parent
  kiểm chứng xong.

## Cập nhật vòng 21: PASS live 56/112, đợt L5 là mục tiêu vòng 21

- Nền vòng 21 là `c6294d298` trên `V2.2`, branch
  `dot-r21-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu và
  guard kiểm thử tài liệu. Bảng 112 mục và tiêu chí riêng từng
  mục giữ nguyên.
- Trạng thái trực tiếp đầu vòng 21: PASS-code **112/112**,
  PASS live **56/112** (đợt L1 10/10, đợt L2 họ F3 16/16 ở
  vòng 16, đợt L3 họ F2 đạt 11/13, đợt L4 họ F4 đạt 19/25),
  PARTIAL tầng kiểm tra trực tiếp 8/112 là LC-016, LC-023,
  LC-040, LC-042, LC-050, LC-052, LC-055 và LC-058 còn chờ
  quyết đường kiểm, chưa kiểm tra trực tiếp 48/112 gồm các đợt
  L5 đến L7. Kiểm tra cộng số: 56 + 8 + 48 = 112. Slice tài
  liệu không tự nâng PASS cho bất kỳ mục nào.
- Mục tiêu vòng 21 là đợt L5 họ F5 đủ 20 mục LC-065 đến LC-084
  (vị trí, chẩn đoán, quốc tịch và dân tộc). Trần PASS live
  sau đợt L5 là **76/112** nếu đạt trọn 20/20 (56 + 20 = 76),
  còn lại 28 mục của các đợt L6 đến L7 chưa kiểm tra trực
  tiếp và 8 mục PARTIAL (76 + 8 + 28 = 112). Đây là trần theo
  phạm vi, không phải kết quả hiện tại; đạt một phần thì PASS
  live bằng 56 cộng số mục L5 đạt thật sau khi parent kiểm
  chứng.
- Tám mục LC-016, LC-023, LC-040, LC-042, LC-050, LC-052,
  LC-055 và LC-058 giữ nguyên PARTIAL trong vòng 21 cho tới
  khi có quyết định đường kiểm và bằng chứng của chính từng
  mục; không gộp các mục này vào đợt L5 và không nâng theo kết
  quả các mục còn lại của đợt L3 hay L4.
- Điều kiện chạy đợt L5 giữ nguyên giao thức đã chốt: chỉ dựng
  và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ khả dụng tối
  thiểu 1400MB, một bản dựng tại một thời điểm), đăng nhập tối
  đa một lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ
  trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang
  tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh
  dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
  không tồn tại và không đệm khoảng trắng vào mã thật. Bằng
  chứng từng mục gồm thời gian, route, mã HTTP, ảnh máy tính và
  điện thoại sau đăng nhập, số lần ghi, giao diện xanh nước
  biển và trắng, tiếng Việt đủ dấu và phiên không hết hạn sớm.
  Chưa qua cổng thì ghi rõ bị chặn bộ nhớ và hoãn đợt, không
  lấy ảnh hay bằng chứng cũ thay thế.
- Danh mục kiểm thử: số file thật tại nền `c6294d298` là
  **259 file** `tests/unit/*.test.ts` (mốc khóa tối thiểu hiện
  hành 245 file), kiểm thử đầu-cuối vẫn 4 file `*.spec.ts`
  cộng 3 file `*.setup.ts`. Số kiểm thử tăng không tự nâng
  PASS live cho bất kỳ mục nào.
- Chỉ đề nghị nâng từng mục khi bằng chứng của chính mục đó đủ
  năm điều kiện ở mục tiêu chí nâng trạng thái, parent kiểm
  chứng xong mới ghi PASS live chính thức. Cổng xóa Web MVC
  vẫn đóng sau vòng 21 trong mọi trường hợp; chỉ xét xóa sau
  khi đủ 112 mục PASS live, đủ 100 vòng review thật và parent
  kiểm chứng xong.

## Cập nhật vòng 22: PASS live 75/112, các mục nêu tên chờ live hoặc đang sửa, đợt L6 sắp chạy

- Nền vòng 22 là `e56d9c9e7` trên `V2.2`, branch
  `dot-r22-baseweb-s6b-docs`, slice S6b thay slice S6 bị chặn ở
  cây `wt-r22-s6-docs` và không đụng cây đó; slice này chỉ cập
  nhật tài liệu và guard kiểm thử tài liệu. Bảng 112 mục và
  tiêu chí riêng từng mục giữ nguyên.
- Trạng thái trực tiếp đầu vòng 22, ghi đúng trạng thái được
  giao: PASS-code **112/112**, PASS live **75/112**. Các mục
  PARTIAL hoặc còn khuyết điểm được nêu tên gồm LC-040 và
  LC-042 chờ kiểm tra trực tiếp (live-check); LC-055 kiểm
  chứng dữ liệu đầu vào (validation) chờ kiểm tra trực tiếp;
  LC-067, LC-075, LC-077, LC-080 và LC-082 thuộc nhóm phân
  trang phía trình duyệt (clientPaging) đang sửa trong vòng
  22; LC-070, LC-071 và LC-072 thuộc nhóm phạm vi tổ chức
  (orgScope) đang sửa trong vòng 22. Đợt L6 sắp chạy. Slice
  tài liệu không tự nâng PASS cho bất kỳ mục nào.
- Không tự suy tổng số mục PARTIAL hay tổng số mục chưa kiểm
  tra trực tiếp: danh sách mục nêu tên ở trên là danh sách rút
  gọn được giao, cộng với các đợt L6 và L7 sẽ vượt mẫu số 112,
  nên kế hoạch chỉ ghi đúng trạng thái được giao theo từng mục
  nêu tên và đợt L6 sắp chạy, không cộng dồn thành tổng.
- Các mục nêu tên chỉ xét nâng trạng thái khi có bằng chứng
  kiểm tra trực tiếp của chính từng mục và parent kiểm chứng
  xong; các mục đang sửa trong vòng 22 phải sửa xong rồi kiểm
  tra trực tiếp lại, không nâng theo kết quả các mục còn lại.
- Điều kiện chạy đợt L6 giữ nguyên giao thức đã chốt: chỉ dựng
  và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ khả dụng tối
  thiểu 1400MB, một bản dựng tại một thời điểm), đăng nhập tối
  đa một lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ
  trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang
  tích sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh
  dấu rõ rồi khôi phục và dọn sạch, mã thăm dò phải thật sự
  không tồn tại và không đệm khoảng trắng vào mã thật. Bằng
  chứng từng mục gồm thời gian, route, mã HTTP, ảnh máy tính và
  điện thoại sau đăng nhập, số lần ghi, giao diện xanh nước
  biển và trắng, tiếng Việt đủ dấu và phiên không hết hạn sớm.
  Chưa qua cổng thì ghi rõ bị chặn bộ nhớ và hoãn đợt, không
  lấy ảnh hay bằng chứng cũ thay thế.
- Bối cảnh portal đầu tiên web-base-hosp: ma trận **461/461
  mục**, pilot demo **99 PASS + 1 PASS\* + 0 FAIL**, demo đã
  PASS, giao diện xanh nước biển (ocean) vẫn chờ user duyệt nên
  chưa coi là nghiệm thu xong; kết quả đó không thay thế bằng
  chứng kiểm tra trực tiếp của web-base-web.
- Hạn chế dữ liệu đã biết: cột `Name` kiểu `varchar` theo bảng
  mã GBK làm mất dấu tiếng Việt khi lưu tên. Migration chuyển
  cột sang `nvarchar` chờ quyết định ở môi trường production;
  không tự thực hiện trong vòng này và không ghi thành đã xử
  lý khi kiểm tra trực tiếp gặp tên mất dấu do cột này.
- Danh mục kiểm thử: số file thật tại nền `e56d9c9e7` là
  **265 file** `tests/unit/*.test.ts`, guard vòng 22 khóa mức
  tối thiểu 266 file. Số kiểm thử tăng không tự nâng PASS live
  cho bất kỳ mục nào.
- Chỉ đề nghị nâng từng mục khi bằng chứng của chính mục đó đủ
  năm điều kiện ở mục tiêu chí nâng trạng thái, parent kiểm
  chứng xong mới ghi PASS live chính thức. Cổng xóa Web MVC
  vẫn đóng sau vòng 22 trong mọi trường hợp; chỉ xét xóa sau
  khi đủ 112 mục PASS live, đủ 100 vòng review thật và parent
  kiểm chứng xong.

## Cập nhật vòng 23: PASS live 88/112, sửa LC-090 đến LC-094, kiểm tra trực tiếp nhóm phân trang, lưới chẩn đoán và đợt L7

- Nền vòng 23 là `be58277e9` trên `V2.2`, branch
  `dot-r23-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu và
  guard kiểm thử tài liệu. Bảng 112 mục và tiêu chí riêng từng
  mục giữ nguyên.
- Trạng thái trực tiếp đầu vòng 23, ghi đúng trạng thái được
  giao: PASS-code **112/112**, PASS live **88/112**. Slice tài
  liệu không tự nâng PASS cho bất kỳ mục nào.
- Kế hoạch vòng 23 gồm bốn nhóm nêu tên: sửa năm mục LC-090 đến
  LC-094 thuộc họ chứng hậu Đông y (`SysTCMSyndrome`) rồi kiểm
  tra trực tiếp lại; kiểm tra trực tiếp năm mục phân trang phía
  trình duyệt (clientPaging) LC-067, LC-075, LC-077, LC-080 và
  LC-082; kiểm tra trực tiếp ba mục lưới chẩn đoán
  (`SysDiagnosis`) LC-070, LC-071 và LC-072; và kiểm tra trực
  tiếp đợt L7 đủ mười ba mục LC-100 đến LC-112 thuộc họ phục hồi
  chức năng.
- Trần PASS live không suy tổng: bốn nhóm kế hoạch nêu tên tổng
  cộng hai mươi sáu lượt mục, trong khi PASS live 88/112 chỉ còn
  hai mươi bốn chỗ chưa đạt trên mẫu số 112, nên không cộng máy
  móc thành trần theo phạm vi. Trần tuyệt đối không vượt
  **112/112**; trần theo phạm vi chỉ xác định sau khi parent đối
  chiếu từng mục nêu tên với sổ PASS live hiện tại. Không tự suy
  tổng số mục PARTIAL hay tổng số mục chưa kiểm tra trực tiếp.
  Đạt hết các mục thật sự chưa PASS trong kế hoạch thì PASS live
  tăng đúng bằng số mục đạt thật chưa được tính trước đó sau khi
  parent kiểm chứng; các mục PARTIAL còn lại ngoài phạm vi vòng
  23 và mọi mục trong kế hoạch không đạt giữ nguyên PARTIAL hoặc
  chưa kiểm tra trực tiếp kèm khuyết điểm nêu tên.
- Các mục nêu tên chỉ xét nâng trạng thái khi có bằng chứng kiểm
  tra trực tiếp của chính từng mục và parent kiểm chứng xong;
  năm mục LC-090 đến LC-094 phải sửa xong rồi kiểm tra trực tiếp
  lại, không nâng theo kết quả các mục còn lại.
- Điều kiện chạy giữ nguyên giao thức đã chốt: chỉ dựng và chạy
  khi qua cổng bộ nhớ (heap1536, bộ nhớ khả dụng tối thiểu
  1400MB, một bản dựng tại một thời điểm), đăng nhập tối đa một
  lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
  khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
  sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
  rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
  tại và không đệm khoảng trắng vào mã thật. Bằng chứng từng mục
  gồm thời gian, route, mã HTTP, ảnh máy tính và điện thoại sau
  đăng nhập, số lần ghi, giao diện xanh nước biển và trắng,
  tiếng Việt đủ dấu và phiên không hết hạn sớm. Chưa qua cổng
  thì ghi rõ bị chặn bộ nhớ và hoãn đợt, không lấy ảnh hay bằng
  chứng cũ thay thế.
- Bối cảnh portal đầu tiên web-base-hosp: ma trận **461/461
  mục**, pilot demo **99 PASS + 1 PASS\* + 0 FAIL**, demo tối
  30/12 đã PASS sát giờ, giao diện xanh nước biển (ocean) vẫn chờ
  user duyệt nên chưa coi là nghiệm thu xong; kết quả đó không
  thay thế bằng chứng kiểm tra trực tiếp của web-base-web.
- Danh mục kiểm thử: số file thật tại nền `be58277e9` là **271
  file** `tests/unit/*.test.ts`, guard vòng 23 khóa mức tối
  thiểu 272 file. Guard danh mục hiện hữu không đỏ trên nền này.
  Số kiểm thử tăng không tự nâng PASS live cho bất kỳ mục nào.
- Chỉ đề nghị nâng từng mục khi bằng chứng của chính mục đó đủ
  năm điều kiện ở mục tiêu chí nâng trạng thái, parent kiểm
  chứng xong mới ghi PASS live chính thức. Cổng xóa Web MVC vẫn
  đóng sau vòng 23 trong mọi trường hợp; chỉ xét xóa sau khi đủ
  112 mục PASS live, đủ 100 vòng review thật và parent kiểm
  chứng xong.

## Cập nhật vòng 24: PASS live giữ nguyên 88/112, kiểm tra trực tiếp lại LC-090 đến LC-094, nhóm phân trang, lưới chẩn đoán và đợt L7

- Nền vòng 24 là `fe5f4c6db` trên `V2.2`, branch
  `dot-r24-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu và
  guard kiểm thử tài liệu. Bảng 112 mục và tiêu chí riêng từng
  mục giữ nguyên.
- Trạng thái trực tiếp đầu vòng 24, ghi đúng trạng thái được
  giao: PASS-code **112/112**, PASS live **88/112** giữ nguyên
  như đầu vòng 23. Nền này đã gồm đủ sáu slice vòng 23 đã hợp
  nhất (S1 sửa lưới chứng hậu Đông y, S2 premium ocean, S3 tiếp
  cận, S4 guard kiểu chặt, S5 dấu tiếng Việt, S6 tài liệu);
  slice tài liệu không tự nâng PASS cho bất kỳ mục nào và sửa mã
  vòng 23 không tự nâng PASS live.
- Kế hoạch vòng 24 gồm bốn nhóm nêu tên: kiểm tra trực tiếp lại
  năm mục LC-090 đến LC-094 thuộc họ chứng hậu Đông y
  (`SysTCMSyndrome`) sau sửa vòng 23; kiểm tra trực tiếp năm mục
  phân trang phía trình duyệt (clientPaging) LC-067, LC-075,
  LC-077, LC-080 và LC-082; kiểm tra trực tiếp ba mục lưới chẩn
  đoán (`SysDiagnosis`) LC-070, LC-071 và LC-072; và kiểm tra
  trực tiếp đợt L7 đủ mười ba mục LC-100 đến LC-112 thuộc họ
  phục hồi chức năng.
- Trần PASS live không suy tổng: bốn nhóm kế hoạch nêu tên tổng
  cộng hai mươi sáu lượt mục, trong khi PASS live 88/112 chỉ còn
  hai mươi bốn chỗ chưa đạt trên mẫu số 112, nên không cộng máy
  móc thành trần theo phạm vi. Trần tuyệt đối không vượt
  **112/112**; trần theo phạm vi chỉ xác định sau khi parent đối
  chiếu từng mục nêu tên với sổ PASS live hiện tại. Không tự suy
  tổng số mục PARTIAL hay tổng số mục chưa kiểm tra trực tiếp.
  Đạt hết các mục thật sự chưa PASS trong kế hoạch thì PASS live
  tăng đúng bằng số mục đạt thật chưa được tính trước đó sau khi
  parent kiểm chứng; các mục PARTIAL còn lại ngoài phạm vi vòng
  24 và mọi mục trong kế hoạch không đạt giữ nguyên PARTIAL hoặc
  chưa kiểm tra trực tiếp kèm khuyết điểm nêu tên.
- Các mục nêu tên chỉ xét nâng trạng thái khi có bằng chứng kiểm
  tra trực tiếp của chính từng mục và parent kiểm chứng xong;
  năm mục LC-090 đến LC-094 phải kiểm tra trực tiếp lại sau sửa,
  không nâng theo kết quả các mục còn lại.
- Điều kiện chạy giữ nguyên giao thức đã chốt: chỉ dựng và chạy
  khi qua cổng bộ nhớ (heap1536, bộ nhớ khả dụng tối thiểu
  1400MB, một bản dựng tại một thời điểm), đăng nhập tối đa một
  lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
  khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
  sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
  rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
  tại và không đệm khoảng trắng vào mã thật. Bằng chứng từng mục
  gồm thời gian, route, mã HTTP, ảnh máy tính và điện thoại sau
  đăng nhập, số lần ghi, giao diện xanh nước biển và trắng,
  tiếng Việt đủ dấu và phiên không hết hạn sớm. Chưa qua cổng
  thì ghi rõ bị chặn bộ nhớ và hoãn đợt, không lấy ảnh hay bằng
  chứng cũ thay thế.
- Bối cảnh portal đầu tiên web-base-hosp: ma trận **461/461
  mục**, pilot demo **99 PASS + 1 PASS\* + 0 FAIL**, demo tối
  30/12 đã PASS sát giờ, giao diện xanh nước biển (ocean) vẫn chờ
  user duyệt nên chưa coi là nghiệm thu xong; kết quả đó không
  thay thế bằng chứng kiểm tra trực tiếp của web-base-web.
- Danh mục kiểm thử: số file thật tại nền `fe5f4c6db` là **277
  file** `tests/unit/*.test.ts`, guard vòng 24 khóa mức tối
  thiểu 278 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.
- Chỉ đề nghị nâng từng mục khi bằng chứng của chính mục đó đủ
  năm điều kiện ở mục tiêu chí nâng trạng thái, parent kiểm
  chứng xong mới ghi PASS live chính thức. Cổng xóa Web MVC vẫn
  đóng sau vòng 24 trong mọi trường hợp; chỉ xét xóa sau khi đủ
  112 mục PASS live, đủ 100 vòng review thật và parent kiểm
  chứng xong.

## Cập nhật vòng 25: PASS-code 112/112, PASS live 112/112, residual nêu tên, cổng xóa Web MVC chưa mở

- Nền vòng 25 là `6bd1c3c86` trên `V2.2`, branch
  `dot-r25-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu và
  guard kiểm thử tài liệu. Bảng 112 mục và tiêu chí riêng từng
  mục giữ nguyên.
- Trạng thái thật đầu vòng 25, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Sổ vòng 24 chốt
  PASS live 108/112 với bốn mục PARTIAL cuối thuộc họ chứng hậu
  Đông y; slice tài liệu này không tự nâng mục nào và không tự
  suy bằng chứng kiểm tra trực tiếp, parent kiểm chứng bằng
  chứng của từng mục trước khi chốt chính thức.
- Residual thứ nhất: LC-019 là **PASS\***, thăm dò tự-cha còn
  nợ, không tính là PASS trọn vẹn và không trình bày là đã đóng.
- Residual thứ hai: hợp đồng phân trang tầng API còn ghi nhận,
  chưa đóng.
- Residual thứ ba: cột `Name` kiểu `varchar` theo bảng mã GBK
  làm mất dấu tiếng Việt khi lưu tên; chuyển cột sang `nvarchar`
  là migration chờ môi trường production, chưa tự làm trong các
  vòng này.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật. Bằng chứng từng mục gồm thời gian, route, mã HTTP, ảnh
  máy tính và điện thoại sau đăng nhập, số lần ghi, giao diện
  xanh nước biển và trắng, tiếng Việt đủ dấu và phiên không hết
  hạn sớm.
- Bối cảnh portal đầu tiên web-base-hosp: ma trận **461/461
  mục**, pilot demo **99 PASS + 1 PASS\* + 0 FAIL**, demo tối
  30/12 đã PASS sát giờ, giao diện xanh nước biển (ocean) vẫn chờ
  user duyệt nên chưa coi là nghiệm thu xong; kết quả đó không
  thay thế bằng chứng kiểm tra trực tiếp của web-base-web.
- Danh mục kiểm thử: số file thật tại nền `6bd1c3c86` là **283
  file** `tests/unit/*.test.ts`, guard vòng 25 khóa mức tối
  thiểu 284 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 26: PASS-code 112/112, PASS live 112/112, residual nêu tên, cổng xóa Web MVC chưa mở

- Nền vòng 26 là `8ff05d67d` trên `V2.2`, branch
  `dot-r26-baseweb-s6b-docs`, slice S6b thay slice S6 gốc bị
  chặn ở khâu thực thi và chỉ cập nhật tài liệu cùng guard kiểm
  thử tài liệu; cây slice gốc giữ nguyên không đụng. Bảng 112
  mục và tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 26, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Residual thứ nhất: LC-019 là **PASS\***, residual còn nợ,
  không tính là PASS trọn vẹn và không trình bày là đã đóng.
- Residual thứ hai: hợp đồng phân trang tầng API còn ghi nhận,
  chưa đóng.
- Residual thứ ba: cột `Name` kiểu `varchar` theo bảng mã GBK
  làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` chờ môi trường production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 25, vòng 26 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `8ff05d67d` là **289
  file** `tests/unit/*.test.ts`, guard vòng 26 khóa mức tối
  thiểu 290 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 27: PASS-code 112/112, PASS live 112/112, LC-019 giao diện đã đóng, cổng xóa Web MVC chưa mở

- Nền vòng 27 là `88bd8c97c` trên `V2.2`, branch
  `dot-r27-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu cùng
  guard kiểm thử tài liệu và dọn worktree vòng 26 đã hợp nhất,
  sạch. Bảng 112 mục và tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 27, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Residual thứ nhất: LC-019 giao diện đã đóng,
  defect backend tự-cha đang sửa ở slice S1 vòng 27; không
  trình bày defect backend là đã đóng trước khi slice S1 xong
  và được kiểm chứng.
- Residual thứ hai: cột `Name` kiểu `varchar` theo bảng mã GBK
  làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 26, vòng 27 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `88bd8c97c` là **295
  file** `tests/unit/*.test.ts`, guard vòng 27 khóa mức tối
  thiểu 296 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 28: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở

- Nền vòng 28 là `900269683` trên `V2.2`, branch
  `dot-r28-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu cùng
  guard kiểm thử tài liệu và dọn worktree vòng 27 đã hợp nhất,
  sạch. Bảng 112 mục và tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 28, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Residual thứ nhất: LC-019 giao diện đã đóng từ vòng 27, sửa
  defect backend tự-cha của slice S1 vòng 27 đã hợp nhất vào
  nền; chờ kiểm chứng trực tiếp lại ở vòng 28, không trình bày
  là đã đóng ở tầng live trước khi có bằng chứng.
- Residual thứ hai: cột `Name` kiểu `varchar` theo bảng mã GBK
  làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 27, vòng 28 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `900269683` là **300
  file** `tests/unit/*.test.ts`, guard vòng 28 khóa mức tối
  thiểu 301 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 29: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở

- Nền vòng 29 là `3886acac5` trên `V2.2`, branch
  `dot-r29-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu cùng
  guard kiểm thử tài liệu và dọn worktree vòng 28 đã hợp nhất,
  sạch. Bảng 112 mục và tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 29, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Residual thứ nhất: LC-019 đã đóng ở tầng live nhờ bằng chứng
  trực tiếp của slice S1 vòng 28 (guard chặn tự-cha và chu
  trình trên API đang chạy cho cả ba cây, hành vi hợp lệ không
  phá, dữ liệu không đổi sau lần bị chặn); residual phụ giữ
  nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao dịch
  khóa, Organize mới chặn tự-cha ở controller và các cây ngoài
  ba cây được giao chưa áp guard.
- Residual thứ hai: cột `Name` kiểu `varchar` theo bảng mã GBK
  làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 28, vòng 29 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `3886acac5` là **306
  file** `tests/unit/*.test.ts`, guard vòng 29 khóa mức tối
  thiểu 307 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 30: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở

- Nền vòng 30 là `1983409d3` trên `V2.2`, branch
  `dot-r30-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu cùng
  guard kiểm thử tài liệu và dọn worktree đã hợp nhất, sạch.
  Bảng 112 mục và tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 30, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Việc kiểm tra trực tiếp của web-checker vòng này: thăm dò
  CSRF và chụp ảnh liên kết đổi mật khẩu trên web thật. Slice
  tài liệu không tự thực hiện hai việc này và không ghi kết quả
  thay web-checker.
- Residual LC-019: đã đóng ở tầng live từ vòng 28; residual phụ
  giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao
  dịch khóa, Organize mới chặn tự-cha ở controller và các cây
  ngoài ba cây được giao chưa áp guard.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 29, vòng 30 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `1983409d3` là **312
  file** `tests/unit/*.test.ts`, guard vòng 30 khóa mức tối
  thiểu 313 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 31: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở

- Nền vòng 31 là `585ab8888` trên `V2.2`, branch
  `dot-r31-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu cùng
  guard kiểm thử tài liệu và dọn worktree đã hợp nhất, sạch.
  Bảng 112 mục và tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 31, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Residual LC-019: đã đóng ở tầng live từ vòng 28; residual phụ
  giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao
  dịch khóa, Organize mới chặn tự-cha ở controller và các cây
  ngoài ba cây được giao chưa áp guard.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 30, vòng 31 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `585ab8888` là **318
  file** `tests/unit/*.test.ts`, guard vòng 31 khóa mức tối
  thiểu 319 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 32: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở

- Nền vòng 32 là `1724b0198` trên `V2.2`, branch
  `dot-r32-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu cùng
  guard kiểm thử tài liệu và dọn worktree đã hợp nhất, sạch.
  Bảng 112 mục và tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 32, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Residual LC-019: đã đóng ở tầng live từ vòng 28; residual phụ
  giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao
  dịch khóa, Organize mới chặn tự-cha ở controller và các cây
  ngoài ba cây được giao chưa áp guard.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 31, vòng 32 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `1724b0198` là **324
  file** `tests/unit/*.test.ts`, guard vòng 32 khóa mức tối
  thiểu 325 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 33: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở

- Nền vòng 33 là `da3790666` trên `V2.2`, branch
  `dot-r33-baseweb-s6-docs`, slice S6 chỉ cập nhật tài liệu cùng
  guard kiểm thử tài liệu và dọn worktree đã hợp nhất, sạch.
  Bảng 112 mục và tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 33, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Residual LC-019: đã đóng ở tầng live từ vòng 28; residual phụ
  giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao
  dịch khóa, Organize mới chặn tự-cha ở controller và các cây
  ngoài ba cây được giao chưa áp guard.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 32, vòng 33 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `da3790666` là **330
  file** `tests/unit/*.test.ts`, guard vòng 33 khóa mức tối
  thiểu 331 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 34: PASS-code 112/112, PASS live 112/112, cổng xóa Web MVC chưa mở

- Nền vòng 34 là `efeccfbee` trên `V2.2`, branch
  `dot-r34-baseweb-s6b-docs`, slice S6b chỉ cập nhật tài liệu
  cùng guard kiểm thử tài liệu và dọn sáu worktree vòng 33 đã
  hợp nhất, sạch. Slice S6 gốc bị chặn thực thi tại worktree
  `wt-r34-s6` được giữ nguyên, không đụng vào. Bảng 112 mục và
  tiêu chí riêng từng mục giữ nguyên.
- Trạng thái thật đầu vòng 34, ghi đúng trạng thái được giao:
  PASS-code **112/112**, PASS live **112/112**. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp, parent kiểm chứng bằng chứng của từng mục trước
  khi chốt chính thức.
- Residual LC-019: đã đóng ở tầng live từ vòng 28; residual phụ
  giữ nguyên gồm hai lần sửa đồng thời chéo nhau chưa có giao
  dịch khóa, Organize mới chặn tự-cha ở controller và các cây
  ngoài ba cây được giao chưa áp guard.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 33, vòng 34 là vòng review tiếp theo hướng tới mục tiêu
  100 vòng review thật, mỗi vòng là lượt kiểm tra thật và không
  đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ **100 vòng** và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `efeccfbee` là **336
  file** `tests/unit/*.test.ts`, guard vòng 34 khóa mức tối
  thiểu 337 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 35: mẫu 3, review 35/100, ma trận 112/112 mục giữ nguyên, cổng xóa Web MVC chưa mở

- Nền vòng 35 là `cf14fefbf` trên `V2.2`, branch
  `dot-r35-baseweb-s6b-docs`, slice S6b chỉ cập nhật tài liệu
  cùng guard kiểm thử tài liệu. Slice S6 gốc bị chặn thực thi
  tại worktree `lmsoft_openhis-r35s6` được giữ nguyên, không
  đụng vào; không đụng cây HO71. Bảng 112 mục và tiêu chí riêng
  từng mục giữ nguyên. Chi tiết tại `docs/round35-mau3.md`.
- Quyết định mẫu 3 của user là hướng giao diện bắt buộc của
  vòng 35: thanh trên màu xanh biển đậm `#003087`, menu ngang,
  không sidebar, tổng thể trắng trong và nghiêm túc, nội dung
  full màn hình không gom giữa, cấm gradient và cấm thẻ nhiều
  màu. Phạm vi 6 slice vòng 35: S1 khung giao diện (shell), S2
  đăng nhập và trang chủ, S3 bảng dữ liệu, S4 thành phần dùng
  chung, S5 rà soát đối chiếu, S6b tài liệu.
- Trạng thái thật đầu vòng 35: ma trận giữ nguyên **112/112
  mục** trên mẫu số hiệu lực 112 mục, PASS-code **112/112**,
  PASS live **112/112** theo trạng thái đã ghi ở vòng 34. Slice
  tài liệu này không tự nâng mục nào và không tự suy bằng chứng
  kiểm tra trực tiếp, parent kiểm chứng bằng chứng của từng mục
  trước khi chốt chính thức.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production, không tự làm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 34, vòng 35 là vòng review **35/100** tiếp theo hướng
  tới mục tiêu 100 vòng review thật, mỗi vòng là lượt kiểm tra
  thật và không đếm hình thức; số vòng review thật chưa đủ 100
  vòng.
- Cổng xóa Web MVC **chưa mở** dù ma trận ghi 112/112 mục, vì
  số vòng review thật chưa đủ **100 vòng** (mới tới vòng 35) và
  parent chưa kiểm chứng xong để phê duyệt xóa. Không slice nào
  tự xóa Web MVC; chỉ xét xóa khi đủ 100 vòng review thật,
  parent kiểm chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `cf14fefbf` là **342
  file** `tests/unit/*.test.ts`, guard vòng 35 khóa mức tối
  thiểu 343 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 36: mẫu 3 đã chốt, review 36/100, ma trận 112/112 mục PASS live, cổng xóa Web MVC chưa mở

- Nền vòng 36 là `979184064` trên `V2.2`, branch
  `dot-r36-baseweb-s6-docs`, worktree riêng
  `~/workspace/wt-r36-s6`, slice S6 chỉ cập nhật tài liệu cùng
  guard kiểm thử tài liệu; không đụng cây HO71. Bảng 112 mục và
  tiêu chí riêng từng mục giữ nguyên. Chi tiết tại
  `docs/round36-s6-workflow.md`.
- Mẫu 3 đã chốt là hướng giao diện bắt buộc, nghiên cứu tham
  chiếu NHS/TrakCare: thanh trên màu xanh biển đậm `#003087`,
  menu ngang, không sidebar, tổng thể trắng trong và nghiêm túc,
  nội dung full màn hình không gom giữa, cấm gradient và cấm thẻ
  nhiều màu. Slice tài liệu này không tự tuyên bố kết quả giao
  diện vòng 36 chưa kiểm.
- Tách bạch số mục với số vòng: **112/112 mục** PASS live là số
  mục trên mẫu số hiệu lực 112 mục theo trạng thái đã ghi ở vòng
  34, giữ nguyên qua vòng 35; **36/100** là số vòng review thật
  hướng tới 100 vòng. Hai số không thay thế nhau. Slice tài liệu
  này không tự nâng mục nào và không tự suy bằng chứng kiểm tra
  trực tiếp vòng 36, parent kiểm chứng bằng chứng của từng mục
  trước khi chốt chính thức.
- Residual còn lại: cột `Name` kiểu `varchar` theo bảng mã GBK
  làm mất dấu tiếng Việt khi lưu tên, migration `nvarchar` cho
  môi trường production chờ quyết định migration production,
  không tự làm; residual phụ LC-019 gồm hai lần sửa đồng thời
  chéo nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở
  controller và các cây ngoài ba cây được giao chưa áp guard; 18
  mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 36 chưa chạy
  trong slice tài liệu này, không bịa kết quả chưa kiểm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 35, vòng 36 là vòng review **36/100** tiếp theo hướng tới
  mục tiêu 100 vòng review thật, mỗi vòng là lượt kiểm tra thật
  và không đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù ma trận ghi 112/112 mục PASS
  live, vì số vòng review thật chưa đủ **100 vòng** (mới tới
  vòng 36, tức 36/100) và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (heap1536, bộ nhớ
  khả dụng tối thiểu 1400MB, một bản dựng tại một thời điểm),
  đăng nhập tối đa một lần với giá trị băm đã kiểm tra, thăm dò
  không hợp lệ trước khi lưu cho 0 lần ghi (bỏ tích hộp kiểm
  trạng thái đang tích sẵn trước khi bấm lưu), ghi duy nhất trên
  hàng giả đánh dấu rõ rồi khôi phục và dọn sạch, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật.
- Danh mục kiểm thử: số file thật tại nền `979184064` là **348
  file** `tests/unit/*.test.ts`, guard vòng 36 khóa mức tối
  thiểu 349 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 38: mẫu 3 full màn hình, manifest/icon `#003087`, review 38/100, ma trận 112/112 mục PASS live, cổng xóa Web MVC chưa mở

Vòng 38 mở từ `99c1cb015` trên `V2.2`, branch tài liệu
`dot-r38-baseweb-s5-docs`, worktree riêng `../wt-r38-s5`. Slice
S5 chỉ sửa tài liệu trong `docs/**` cộng một guard kiểm thử tài
liệu; không sửa mã nguồn sản phẩm, không đăng nhập, không tự
nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC
và không đụng cây HO71. Bảng 112 mục giữ nguyên; mục cập nhật
này không tự nâng mục nào và không bịa kết quả chưa kiểm.

- Giao diện mẫu 3 đã chốt giữ nguyên làm tiêu chí: thanh trên
  xanh biển đậm `#003087`, menu ngang, không sidebar, trắng
  trong và nghiêm túc, nội dung full màn hình không gom giữa,
  cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare.
  Kiểm chứng trực tiếp vòng 38 chưa chạy trong slice tài liệu
  này, chờ lượt kiểm tra trực tiếp của parent.
- Manifest/icon: mục tiêu đồng bộ manifest/icon về `#003087` ở
  slice S2 vòng 38 để khớp thanh trên mẫu 3; tại nền `99c1cb015`
  `theme_color` trong manifest và nền biểu tượng vẫn là màu cũ
  `#073B5C`, slice S5 không tự tuyên bố đã đồng bộ xong, parent
  kiểm chứng slice S2 sau khi hợp nhất.
- Dọn worktree: parent đã dọn 41 worktree đã hợp nhất, giải
  phóng khoảng 11GB dung lượng đĩa trước vòng 38; worktree chưa
  hợp nhất, worktree còn thay đổi chưa commit và cây HO71 giữ
  nguyên, slice S5 không tự dọn thêm.
- Ma trận giữ nguyên **112/112 mục** PASS live trên mẫu số hiệu
  lực 112 mục (PASS-code **112/112**, PASS live **112/112** theo
  trạng thái đã ghi ở vòng 34, giữ nguyên qua vòng 35, 36, 37);
  số mục này tách bạch với số vòng review 38/100, hai số không
  thay thế nhau.
- Residual còn lại giữ nguyên: cột `Name` kiểu `varchar` theo
  bảng mã GBK mất dấu tiếng Việt, migration `nvarchar` cho môi
  trường production chờ quyết định migration production, không
  tự làm; residual phụ LC-019 gồm hai lần sửa đồng thời chéo
  nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở
  controller và các cây ngoài ba cây được giao chưa áp guard; 18
  mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 38 chưa chạy
  trong slice tài liệu này, không bịa kết quả chưa kiểm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 37, vòng 38 là vòng review **38/100** tiếp theo hướng tới
  mục tiêu 100 vòng review thật, mỗi vòng là lượt kiểm tra thật
  và không đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù ma trận ghi 112/112 mục PASS
  live, vì số vòng review thật chưa đủ **100 vòng** (mới tới
  vòng 38, tức 38/100) và parent chưa kiểm chứng xong để phê
  duyệt xóa. Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ
  100 vòng review thật, parent kiểm chứng xong và phê duyệt rõ
  ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
  heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
  một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
  lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
  khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
  sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
  rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
  tại và không đệm khoảng trắng vào mã thật.
- Danh mục kiểm thử: số file thật tại nền `99c1cb015` là **359
  file** `tests/unit/*.test.ts`, guard vòng 38 khóa mức tối
  thiểu 360 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 39 (slice 6, branch `dot-r39-baseweb-s6-docs`, từ V2.2 `2ba303b0a`)

Vòng 39 mở từ `2ba303b0a` trên `V2.2`, branch tài liệu
`dot-r39-baseweb-s6-docs`, worktree riêng `../wt-r39-s6`. Slice
6 chỉ sửa tài liệu trong `docs/**` cộng một guard kiểm thử tài
liệu; không sửa mã nguồn sản phẩm, không đăng nhập, không tự
nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC
và không đụng cây HO71. Bảng 112 mục giữ nguyên; mục cập nhật
này không tự nâng mục nào và không bịa kết quả chưa kiểm.

- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục (PASS-code **112/112**, PASS live
  **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 38);
  số mục này tách bạch với số vòng review 39/100, hai số không
  thay thế nhau.
- Giao diện mẫu 3 đã chốt giữ nguyên làm tiêu chí: thanh trên
  xanh biển đậm `#003087`, menu ngang, không sidebar, trắng
  trong và nghiêm túc, nội dung full màn hình không gom giữa,
  cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare.
  Kiểm chứng trực tiếp vòng 39 chưa chạy trong slice tài liệu
  này, chờ lượt kiểm tra trực tiếp của parent.
- Gradient legacy: tại nền `2ba303b0a` còn **15 dòng**
  `linear-gradient`/`radial-gradient` và **19 dòng** biến
  `--his-gradient` trong `src/app/globals.css`, trái tiêu chí
  cấm gradient của mẫu 3; đang xóa ở slice 1 vòng 39, slice 6
  không tự tuyên bố đã xóa xong, parent kiểm chứng slice 1 sau
  khi hợp nhất.
- Manifest/icon: đã đồng bộ `#003087` tại nền `2ba303b0a` vì
  slice S2 vòng 38 đã hợp nhất; ghi nhận vòng 38 về màu cũ
  `#073B5C` chờ đồng bộ đã lệch so với code thật, mục vòng 39
  này ghi lại đúng trạng thái hiện hành.
- Residual còn lại giữ nguyên: cột `Name` kiểu `varchar` theo
  bảng mã GBK mất dấu tiếng Việt, migration `nvarchar` cho môi
  trường production chờ quyết định migration production, không
  tự làm; residual phụ LC-019 gồm hai lần sửa đồng thời chéo
  nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở
  controller và các cây ngoài ba cây được giao chưa áp guard;
  gradient legacy đang xóa ở slice 1 chưa kiểm chứng kết quả;
  18 mục BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn
  ngoài mẫu số hiệu lực; kiểm chứng trực tiếp vòng 39 chưa chạy
  trong slice tài liệu này, không bịa kết quả chưa kiểm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 38, vòng 39 là vòng review **39/100** tiếp theo hướng tới
  mục tiêu 100 vòng review thật, mỗi vòng là lượt kiểm tra thật
  và không đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, vì số vòng review thật chưa đủ **100 vòng**
  (mới tới vòng 39, tức 39/100) và parent chưa kiểm chứng xong
  để phê duyệt xóa. Web MVC gốc chưa xóa, thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền.
  Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ 100 vòng
  review thật, parent kiểm chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
  heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
  một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
  lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
  khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
  sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
  rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
  tại và không đệm khoảng trắng vào mã thật.
- Danh mục kiểm thử: số file thật tại nền `2ba303b0a` là **361
  file** `tests/unit/*.test.ts`, guard vòng 39 khóa mức tối
  thiểu 362 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 40 (slice 6, branch `dot-r40-baseweb-s6-docs`, từ V2.2 `17e1df18e`)

Vòng 40 mở từ `17e1df18e` trên `V2.2`, branch tài liệu
`dot-r40-baseweb-s6-docs`, worktree riêng `../wt-r40-s6`. Slice
6 chỉ sửa tài liệu trong `docs/**` cộng một guard kiểm thử tài
liệu; không sửa mã nguồn sản phẩm, không đăng nhập, không tự
nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web MVC
và không đụng cây HO71. Bảng 112 mục giữ nguyên; mục cập nhật
này không tự nâng mục nào và không bịa kết quả chưa kiểm.

- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục (PASS-code **112/112**, PASS live
  **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 39);
  số mục này tách bạch với số vòng review 40/100, hai số không
  thay thế nhau.
- Giao diện mẫu 3 đã chốt giữ nguyên làm tiêu chí: thanh trên
  xanh biển đậm `#003087`, menu ngang, không sidebar, trắng
  trong và nghiêm túc, nội dung full màn hình không gom giữa,
  cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare.
  Kiểm chứng trực tiếp vòng 40 chưa chạy trong slice tài liệu
  này.
- Token xám mẫu 3 tại nền `17e1df18e` trong
  `src/app/globals.css`: `--his-mau3-bg` `#f0f4f5`,
  `--his-mau3-header-grey` `#e8edee`, `--his-mau3-border`
  `#d8dde0`, `--his-mau3-control-border` `#768692`,
  `--his-mau3-muted` `#4c6272`, `--his-mau3-text` `#212b32`,
  bề mặt trắng `#ffffff` và một màu xanh `#003087` duy nhất làm
  nhấn. Trắng và xám chiếm đa số diện tích, đúng tiêu chí trắng
  trong và nghiêm túc của mẫu 3.
- Gradient legacy đã hết hàm chuyển màu tại nền: **0 dòng**
  `linear-gradient`/`radial-gradient` trong `globals.css`; tên
  biến `--his-gradient` còn **19 dòng** nhưng giá trị phẳng một
  màu mẫu 3, residual chỉ là đổi tên biến ở slice mã nguồn sau.
- Tiếng Việt trong tài liệu: rà 117 file `docs` tại nền cho
  thấy không cụm thiếu dấu thật và không ký tự CJK, nên vòng 40
  không sửa dấu ở tài liệu cũ; nội dung mới đủ dấu và guard vòng
  40 khóa lại.
- Residual còn lại giữ nguyên: cột `Name` kiểu `varchar` theo
  bảng mã GBK mất dấu tiếng Việt, migration `nvarchar` cho môi
  trường production chờ quyết định migration production, không
  tự làm; residual phụ LC-019 gồm hai lần sửa đồng thời chéo
  nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở
  controller và các cây ngoài ba cây được giao chưa áp guard;
  tên biến `--his-gradient` phẳng một màu chờ đổi tên; 18 mục
  BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` vẫn ngoài
  mẫu số hiệu lực; kiểm chứng trực tiếp vòng 40 chưa chạy trong
  slice tài liệu này, không bịa kết quả chưa kiểm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 39, vòng 40 là vòng review **40/100** tiếp theo hướng tới
  mục tiêu 100 vòng review thật, mỗi vòng là lượt kiểm tra thật
  và không đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, vì số vòng review thật chưa đủ **100 vòng**
  (mới tới vòng 40, tức 40/100) và parent chưa kiểm chứng xong
  để phê duyệt xóa. Web MVC gốc chưa xóa, thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền.
  Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ 100 vòng
  review thật, parent kiểm chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
  heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
  một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
  lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
  khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
  sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
  rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
  tại và không đệm khoảng trắng vào mã thật.
- Danh mục kiểm thử: số file thật tại nền `17e1df18e` là **367
  file** `tests/unit/*.test.ts`, guard vòng 40 khóa mức tối
  thiểu 368 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.

## Cập nhật vòng 41 (slice 6, branch `dot-r41-baseweb-s6-docs`, từ V2.2 `155bde540`)

Vòng 41 mở từ `155bde540` trên `V2.2`, branch tài liệu
`dot-r41-baseweb-s6-docs`, worktree riêng `../wt-r41-s6`. Slice
6 chỉ sửa tài liệu trong `docs/**` cộng một guard kiểm thử tài
liệu; không sửa mã nguồn sản phẩm, không sửa
`src/app/globals.css`, không đăng nhập, không tự nâng PASS,
không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và không
đụng cây HO71. Bảng 112 mục giữ nguyên; mục cập nhật này không
tự nâng mục nào và không bịa kết quả chưa kiểm.

- Ma trận giữ nguyên **112/112 mục** PASS live từ vòng 24 trên
  mẫu số hiệu lực 112 mục (PASS-code **112/112**, PASS live
  **112/112** từ vòng 24, giữ nguyên qua vòng 25 tới vòng 40);
  số mục này tách bạch với số vòng review 41/100, hai số không
  thay thế nhau.
- Đỏ nền đo thật của controller tại `155bde540`: **12 tệp / 19
  test đỏ, 2742 pass**, tổng 2761 test đã đo. Trong đó
  11 guard CSS / 18 test đỏ sau gộp `:root` vòng 40 S3b gồm
  `round36-s3` ×3, `round38-s6` ×1, `round39-s1` ×2,
  `dot3391` ×3, `dot3380` ×1, `dot-r17-s4` ×1, `dot3410` ×1,
  `dot3412` ×1, `dot3398` ×1, `dot3422` ×3 và `round39-s2` ×1
  (`LogoutButton` `bg-red-50`); cộng `round19-s4` CJK stale ×1
  thành đúng 19 test đỏ trên 12 tệp. Đây là số đo đầu vòng,
  chưa có bằng chứng đã xanh trong slice 6.
- Phân công vòng 41 không chồng chéo: S1 phụ trách
  `round36-s3` ×3 + `round38-s6` ×1 + `round39-s1` ×2
  (6 test đỏ); S2 phụ trách `dot3391` ×3 + `dot3380` ×1 +
  `dot-r17-s4` ×1 (5 test đỏ); S3 phụ trách `dot3410` ×1 +
  `dot3412` ×1 + `dot3398` ×1 (3 test đỏ); S4 phụ trách
  `dot3422` ×3 + `round39-s2` ×1 (4 test đỏ), sửa nguồn
  `LogoutButton` `bg-red-50` thành `bg-white`; S5 phụ trách
  `round19-s4` CJK stale ×1 (1 test đỏ) và siết typed một họ
  `src/lib`; S6 làm tài liệu vòng 41 và guard tài liệu;
  web-checker chạy form probe thăm dò không hợp lệ trước khi
  lưu, POST ghi 0, kiểm cả desktop và mobile trên web thật.
  Cộng S1–S5: 6 + 5 + 3 + 4 + 1 bằng đúng 19 test đỏ. Nguyên
  tắc sửa guard: khớp cấu trúc `:root` đã gộp, giữ ý nghĩa bảo
  vệ, không nới lỏng để lấy xanh, không giấu CJK thật.
- Giao diện mẫu 3 đã chốt giữ nguyên làm tiêu chí: thanh trên
  xanh biển đậm `#003087`, menu ngang, không sidebar, trắng
  trong và nghiêm túc, nội dung full màn hình không gom giữa,
  cấm gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare.
  Kiểm chứng trực tiếp vòng 41 chưa chạy trong slice tài liệu
  này.
- Residual còn lại giữ nguyên: đỏ nền **12 tệp / 19 test đỏ,
  2742 pass** chờ S1–S5 sửa và parent kiểm chứng; cột `Name`
  kiểu `varchar` theo bảng mã GBK mất dấu tiếng Việt, migration
  `nvarchar` cho môi trường production chờ quyết định migration
  production, không tự làm; residual phụ LC-019 gồm hai lần sửa
  đồng thời chéo nhau chưa có giao dịch khóa, Organize mới chặn
  tự-cha ở controller và các cây ngoài ba cây được giao chưa áp
  guard; 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn ngoài mẫu số hiệu lực; form probe
  của web-checker và kiểm chứng trực tiếp vòng 41 chưa chạy
  trong slice tài liệu này, không bịa kết quả chưa kiểm.
- Sổ vòng review hướng cổng xóa Web MVC: các vòng đã chạy tới
  vòng 40, vòng 41 là vòng review **41/100** tiếp theo hướng tới
  mục tiêu 100 vòng review thật, mỗi vòng là lượt kiểm tra thật
  và không đếm hình thức; số vòng review thật chưa đủ 100 vòng.
- Cổng xóa Web MVC **chưa mở** dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, vì số vòng review thật chưa đủ **100 vòng**
  (mới tới vòng 41, tức 41/100) và parent chưa kiểm chứng xong
  để phê duyệt xóa. Web MVC gốc chưa xóa, thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại nền.
  Không slice nào tự xóa Web MVC; chỉ xét xóa khi đủ 100 vòng
  review thật, parent kiểm chứng xong và phê duyệt rõ ràng.
- Điều kiện chạy kiểm tra trực tiếp giữ nguyên giao thức đã
  chốt: chỉ dựng và chạy khi qua cổng bộ nhớ (RAM gate:
  heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một bản dựng tại
  một thời điểm, không ép dựng dưới cổng), đăng nhập tối đa một
  lần với giá trị băm đã kiểm tra, thăm dò không hợp lệ trước
  khi lưu cho 0 lần ghi (bỏ tích hộp kiểm trạng thái đang tích
  sẵn trước khi bấm lưu), ghi duy nhất trên hàng giả đánh dấu rõ
  rồi khôi phục và dọn sạch, mã thăm dò phải thật sự không tồn
  tại và không đệm khoảng trắng vào mã thật. Web-checker áp giao
  thức này cho form probe vòng 41, mục tiêu 0 lần ghi, kiểm cả
  desktop và mobile.
- Danh mục kiểm thử: số file thật tại nền `155bde540` là **373
  file** `tests/unit/*.test.ts`, guard vòng 41 khóa mức tối
  thiểu 374 file. Số kiểm thử tăng không tự nâng PASS live cho
  bất kỳ mục nào.
