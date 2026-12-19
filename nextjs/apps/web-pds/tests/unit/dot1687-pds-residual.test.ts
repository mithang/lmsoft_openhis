import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1687 (stacked dot-1680 feeec2a44, verify PASS) — 3 residual
 * chắc chắn từ gốc, backend chỉ sửa read-only:
 * (1) SQL RequisitionSearch join ckyfbm theo sld.Slbm nên ckbmmc
 *     ('Khoa phát thuốc'/'Bộ phận xuất') trùng slbmmc bộ phận lĩnh.
 *     Cùng method lọc sld.Ckbm = @ckbm (param ckbm = Bộ phận xuất
 *     kho) và ApplyDmnService.GetApplyMainInfo cùng select
 *     slyfbm/ckyfbm join Slbm/Ckbm — sửa ckyfbm sang sld.Ckbm.
 * (2) danh-muc-he-thong CreatorCode/LastModifierCode/LastModifyTime/
 *     px: gốc SysMedicine/Index có 4 cột, entity xt_yp + VO đã có
 *     field (px ghi modelyp.px, modelypsx.px bị comment) nhưng SQL
 *     GetPaginationList không select — nay select x.* + FE gắn cột
 *     đúng thứ tự gốc quanh CreateTime.
 * (3) linh-thuoc bỏ lọc ngày: gốc WdatePicker xóa trắng được, API
 *     DateTime? + SQL HasValue mới lọc nên clearable gửi null
 *     ('' vỡ bind JSON DateTime?); ParityPanel emptyValue nhận
 *     null, phân biệt undefined (mặc định '') với null tường minh,
 *     endOfDay không áp lên null.
 * Không đụng Shell/HO71/token #106/gys.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1687 PDS ckyfbm join + audit/px + linh-thuoc clearable null', () => {
  it('ckyfbm join sld.Ckbm (provenance cùng method + ApplyDmnService)', () => {
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Pharmacy/RequisitionDmnService.cs',
    );
    const start = svc.indexOf('public IList<RequisitionSelectVO> RequisitionSearch');
    const block = svc.slice(start, svc.indexOf('QueryWithPage<RequisitionSelectVO>', start));
    expect(block).toContain('slyfbm.yfbmmc slbmmc,ckyfbm.yfbmmc ckbmmc');
    expect(block).toContain('slyfbm on slyfbm.yfbmCode = sld.Slbm');
    expect(block).toContain('ckyfbm on ckyfbm.yfbmCode = sld.Ckbm');
    expect(block).not.toContain('ckyfbm on ckyfbm.yfbmCode = sld.Slbm');
    // Cột Ckbm có thật trên xt_yp_sld: chính method này lọc theo nó.
    expect(block).toContain('sld.Ckbm = @ckbm');
    const apply = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/BillManage/ApplyDmnService.cs',
    );
    expect(apply).toContain(
      'ckyfbm on ckyfbm.yfbmCode = sld.Ckbm and ckyfbm.OrganizeId = sld.OrganizeId',
    );
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Pharmacy/RequisitionSearchIndex.cshtml',
    );
    expect(view).toContain("{ label: 'Khoa phát thuốc', name: 'ckbmmc'");
  });

  it('SysMedicine select x audit/px + FE 4 cột đúng gốc', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/Index.cshtml',
    );
    for (const lit of [
      "{ label: 'Người tạo', name: 'CreatorCode'",
      "{ label: 'Sửa cuối', name: 'LastModifierCode'",
      "{ label: 'Thời gian sửa cuối', name: 'LastModifyTime'",
      "{ label: 'Sắp xếp', name: 'px'",
    ]) {
      expect(view).toContain(lit);
    }
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    const start = svc.indexOf(
      'public IList<SysMedicineVO> GetPaginationList(string organizeId',
    );
    const block = svc.slice(start, svc.indexOf('GetPaginationListdm', start));
    const selectList = block.slice(0, block.indexOf('FROM'));
    expect(selectList).toContain(
      'x.CreateTime,x.CreatorCode,x.LastModifierCode,x.LastModifyTime,x.px,d.pzwh,',
    );
    // px thuộc xt_yp (x), không phải xt_ypsx (d).
    expect(selectList).not.toContain('d.px');
    const entity = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Entity/PharmacyDrugStorage/SysMedicineEntity.cs',
    );
    expect(entity).toContain('[SugarTable("xt_yp")]');
    for (const prop of [
      'public string CreatorCode { get; set; }',
      'public DateTime? LastModifyTime { get; set; }',
      'public string LastModifierCode { get; set; }',
      'public int? px { get; set; }',
    ]) {
      expect(entity).toContain(prop);
    }
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/SysMedicineVO.cs',
    );
    for (const prop of [
      'public string CreatorCode { get; set; }',
      'public DateTime? LastModifyTime { get; set; }',
      'public string LastModifierCode { get; set; }',
      'public int? px { get; set; }',
    ]) {
      expect(vo).toContain(prop);
    }
    const page = readApp('src/app/danh-muc-he-thong/page.tsx');
    const keys = ['zt', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px'];
    let prev = -1;
    for (const key of keys) {
      const idx = page.indexOf(`{ key: '${key}',`);
      expect(idx).toBeGreaterThan(prev);
      prev = idx;
    }
    for (const lit of [
      "{ key: 'CreatorCode', header: 'Người tạo' }",
      "{ key: 'LastModifierCode', header: 'Sửa cuối', align: 'center' }",
      "{ key: 'LastModifyTime', header: 'Thời gian sửa cuối', align: 'center' }",
      "{ key: 'px', header: 'Sắp xếp' }",
    ]) {
      expect(page).toContain(lit);
    }
  });

  it('linh-thuoc clearable gửi null, panel phân biệt null/undefined', () => {
    const page = readApp('src/app/linh-thuoc/page.tsx');
    expect(page).toContain(
      "{ name: 'startDate', label: 'Từ ngày', type: 'date', defaultValue: today, clearable: true, emptyValue: null }",
    );
    expect(page).toContain(
      "{ name: 'endDate', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: today, clearable: true, emptyValue: null }",
    );
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('emptyValue?: string | null;');
    // null tường minh không bị ?? nuốt thành ''.
    expect(panel).toContain('f.emptyValue !== undefined');
    expect(panel).not.toContain("(f.emptyValue ?? '')");
    // endOfDay không áp lên null/rỗng.
    expect(panel).toContain('f?.endOfDay && value');
    // Mirror logic panel: clearable null -> null; clearable không
    // khai emptyValue -> ''; endDate có giá trị -> cuối ngày.
    const mirror = (
      v: string,
      f: { clearable?: boolean; emptyValue?: string | null; endOfDay?: boolean; defaultValue?: string },
    ) => {
      const value =
        v === ''
          ? f.clearable
            ? f.emptyValue !== undefined
              ? f.emptyValue
              : ''
            : f.defaultValue
              ? f.defaultValue
              : v
          : v;
      return f.endOfDay && value ? `${value} 23:59:59` : value;
    };
    expect(mirror('', { clearable: true, emptyValue: null })).toBeNull();
    expect(mirror('', { clearable: true, emptyValue: null, endOfDay: true })).toBeNull();
    expect(mirror('', { clearable: true })).toBe('');
    expect(mirror('', { clearable: true, emptyValue: '0001-01-01', endOfDay: true })).toBe(
      '0001-01-01 23:59:59',
    );
    expect(mirror('2026-12-20', { clearable: true, emptyValue: null, endOfDay: true })).toBe(
      '2026-12-20 23:59:59',
    );
    expect(mirror('', { defaultValue: '2026-12-20' })).toBe('2026-12-20');
  });
});
