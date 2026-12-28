# Chuẩn bị pilot live vòng 76–100 — web-base-hosp (dot-3066, slice 2)

> Trạng thái: **sẵn sàng chạy live, chưa chạy**. Slice này không đăng
> nhập, không build nặng, không POST; web-checker chạy sau rebuild
> (flock + cổng RAM 1400MB, heap 1536, không hạ cổng). Base
> V2.2 `2d92e0555`, nhánh `dot-3066-basehosp-pilot76-100-prep`.
> Không tính vòng nào là PASS live trước khi có bằng chứng live;
> sổ chính thức vẫn là `docs/pilot100-tracker.md`.

## 1. Kịch bản và script

Thư mục bằng chứng ngoài repo:
`hidden_files/verify-pilot-live-76-100/` gồm `driver.py` (25 vòng),
`preflight.py` (tĩnh, không mạng/đăng nhập/DB/POST), `build.sh`,
`run-live.sh`, `shots/`, `results.json` khi chạy.

Thứ tự web-checker chạy:

1. `APP_DIR=<cây đã merge> bash build.sh` — build dưới flock
   `heavy-gate.lock`, chờ RAM khả dụng từ 1400MB.
2. `APP_DIR=<cây đã merge> bash run-live.sh` — preflight tĩnh phải
   PASS trước; staging standalone cổng 3533 dưới flock
   `pilot-live.lock`; đúng **một lần** đăng nhập SSO demo qua
   `http://127.0.0.1:5208`, mật khẩu kiểm bằng `md5sum`, không in;
   sai một lần là dừng, không thử lại.
3. Lỗi vòng nào ghi FAIL vòng đó; sửa gốc rồi kiểm thử lại đúng
   vòng và ca kề cận, không hạ chuẩn, không đếm hình thức.

An toàn ghi: interlock chặn mọi POST/PUT/PATCH/DELETE từ giao diện
(trừ đăng nhập SSO và negotiate); probe ghi chỉ POST âm tính
`ZZFAKE-PILOT3066-KHONG-TON-TAI` thật sự không hợp lệ (tên rỗng,
trạng thái lạ, không hộp kiểm nào được tích, không đệm khoảng trắng
quanh mã thật) qua `/api/base`, phải bị chặn fail-closed; đếm dòng
trước/sau phải bằng nhau, gồm `NewtouchHIS_PDS.dbo.xt_yp_bmypxx`.
Không CRUD dương tính, không ghi dòng thật.

## 2. Phân bổ 25 vòng (ma trận chuẩn `pilot100-round --matrix`)

Tổng: 198 action đọc + 117 action ghi, 79 lượt trang, 43 tuyến BFF.
Trang đầu mỗi vòng chụp máy tính 1440×900 và điện thoại 390×844,
thu console; trang còn lại kiểm máy tính. Vòng 86–90 ma trận không
gán trang nên gán trang cùng họ (báo cáo/cấu hình toàn cục) và ghi
`page_fallback`. Trang động `[…]` thay mã ZZFAKE không tồn tại.

| Vòng | Họ | Nội dung chính |
|---:|---|---|
| 76–80 | Thanh toán, ủy quyền thuốc, giường/phòng/khu, từ điển | Quan hệ ủy quyền thuốc (`GetGridQx` theo `gh` ZZFAKE, chỉ đọc cây, tuyệt đối không submit cây tiền tích), ủy quyền thuốc, giường bệnh, phòng bệnh, khu bệnh, từ điển và loại từ điển |
| 81–85 | Hệ thống, thông báo | Báo cáo, cấu hình toàn cục, đăng ký truy cập, thư viện dùng chung, tư vấn/hội chẩn; BFF `/api/hosp/notice`, `/api/thong-bao` |
| 86–90 | Hệ thống | Cây báo cáo, xóa/dừng/bật báo cáo âm tính, cấu hình toàn cục âm tính (trang dự phòng cùng họ) |
| 91–99 | Hồi quy chéo lát 1–9/10 | Chạm lại toàn bề mặt theo lát: phiên/tổ chức/dược/thanh toán/hệ thống/phục hồi/sản phẩm/từ điển, kèm ca lỗi đã sửa thuộc lát |
| 100 | Quét cuối | Khách P6 quét mọi trang của 25 vòng (307 về đăng nhập kèm `next`, `no-store`, cắt `access_token`, ghi đè header giả, HEAD, POST khách không 307 giữ phương thức, BFF 401, tài sản exempt 200) trước đăng nhập + lát hồi quy 10/10 có phiên |

Tuyến BFF xác thực/ghi ở vòng 100 (`/api/auth/login`,
`/api/auth/logout`, `/api/auth/sso-adopt`,
`/api/auth/return-sso-home`, `/api/doi-mat-khau`,
`/api/legacy-redirect`, `/api/base`) chỉ kiểm tồn tại ở preflight,
không gọi live để tránh phá phiên hoặc ghi ngoài ZZFAKE; các tuyến
đọc còn lại gọi GET thật.

Lỗi 502 do bảng vendor vắng ở DB demo (đăng ký truy cập
`xt_accessregistor`, lưới BHYT/đối mã, `xt_sffl`, nông nghiệp) vẫn
là FAIL vòng, chỉ gắn nhãn `vendor_risk` để phân loại, không hạ
chuẩn PASS.

## 3. Kiểm thử lại vòng 53 (dot-3064) — chạy sau đăng nhập, trước vòng 76

- `SysMedicine_GetEmpowermentPharmacyDepartment` với khóa số không
  tồn tại phải trả 200 `ok` (trước đây 502 mất kết nối tới PDS.API
  cổng 5337 đang dừng; nay HOSP.API 5333 truy vấn chéo DB
  `xt_yp_bmypxx`), đối chứng `SysMedicine_GetAllYfbm` 200 `ok`.
- `SysMedicineUsage_DeleteForm` và `ProductUnit_DeleteForm` với
  khóa ZZFAKE phải trả **400** fail-closed (trước đây 502; lỗi
  nghiệp vụ 40004 nay ánh xạ 400), `ok` bằng false.
- `SysMedicine_SubmitEmpowermentPharmacyDepartment` âm tính ZZFAKE
  bị chặn fail-closed dưới 500; đếm `xt_yp_bmypxx` trước/sau bằng
  nhau.

## 4. Bằng chứng chuẩn bị (không phải bằng chứng live)

- Preflight tĩnh: PASS 156/156 (cú pháp driver, đủ vòng 76–100,
  đếm ma trận 198/117/79/43, action trong allowlist, trang/BFF tồn
  tại, interlock, một lần đăng nhập, retest 53, quét khách vòng 100
  trước đăng nhập).
- Test khóa `tests/unit/dot3066-basehosp-pilot76-100-prep.test.ts`
  khóa phân bổ vòng 76–100 và nội dung kiểm thử lại vòng 53.
- Chưa chạy: build, staging, đăng nhập, chụp màn hình, probe live.
  Kết luận live chờ web-checker sau rebuild.
