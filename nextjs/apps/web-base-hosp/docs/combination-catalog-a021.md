# A021 Combination/CatalogComparison — catalog BHYT fake/fallback (vòng 141, dot-2780)

Base V2.2 `5095f3acd`. Căn cứ: `decisions-vn-group34.md` mục 7
(fake ZZFAKE đánh dấu rõ, không trình fake như thật, promote ghi
"PASS (fake-flow, chờ vendor/production data thật)"; YiBao ngoài
phạm vi VN, production thay cổng giám định BHYT BHXH) +
`fake-seed-zzfake139.md` (seed đã thêm cột `zt` cho
`Dzcf_CFYP_output` demo).

## Quy trình 6 bước + senior tự approve

1. **Planning:** đối chiếu gốc `CatalogComparison.cshtml` +
   `CombinationController.GetMldzxxlist` +
   `SysMedicineDmnService.GetPaginationListMldzxx` với Next
   `/to-chuc/to-hop` tab `danh-muc`. Nghiên cứu mẫu tương tự:
   màn đối chiếu danh mục BHYT/BHXH luôn hiện nguồn dữ liệu,
   trạng thái đối chiếu và phân biệt dữ liệu mẫu/demo với danh
   mục chính thức (tránh quyết toán trên mã mẫu).
2. **Review (senior tự approve):** gốc chỉ lưới danh mục sống
   (type 101/102/201/301, cột name/code/gjybdm/gg/isdz, rowNum
   16, keyword lọc code/name/gjybdm/ybdm/py); panel BHYT + Đối
   mã bị comment; Tải lên/Thu hồi POST thẳng YiBao
   `CatalogComparison3301/3302` chưa tích hợp VN. Residual A021:
   502 vendor Dzcf thiếu `zt` + YiBao chưa tích hợp + demo 0
   dòng. Quyết định: (a) dữ liệu thật tải được thì hiện thật,
   dòng seed chứa ZZFAKE gắn nhãn "Dữ liệu giả ZZFAKE"; (b) chỉ
   lỗi tải mới hiện catalog mẫu ZZFAKE (đủ 4 type) để đóng flow
   lọc/chọn/xem trạng thái, banner nói thẳng không phải danh
   mục BHYT thật; (c) rỗng thật giữ rỗng trung thực, không thay
   fake; (d) Tải lên/Thu hồi disabled kèm lý do YiBao/BHXH,
   không gọi dịch vụ ngoài, không ghi DB, không bịa mã BHYT thật.
3. **Development:** `src/lib/combination-fake-catalog.ts`
   (mẫu ZZFAKE, lọc type/keyword, `catalogFallbackMode`,
   `combinationRowIsZzfake`, residual YiBao) + UI fallback/nhãn
   trong `CombinationClient.tsx` + note tab danh-muc.
4. **Testing:** FAIL-on-base (module chưa có) → targeted
   `dot2780` PASS + eslint file chạm. Không login/DB ghi/API
   (7 API tắt theo lệnh vòng), không build (RAM-gated, parent).
5. **Review:** không chạm session/authz/Shell/base-bff; allowed
   path đúng slice; residual dưới đây giữ nguyên, không tự promote.
6. **Publishing:** parent merge + rebuild RAM-gated + web-check
   live desktop/mobile (tab danh-muc: lỗi/rỗng/thật + nhãn
   ZZFAKE + nút disabled) mới xét promote fake-flow A021.

## Residual trung thực (chờ vendor/production)

- Vendor DDL Dzcf/`zt` thật + deploy HOSP.API chứa seed
  ZZFAKE139: chưa live-proof trong slice này (API tắt, cấm DB
  ghi); khi vendor về, chạy lại live-check thay fake, lệch
  schema thì mở lại PARTIAL theo mục 7.
- YiBao đồng bộ 3301/3302: không tích hợp; production VN tích
  hợp cổng giám định BHYT BHXH (ký số tổ chức, XML QĐ 130) là
  dự án tích hợp riêng, ngoài slice.
- Catalog mẫu ZZFAKE trong code chỉ để kiểm chứng flow khi lỗi
  tải; trước go-live phải rà không còn đường nào trình mẫu như
  danh mục thật (banner + nhãn + mã ZZFAKE là hàng rào hiện tại).
- Lưu đối mã BHYT (A030–A032) vẫn chặn như cũ, ngoài phạm vi A021.

## dot-2786 (review142 slice5) — rà lại fake-flow

- Selected dòng mẫu không stale: fallback remount theo
  type+keyword, detail của dòng bị lọc ra không ở lại.
- Lọc keyword không dấu (gương cột py gốc) và khớp cả cột gg
  hiện trên lưới; nhãn ZZFAKE không phân biệt hoa/thường;
  `catalogFallbackMode` coi total NaN/âm/thập phân là chưa biết
  (loading) thay vì rỗng/thật, error chỉ khoảng trắng không
  kích hoạt fake; dòng fake trả bản sao chống nhiễm catalog gốc.
- Residual giữ nguyên: vendor DDL Dzcf/zt + deploy/live-proof,
  YiBao chờ cổng giám định BHYT BHXH production; A021 không
  tự promote, catalog ZZFAKE chỉ kiểm chứng flow khi lỗi tải.
