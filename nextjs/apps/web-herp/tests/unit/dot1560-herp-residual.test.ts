import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEPARTMENT_COLUMNS, LICENCE_COLUMNS, PENDING_COUNT_COLUMNS,
  SFXM_REL_COLUMNS, ZT_LABELS,
} from '@/lib/danh-muc-grid';
import { WAREHOUSE_STORAGE_COLUMNS } from '@/lib/kho-grid';

/**
 * dot-1560 (xếp chồng dot-1540): residual chắc chắn web-herp —
 * (1) 4 lưới còn cột tự suy Object.keys tối đa 8 (khoa-phong,
 * giay-phep, chi-phi, PendingCount trang chủ; kèm tồn kho trang
 * chủ cùng loại) -> cột tường minh đúng colModel/entity/VO gốc,
 * zt formatter toggle -> nhãn Enumzt;
 * (2) mxyx/ygq: gốc formSerialize gửi boolean 'true'/'false',
 * backend chỉ nhận "true" — Next cũ gửi '1'/'' và '1'/'0' nên lọc
 * không bao giờ chạy; thêm checkedValue opt-in, chi tiết tồn kho
 * gửi zt='1' khi mxyx bật như ondblClickRow gốc; backend ygq lọc
 * a.yxq nhưng subquery chưa chọn yxq -> bổ sung MIN(kcxx.yxq).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const keys = (cols: { key: string }[]) => cols.map((c) => c.key);

describe('dot-1560 Herp residual auto-grid + mxyx/ygq', () => {
  it('cột khoa-phong/giay-phep/chi-phi/PendingCount đúng gốc, không lộ khóa kỹ thuật', () => {
    expect(keys(DEPARTMENT_COLUMNS)).toEqual(
      ['Code', 'Name', 'py', 'yjbz', 'mzzybz', 'zt'],
    );
    const dept = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity/V_SysDepartmentVEntity.cs',
    );
    for (const k of keys(DEPARTMENT_COLUMNS)) {
      expect(dept).toContain(` ${k} { get; set; }`);
    }
    expect(keys(LICENCE_COLUMNS)).toEqual([
      'belonged', 'objectName', 'typeName', 'licenceNo', 'qxrq', 'sxrq',
      'fileUrl', 'zt', 'CreatorCode', 'CreateTime',
    ]);
    const licView = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/LicenceManage/Views/Licence/Index.cshtml',
    );
    for (const k of keys(LICENCE_COLUMNS)) {
      expect(licView).toMatch(new RegExp(`name:\\s*['"]${k}['"]`));
    }
    expect(keys(SFXM_REL_COLUMNS)).toEqual([
      'sfdlmc', 'sfxmmc', 'productTypeName', 'productName', 'zt',
      'CreatorCode', 'CreateTime',
    ]);
    const sfxmView = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/ProductManage/Views/ProductSfxm/Index.cshtml',
    );
    for (const k of keys(SFXM_REL_COLUMNS)) {
      expect(sfxmView).toMatch(new RegExp(`name:\\s*['"]${k}['"]`));
    }
    expect(keys(PENDING_COUNT_COLUMNS)).toEqual([
      'tjshCount', 'tjwzCount', 'sldshCount', 'ckdshCount', 'wbrkCount',
      'nbthCount', 'rkdshCount', 'expriedWzCount',
    ]);
    const vo = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/ValueObjects/NeedDealCountVO.cs',
    );
    for (const k of keys(PENDING_COUNT_COLUMNS)) {
      expect(vo).toContain(` ${k} { get; set; }`);
    }
    for (const cols of [DEPARTMENT_COLUMNS, LICENCE_COLUMNS, SFXM_REL_COLUMNS, PENDING_COUNT_COLUMNS]) {
      expect(keys(cols)).not.toContain('Id');
      expect(keys(cols)).not.toContain('OrganizeId');
      expect(keys(cols)).not.toContain('ParentId');
      expect(keys(cols)).not.toContain('LastModifierCode');
    }
    expect(ZT_LABELS).toEqual({ '1': 'Hiệu lực', '0': 'Không hiệu lực' });
    const enumDb = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Enum/EnumDB.cs',
    );
    expect(enumDb).toContain('[Description("Hiệu lực")]');
    expect(enumDb).toContain('[Description("Không hiệu lực")]');
  });

  it('wiring 5 lưới; action/search/form/delete giữ nguyên', () => {
    expect(read('src/app/khoa-phong/page.tsx')).toContain(
      "action: 'DepartmentQuery', columns: DEPARTMENT_COLUMNS,",
    );
    const lic = read('src/app/nha-cung-cap/giay-phep/page.tsx');
    expect(lic).toContain("action: 'LicenceList', columns: LICENCE_COLUMNS,");
    expect(lic).toContain("submitAction: 'LicenceSubmit'");
    expect(lic).toContain("deleteAction: 'LicenceDelete'");
    const sfxm = read('src/app/vat-tu/chi-phi/page.tsx');
    expect(sfxm).toContain("action: 'SfxmRelList', columns: SFXM_REL_COLUMNS,");
    expect(sfxm).toContain("submitAction: 'SfxmRelSubmit'");
    expect(sfxm).toContain("deleteAction: 'SfxmRelDelete'");
    const home = read('src/app/page.tsx');
    expect(home).toContain("action: 'PendingCount', columns: PENDING_COUNT_COLUMNS,");
    expect(home).toContain("action: 'WarehouseStorage', columns: WAREHOUSE_STORAGE_COLUMNS,");
    expect(keys(WAREHOUSE_STORAGE_COLUMNS)).not.toContain('productId');
  });

  it("mxyx/ygq gửi 'true'/'false' đúng formSerialize + backend, chi tiết zt theo mxyx", () => {
    // Gốc: formSerialize checkbox -> boolean; backend so "true".
    const fw = readRepo('docker/static/js/framework-ui.source.js');
    expect(fw).toContain('postdata[id] = $this.is(":checked");');
    const svc = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/StorageManage/StorageManageDmnService.cs',
    );
    expect(svc).toContain('"true".Equals(mxyx.Trim().ToLower())');
    expect(svc).toContain('"true".Equals(ygq.Trim().ToLower())');
    // ygq outer lọc a.yxq: subquery phải chọn yxq (MIN hạn sớm nhất).
    expect(svc).toContain('MIN(kcxx.yxq) yxq');
    expect(svc).toContain('AND a.yxq<GETDATE()');
    const wsq = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/Storage/WarehouseStorageQuery.cshtml',
    );
    expect(wsq).toContain('id="mxyx" name="mxyx" type="checkbox" class="ckbox" checked');
    expect(wsq).toContain('postData: { proId: $(\"#gridList\").getRowData(rowid).productId, zt: z }');

    const mxyx =
      "{ name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: 'true', checkedValue: 'true', uncheckedValue: 'false' }";
    expect(read('src/app/kho/ton-kho/page.tsx')).toContain(mxyx);
    expect(read('src/app/kho/het-han/page.tsx')).toContain(mxyx);
    const ton = read('src/app/kho/ton-kho/page.tsx');
    expect(ton).toContain(
      "{ name: 'ygq', label: 'Đã hết hạn', type: 'checkbox', defaultValue: ygq ? 'true' : 'false', checkedValue: 'true', uncheckedValue: 'false' }",
    );
    expect(ton).toContain(
      "detailParamsFromSearch: { zt: { field: 'mxyx', whenValue: 'true', value: '1' } }",
    );
    // Không còn miền giá trị chết '1'/'' cho mxyx.
    expect(ton).not.toContain("name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: '1'");
    expect(read('src/app/kho/het-han/page.tsx')).not.toContain("defaultValue: '1', uncheckedValue: ''");

    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('checkedValue?: string;');
    expect(views).toContain(
      "checked={(search[f.name] ?? f.defaultValue ?? '0') === (f.checkedValue ?? '1')}",
    );
    expect(views).toContain(
      "e.target.checked ? (f.checkedValue ?? '1') : (f.uncheckedValue ?? '0')",
    );
    expect(views).toContain('detailParamsFromSearch?:');
    expect(views).toContain(
      'if ((search[rule.field] ?? \'\').trim() === rule.whenValue) detailParams[k] = rule.value;',
    );
    // Checkbox thường (autoCarryDown/form) giữ mặc định '1'/'0'.
    // Merge 1320 (CONDITIONAL): autoCarryDown nay ở KiemKeClient,
    // mặc định checked (useState(true)) gửi chuỗi '1'/'0'.
    expect(read('src/components/KiemKeClient.tsx')).toContain(
      'const [autoCarryDown, setAutoCarryDown] = useState(true);',
    );
    expect(read('src/components/KiemKeClient.tsx')).toContain(
      "autoCarryDown: autoCarryDown ? '1' : '0'",
    );
  });
});
