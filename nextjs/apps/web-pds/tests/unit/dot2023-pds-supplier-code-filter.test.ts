import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2023 — lọc mã nhà cung cấp cho 3 panel ReceiptQueryV2
 * (nhap-kho/tra-kho/tra-nha-cung-cap) + duyệt mua thuốc.
 * Gốc .NET: ReceiptQueryV2.cshtml selgys multiselect (MedicineSupplierList)
 * gửi gys[]; PurchaseApproval.cshtml selgys nối mã bằng dấu phẩy gửi
 * gysCode. PDS.API đã nhận sẵn cả hai: ReceiptGridRequest.gys ->
 * PharmacyDrugStorageDmnService.FilterGys (split ',', rỗng bỏ lọc, chỉ áp
 * khi djlx null/0/1/2) và Purchase GridRequest.gysCode ->
 * PurchaseRepo f_split(@gysCode,',') (rỗng bỏ lọc). MedicineSupplierList
 * chỉ có ở PDS Web, chưa có trong PDS.API/allowlist nên multiselect chưa
 * gắn được — vòng này nhập mã tay đúng semantics backend, không bịa danh
 * sách nhà cung cấp, không sửa backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const RECEIPT_PAGES = ['nhap-kho', 'tra-kho', 'tra-nha-cung-cap'];
const GYS_FILTER =
  "{ name: 'gys', label: 'Mã nhà cung cấp', type: 'text', placeholder: 'Mã NCC, nhiều mã cách nhau dấu phẩy' }";

describe('dot-2023 PDS lọc mã nhà cung cấp gys/gysCode', () => {
  it.each(RECEIPT_PAGES)('%s có filter gys text và note giới hạn djlx gốc', (slug) => {
    const page = readApp(`src/app/${slug}/page.tsx`);
    expect(page).toContain("listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2'");
    expect(page).toContain(GYS_FILTER);
    expect(page).toContain('chỉ áp lọc này khi Loại chứng từ là Tất cả, Nhập kho thuốc hoặc Xuất kho ra ngoài');
    expect(page).not.toContain('gys multiselect gốc chưa gắn');
  });

  it('duyet-mua-thuoc có filter gysCode text, bỏ claim chưa có lọc nhà cung cấp', () => {
    const page = readApp('src/app/duyet-mua-thuoc/page.tsx');
    expect(page).toContain("listEndpoint: '/api/Purchase/GetPurchaseGridJson'");
    expect(page).toContain(
      "{ name: 'gysCode', label: 'Mã nhà cung cấp', type: 'text', placeholder: 'Mã NCC, nhiều mã cách nhau dấu phẩy' }",
    );
    expect(page).not.toContain('lọc nhà cung cấp selgys/gysCode vẫn chưa có');
  });

  it('backend gốc đã nhận gys/gysCode, rỗng bỏ lọc (không sửa backend)', () => {
    const receiptApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
    );
    expect(receiptApi).toContain('public string gys { get; set; }');
    expect(receiptApi).toContain('gys = req.gys');
    const dmn = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(dmn).toContain('private string FilterGys(string gys, int? djlx)');
    expect(dmn).toContain("gys.Split(',')");
    const purchaseApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PurchaseController.cs',
    );
    expect(purchaseApi).toContain('public string gysCode { get; set; }');
    const purchaseRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PurchaseRepo.cs',
    );
    expect(purchaseRepo).toContain("gysCode in (select col from f_split(@gysCode,','))");
    expect(purchaseRepo).toContain('if (!string.IsNullOrWhiteSpace(gysCode))');
  });
});
