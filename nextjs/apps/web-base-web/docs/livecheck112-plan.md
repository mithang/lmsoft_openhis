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
  **0**, PASS trực tiếp (live) **0/112**, chưa live **112/112**. Slice
  này chỉ lập kế hoạch, không chạy live-check, không nâng mục nào lên
  PASS live và không mở cổng xóa Web MVC.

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

