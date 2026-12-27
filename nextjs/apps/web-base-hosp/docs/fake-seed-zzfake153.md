# FAKE-SEED ZZFAKE153 — A296/A426 (vòng 153 slice4, dot-2853)

Base V2.2 `65810994a`. Căn cứ: `decisions-vn-group34.md` mục 7
(ZZFAKE, script idempotent + dọn + đếm ZZFAKE = 0 trước go-live
production; promote ghi "PASS (fake-flow, chờ vendor/production
data thật)") + user 2026-12-26 (fake ở demo, production nhập thật).

## Quy trình 6 bước + senior tự approve

1. **Planning:** residual r152 slice6 ghi A296 "zt=1 502 Dzcf thiếu
   cột zt, 0 dòng" và A426 "lưới 502 vì xt_accessregistor vắng" —
   kiểm chứng read-only demo DB 2026-12-27 bác cả hai: bảng
   `xt_accessregistor` tồn tại, 1 dòng `ZZFAKE139`
   Lev=1/Period=3/zt='1' đúng miền gốc; `Dzcf_CFYP_output` đã có
   cột `zt`, 1 dòng `ZZFAKE139` zt='1' nhưng
   `listType='ZZFAKE139'` ngoài miền select gốc 101/102 nên lọc
   Loại thuốc không bao giờ trả dòng fake (cùng lớp D1 vòng 141).
   A403 ModuleButton/Form là IsRoot, không cùng họ vendor-seed —
   loại khỏi slice này. Nghiên cứu tiền lệ: seed ZZFAKE139 +
   D1/D2 sửa-giá-trị-fake (dot-2776/2788), validator BFF A296
   dot-2488/2517, Registor dot-2483/2592.
2. **Review (senior tự approve):** không sửa seed139 (khóa đếm
   10 INSERT/2 UPDATE của dot2766/2776/2788/2795 giữ nguyên),
   không nới validator/schema để nuốt giá trị fake sai miền.
   Bộ script riêng `seed/verify/cleanup-zzfake153.sql` hẹp đúng
   A296/A426: tạo bảng/cột chỉ khi vắng (dấu ZZFAKE153), sửa giá
   trị sai miền chỉ trên dòng `ZZFAKE%` đúng org demo, chỉ INSERT
   dòng ZZFAKE153 khi chưa có dòng fake nào (không nhân đôi lưới
   khi ZZFAKE139 đã có). Note trang A296 bỏ khẳng định stale
   "thiếu cột zt — chọn Tất cả", thay bằng residual thật: Đồng bộ
   YiBao ngoài portal, tra cứu dùng dữ liệu hiện có.
3. **Development:** 3 script trên + note trang
   `/du-lieu-co-ban/don-thuoc-dien-tu` + lock test
   `tests/unit/dot2853-basehosp-review153-fakeseed.test.ts`.
4. **Testing:** targeted vitest dot2853 + dot2517 (note) +
   dot2766/2776/2788 (seed139 không đổi) + eslint file chạm.
   Slice không chạy seed (web-checker có thể đang chạy; ưu tiên
   script chưa chạy), không login/build/deploy.
5. **Review:** A296/A426 chưa tự promote. Sau parent merge:
   chạy seed153 (kỳ vọng AFTER zzfake_rows=1,
   zzfake_101_zt1_rows=1, tổng 2 bảng không đổi nếu 139 đã có)
   → verify153 (A426 lev/period OK, A296 listType/zt OK, zt0
   fake count=0) → rebuild RAM-gated → web-check live
   desktop/mobile: A296 lọc listType=101 + zt=1 thấy đúng 1 dòng
   ZZFAKE, A426 lưới thấy đúng 1 dòng ZZFAKE + mở Form sửa-lưu
   đảo ngược trên dòng fake, 0 POST ngoài allowlist ZZFAKE,
   counts không đổi, idle PASS → ứng viên promote
   "PASS (fake-flow, chờ vendor/production data thật)".
6. **Publishing:** commit local branch
   `dot-2853-basehosp-review153-fakeseed`, chờ parent
   verify/merge/push. Không xóa Web MVC.

## Residual trung thực

- Schema `xt_accessregistor`/cột `zt` là DDL suy từ entity/service
  gốc, không phải DDL vendor thật; vendor DDL về phải cleanup
  ZZFAKE139 + ZZFAKE153 rồi live-check lại, lệch schema thì mở
  lại PARTIAL theo mục 7.
- Đồng bộ YiBao (agent cục bộ 127.0.0.1:33333) chưa tích hợp —
  residual BHYT VN theo `decisions-vn-group34.md` mục 5, không
  phải phần fake-seed này đóng.
- Cleanup153 chỉ xóa dòng/dấu 153; sửa miền cho dòng 139 không
  đảo ngược, dòng 139 dọn bằng cleanup139. Trước go-live
  production: cleanup cả hai + verify ZZFAKE139 = 0 và
  ZZFAKE153 = 0.
