// dot-1546: BaseHosp residual raw mzzybz/dllb trong o bang + dllb text tho.
// Goc HOSP.Web ChargeCategory/Index.cshtml:64-90 + CommonLibrary/Index
// .cshtml:545-571 formatter: mzzybz 0 Chung/1 Ngoai tru/2 Noi tru;
// dllb 1 Thuoc/2 Hang muc dieu tri/3 Hang muc khong dieu tri, khac -> "".
// Form goc ChargeCategory/Form.cshtml:44 + CommonLibrary/
// SysCommonChargeCategoryForm.cshtml:44: dllb DropDownList required
// EnumSfdlDllb (EnumDB.cs:163 yp=1 Thuoc/zlxm=2/flzxm=3), entity
// SysChargeCategory{,Base}Entity dllb int? + mzzybz string; HOSP.API
// ChargeCategory_GetTreeGridJson TreeRow(entity)/GetFormJson entity
// nguyen ven nen dllb co trong grid+preload, SubmitForm Ent overlay.
// Truoc dot nay: BaseCrudClient o bang chi map zt/dictCode, con lai
// formatCellValue -> mzzybz/dllb hien ma 0/1/2/3 tho; CommonLibrary
// sfdl dllb la text tu do; phan-loai-phi thieu han field/cot dllb.
// Sua hep: helper knownSelectCellLabel theo options tung field (mzzybz
// khoa duoc nghia rieng giu nguyen), dllb select required dung goc o
// 2 noi ChargeCategory. Select khac (ybbz/ssdj...) khong doi.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { knownSelectCellLabel } from '../../src/components/BaseCrudClient';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));

const MZ = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '0', label: 'Chung' },
  { value: '1', label: 'Ngoại trú' },
  { value: '2', label: 'Nội trú' },
];
const DLLB = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Thuốc' },
  { value: '2', label: 'Hạng mục điều trị' },
  { value: '3', label: 'Hạng mục không điều trị' },
];
const DLLB_FIELD =
  "{ name: 'dllb', label: 'Loại nhóm lớn', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc' }, { value: '2', label: 'Hạng mục điều trị' }, { value: '3', label: 'Hạng mục không điều trị' }] }";

describe('dot-1546 mzzybz/dllb khong con raw trong o bang BaseHosp', () => {
  it('goc: formatter + dropdown dllb required + EnumSfdlDllb', () => {
    const idx = read(
      join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/ChargeCategory/Index.cshtml'),
    );
    expect(idx).toContain('label: "Cờ ngoại trú/nội trú", name: "mzzybz"');
    expect(idx).toContain('label: "Loại nhóm lớn", name: "dllb"');
    for (const s of ['"Chung"', '"Ngoại trú"', '"Nội trú"', '"Thuốc"', '"Hạng mục điều trị"', '"Hạng mục không điều trị"'])
      expect(idx).toContain(s);
    for (const form of ['ChargeCategory/Form.cshtml', 'CommonLibrary/SysCommonChargeCategoryForm.cshtml']) {
      const src = read(join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views', form));
      expect(src).toContain('DropDownList("dllb", Newtouch.Infrastructure.EnumSfdlDllb.yp.ToDescSelectList()');
      expect(src).toContain('form-control required');
    }
    const enumDb = read(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumDB.cs'),
    );
    expect(enumDb).toContain('public enum EnumSfdlDllb');
    expect(enumDb).toContain('[Description("Thuốc")]');
  });

  it('helper: mzzybz/dllb map dung options, so/chuoi deu khop', () => {
    expect(knownSelectCellLabel('mzzybz', '0', MZ)).toBe('Chung');
    expect(knownSelectCellLabel('mzzybz', 1, MZ)).toBe('Ngoại trú');
    expect(knownSelectCellLabel('mzzybz', '2', MZ)).toBe('Nội trú');
    expect(knownSelectCellLabel('dllb', 1, DLLB)).toBe('Thuốc');
    expect(knownSelectCellLabel('dllb', '2', DLLB)).toBe('Hạng mục điều trị');
    expect(knownSelectCellLabel('dllb', 3, DLLB)).toBe('Hạng mục không điều trị');
  });

  it('helper: mzzybz khoa duoc nghia rieng theo options field, khong ep Chung', () => {
    const khoaDuoc = [
      { value: '', label: '==Vui lòng chọn==' },
      { value: '0', label: 'Không phát thuốc' },
      { value: '1', label: 'Thuốc ngoại trú' },
      { value: '2', label: 'Thuốc nội trú' },
      { value: '3', label: 'Dùng chung ngoại trú/nội trú' },
    ];
    expect(knownSelectCellLabel('mzzybz', '0', khoaDuoc)).toBe('Không phát thuốc');
    expect(knownSelectCellLabel('mzzybz', '3', khoaDuoc)).toBe('Dùng chung ngoại trú/nội trú');
    expect(page('du-lieu-co-ban/khoa-duoc')).toContain("label: 'Không phát thuốc'");
  });

  it('helper discriminating: field khac/rong/la/khong options -> undefined (fallback cu)', () => {
    // dot-1557 supersede: ybbz/ssdj nay map theo options (test dot1557 khoa);
    // dot-1566 supersede tiep: zfxz nay map (test dot1566 khoa);
    // dot-1579 supersede tiep: yjbmjb nay map (test dot1579 khoa);
    // select an cot (ReportType) ngoai allowlist van giu ma nhu cu.
    expect(knownSelectCellLabel('ReportType', '1', [{ value: '1', label: 'Báo cáo chương trình' }])).toBeUndefined();
    expect(knownSelectCellLabel('mzzybz', '', MZ)).toBeUndefined();
    expect(knownSelectCellLabel('mzzybz', null, MZ)).toBeUndefined();
    expect(knownSelectCellLabel('dllb', undefined, DLLB)).toBeUndefined();
    expect(knownSelectCellLabel('dllb', '9', DLLB)).toBeUndefined();
    expect(knownSelectCellLabel('mzzybz', '1', undefined)).toBeUndefined();
  });

  it('BaseCrudClient: cot mang options + o dung helper truoc dictCode/format', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('options: f.options');
    expect(client).toContain('knownSelectCellLabel(c.key, row[c.key], c.options)');
    expect(client).toContain('formatCellValue(row[c.key], c.key)');
  });

  it('dllb select required dung goc o CommonLibrary sfdl + phan-loai-phi', () => {
    const sfdl = commonLibraryTabConfigs.sfdl.fields.find((f) => f.name === 'dllb');
    expect(sfdl).toEqual({
      name: 'dllb',
      label: 'Loại nhóm lớn',
      type: 'select',
      required: true,
      options: DLLB,
    });
    expect(page('thanh-toan/phan-loai-phi')).toContain(DLLB_FIELD);
    // payload/action giu nguyen, khong doi keyValue/zt toggle dot-1541
    const src = page('thanh-toan/phan-loai-phi');
    expect(src).toContain("listAction: 'ChargeCategory_GetTreeGridJson', idField: 'dlId'");
    expect(src).toContain("params: { keyValue: 'dlId', zt: '=1' }");
    expect(src).toContain("params: { keyValue: 'dlId', zt: '=0' }");
  });

  it('khong label raw mzzybz/dllb + khoa-phong uploadYB giu nguyen', () => {
    for (const rel of ['thanh-toan/phan-loai-phi', 'to-chuc/khoa-phong', 'du-lieu-co-ban/khoa-duoc']) {
      const src = page(rel);
      expect(src).not.toContain("label: 'mzzybz'");
      expect(src).not.toContain("label: 'dllb'");
    }
    expect(page('to-chuc/khoa-phong')).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB'",
    );
  });
});
