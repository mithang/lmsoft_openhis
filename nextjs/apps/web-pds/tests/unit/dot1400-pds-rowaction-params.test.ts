import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1400: rà rowAction/delete params web-pds đối chiếu PDS.API + gốc .NET.
 * Khớp sẵn (khóa lại): AntibioticType DeleteData đọc `Id` (gốc DeleteData(string Id)),
 * Dictionaries Delete.../Submit... đọc `keyValue`, PharmacyDepartment/PharmacyWindow/
 * SysMedicine submitForm+GetFormJson đọc `keyValue` (int?), Purchase SubmitPurchase
 * đọc `entity/detailList/keyValue`.
 * Sửa chắc chắn:
 * 1. Tạo mới kho dược/quầy thuốc luôn Fail "Vui lòng chọn tổ chức": backend đòi
 *    entity.OrganizeId nhưng FE không có field và BFF sanitize chặn khóa identity
 *    `organizeid` đệ quy. Backend điền entity.OrganizeId từ req.OrganizeId
 *    (session BFF/identity) như SysMedicine/Dictionaries/AntibioticType, vẫn
 *    kiểm tra IsMedicalOrganize.
 * 2. DispensingDrugs/ExecuteReturnDrugV2/ApplyNoSendDrugs: gốc lấy yfbmCode từ
 *    Constants.CurrentYfbm (phiên), API port đọc req.yfbmCode mà FE không gửi
 *    nên null. FE gửi yfbmCode tường minh (select kho, bắt buộc).
 *    ApplyNoReturnDrugs backend không đọc yfbmCode nên không thêm field.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readBackend = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers', rel), 'utf8');

describe('dot-1400 PDS rowAction/delete params', () => {
  it('ParityPanel: xóa/sửa/nạp form gửi đúng keyParam/keyField/formKeyParam của config', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('await callParity(config.deleteEndpoint, { [config.keyParam]: row[config.keyField] })');
    expect(panel).toContain('params[config.keyParam] = editing[config.keyField]');
    expect(panel).toContain("[config.formKeyParam ?? 'keyValue']: row[config.keyField]");
  });

  it('delete/submit config khớp tên param backend + gốc .NET', () => {
    const khangSinh = readApp('src/app/khang-sinh/page.tsx');
    expect(khangSinh).toContain("keyParam: 'Id', keyField: 'Id'");
    expect(khangSinh).toContain("deleteEndpoint: '/api/AntibioticType/DeleteData'");
    expect(readBackend('AntibioticTypeController.cs')).toContain('public string Id { get; set; }');

    const tuDien = readApp('src/app/tu-dien/page.tsx');
    for (const ep of ['DeleteSyyyForm', 'DeleteFypzForm', 'DeleteKsFypzForm']) {
      expect(tuDien).toContain(`deleteEndpoint: '/api/Dictionaries/${ep}'`);
    }
    expect(tuDien.match(/keyParam: 'keyValue'/g)).toHaveLength(3);
    expect(readBackend('DictionariesController.cs')).toContain('public string keyValue { get; set; }');

    expect(readApp('src/app/kho-duoc/page.tsx')).toContain("keyParam: 'keyValue', keyField: 'yfbmId'");
    expect(readApp('src/app/quay-thuoc/page.tsx')).toContain("keyParam: 'keyValue', keyField: 'yfckId'");
    const danhMuc = readApp('src/app/danh-muc-he-thong/page.tsx');
    expect(danhMuc).toContain("formKeyParam: 'keyValue'");
    expect(danhMuc).toContain("keyParam: 'keyValue', keyField: 'ypId'");
    expect(danhMuc).toContain("entityParam: 'model'");
    expect(readApp('src/app/mua-thuoc/page.tsx')).toContain("{ name: 'keyValue', label: 'Khóa đơn khi sửa' }");
    expect(readBackend('PurchaseController.cs')).toContain('public string keyValue { get; set; }');
  });

  it('tạo mới kho dược/quầy thuốc: backend điền OrganizeId từ req (FE không gửi được do sanitize)', () => {
    expect(readApp('src/lib/pds-parity.ts')).toContain("'organizeid'");
    for (const file of ['PharmacyDepartmentController.cs', 'PharmacyWindowController.cs']) {
      const src = readBackend(file);
      const fill = src.indexOf('entity.OrganizeId = req.OrganizeId;');
      const check = src.indexOf('IsMedicalOrganize(entity.OrganizeId)');
      expect(fill, file).toBeGreaterThan(-1);
      expect(check, file).toBeGreaterThan(fill);
      // Chỉ điền khi trống, vẫn Fail nếu cả req cũng trống.
      expect(src).toContain('if (string.IsNullOrWhiteSpace(entity.OrganizeId))\n                        entity.OrganizeId = req.OrganizeId;');
      expect(src).toContain('throw new FailedException("Vui lòng chọn tổ chức")');
    }
    expect(readApp('src/app/quay-thuoc/page.tsx')).not.toContain('Tạo mới cần tổ chức cơ sở y tế');
  });

  it('phát/trả nội trú gửi yfbmCode tường minh; ApplyNoReturnDrugs không thêm field thừa', () => {
    const page = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    for (const ep of ['DispensingDrugs', 'ExecuteReturnDrugV2', 'ApplyNoSendDrugs']) {
      const start = page.indexOf(`/api/HospitalizationPharmacy/${ep}'`);
      expect(start, ep).toBeGreaterThan(-1);
      const segment = page.slice(start, page.indexOf('StockActionPanel', start + 10) > -1 ? page.indexOf('StockActionPanel', start + 10) : undefined);
      expect(segment, ep).toContain("{ name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true");
    }
    const retStart = page.indexOf("/api/HospitalizationPharmacy/ApplyNoReturnDrugs'");
    expect(page.slice(retStart)).not.toContain("{ name: 'yfbmCode'");
    const backend = readBackend('HospitalizationPharmacyController.cs');
    expect(backend).toContain('req.fyls, req.UserCode, req.yfbmCode, req.OrganizeId');
    expect(backend).toContain('req.tyParams.ToList(), req.yfbmCode, req.OrganizeId, req.UserCode');
    // dot-1990: backend đã siết RequireApplyNos + join sqds trước khi
    // gọi service (không truyền thẳng req.SqdArr nữa).
    expect(backend).toContain('var sqds = RequireApplyNos(req.SqdArr,');
    expect(backend).toContain('ThrowIfError(_disp.ApplyNoSendDrugs(string.Join(",", sqds),\n                    req.UserCode, req.yfbmCode, req.OrganizeId));');
  });
});
