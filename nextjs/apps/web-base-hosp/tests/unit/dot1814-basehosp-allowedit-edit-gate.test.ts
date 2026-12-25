// dot-1814: BaseHosp residual gate nut Sua theo AllowEdit
// (xep chong dot-1803 c55dec6a1; verify dot-1803 PASS tinh/
// CONDITIONAL merge, khong fix-forward code, caveat gate btn_edit
// la residual dot nay). Goc HOSP.Web btn_edit ca 3 luoi
// Organize/ItemsData/SysTCMSyndrome Index.cshtml deu:
//   var AllowEdit = $("#gridList").jqGridRowValue().AllowEdit;
//   if (AllowEdit.indexOf('fa-toggle-off') >= 0) { return; }
// truoc $.modalOpen Form sua (toggle-off = co so cap cao nhat /
// muc OrganizeId="*" / chung hau OrganizeId rong hoac "*").
// SysDiagnosis goc comment-out gate nay (//var AllowEdit...) va cot
// hidden:true nen FE chan-doan khong gate. FE truoc (dot-1803 moi
// them cot) van mo form sua cho ban ghi AllowEdit=Khong o ca 3
// luoi. Nay config editGateAllowEdit: true dung 3 config do +
// allowEditBlocksEdit dung chung knownFlagCellLabel==='Khong' de
// cot/gate khong lech; nut Sua disabled+title, openEdit guard bao
// ro ly do (goc im lang), khong preload. Gia tri la/thieu han
// AllowEdit+OrganizeId -> khong chan (khong khoa sua hop le khi
// backend khong tra field; backend Organize/ItemsData bool san,
// TCM suy OrganizeId nhu dot-1803). Them moi/Xoa khong gate (goc
// btn_add khong check AllowEdit). Exact yp dot1321 65 + sfxm
// dot1477 36 giu nguyen. Residual: Staff audit, zxks ScopeOrg.
// Khong Shell/HO71/uploadYB/ReportUrl/role-gate1480/SyncYbyp/
// AuthToken.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { allowEditBlocksEdit, knownFlagCellLabel } from '../../src/components/BaseCrudClient';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(join(repoRoot, 'Newtouch.HIS.Base', rel));
const count = (src: string, needle: string) => src.split(needle).length - 1;
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-1814 BaseHosp gate Sua theo AllowEdit 3 luoi', () => {
  it('exact dot1321=65 khop page + dot1477 sfxm=43 dot-2536 giu nguyen (parse bo comment //)', () => {
    const strip = (src: string) =>
      src
        .split('\n')
        .map((line) => line.split('//')[0])
        .join('\n');
    const quoted = (block: string) => [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const t1321 = strip(read(join(unitDir, 'dot1321-basehosp-shape-a.test.ts')));
    const exact1321 = quoted(t1321.match(/thu-vien-chung[\s\S]*?toEqual\(\[([\s\S]*?)\]\);/)![1]);
    expect(exact1321).toHaveLength(65);
    expect(exact1321).toEqual(names(page('he-thong/thu-vien-chung')));
    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477).toContain('sfbz');
  });

  it('goc btn_edit 3 luoi return som khi toggle-off, SysDiagnosis comment-out', () => {
    for (const rel of [
      'Newtouch.HIS.Base.HOSP.Web/Views/Organize/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/ItemsData/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/SysTCMSyndrome/Index.cshtml',
    ]) {
      const src = hosp(rel);
      expect(src).toContain('function btn_edit() {');
      expect(src).toContain('var AllowEdit = $("#gridList").jqGridRowValue().AllowEdit;');
      expect(src).toContain("if (AllowEdit.indexOf('fa-toggle-off') >= 0) {");
      // gate nam truoc modalOpen Form sua
      expect(src.indexOf("AllowEdit.indexOf('fa-toggle-off')")).toBeLessThan(
        src.indexOf('$.modalOpen({', src.indexOf('function btn_edit() {')),
      );
      // btn_add goc khong check AllowEdit
      const add = src.slice(src.indexOf('function btn_add()'), src.indexOf('function btn_edit()'));
      expect(add).not.toContain('AllowEdit');
    }
    const diag = hosp('Newtouch.HIS.Base.HOSP.Web/Views/SysDiagnosis/Index.cshtml');
    expect(diag).toContain('//var AllowEdit = $("#gridList").jqGridRowValue().AllowEdit;');
    expect(diag).toContain("//if (AllowEdit.indexOf('fa-toggle-off') >= 0) {");
    expect(page('du-lieu-co-ban/chan-doan')).not.toContain('editGateAllowEdit');
  });

  it('FE dung 3 config khai editGateAllowEdit: true, khong config khac', () => {
    expect(count(page('to-chuc'), 'editGateAllowEdit: true')).toBe(1);
    expect(count(page('du-lieu-co-ban/chung-hau-dong-y'), 'editGateAllowEdit: true')).toBe(1);
    const items = read(join(appRoot, 'src/components/ItemsDataByType.tsx'));
    expect(count(items, 'editGateAllowEdit: true')).toBe(1);
    // cot AllowEdit dot-1803 van nguyen o ca 3 config
    for (const src of [page('to-chuc'), page('du-lieu-co-ban/chung-hau-dong-y'), items]) {
      expect(src).toContain("{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true }");
    }
  });

  it('allowEditBlocksEdit: chan dung khi cot Khong, la/thieu khong khoa sua hop le', () => {
    // Organize top org / ItemsData OrganizeId="*": backend bool false
    expect(allowEditBlocksEdit({ AllowEdit: false })).toBe(true);
    expect(allowEditBlocksEdit({ AllowEdit: 0 })).toBe(true);
    expect(allowEditBlocksEdit({ AllowEdit: '0' })).toBe(true);
    expect(allowEditBlocksEdit({ AllowEdit: 'false' })).toBe(true);
    // TCM: khong prop AllowEdit, suy OrganizeId nhu formatter goc
    expect(allowEditBlocksEdit({ OrganizeId: '*' })).toBe(true);
    expect(allowEditBlocksEdit({ OrganizeId: '' })).toBe(true);
    expect(allowEditBlocksEdit({ OrganizeId: null })).toBe(true);
    // sua hop le: bool true thang ca OrganizeId="*", org that
    expect(allowEditBlocksEdit({ AllowEdit: true })).toBe(false);
    expect(allowEditBlocksEdit({ AllowEdit: 1, OrganizeId: '*' })).toBe(false);
    expect(allowEditBlocksEdit({ OrganizeId: 'org1' })).toBe(false);
    // la/thieu han: khong suy dien khoa
    expect(allowEditBlocksEdit({})).toBe(false);
    expect(allowEditBlocksEdit({ AllowEdit: 'x', OrganizeId: 'org1' })).toBe(false);
    expect(allowEditBlocksEdit(undefined)).toBe(false);
    // cot va gate cung mot nguon su that
    for (const row of [
      { AllowEdit: false },
      { AllowEdit: true },
      { OrganizeId: '*' },
      { OrganizeId: 'org1' },
      {},
    ]) {
      expect(allowEditBlocksEdit(row)).toBe(
        knownFlagCellLabel('AllowEdit', row.AllowEdit, row) === 'Không',
      );
    }
  });

  it('BaseCrudClient: openEdit guard truoc preload + nut Sua disabled/title, Them/Xoa khong gate', () => {
    const src = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(src).toContain('editGateAllowEdit?: boolean;');
    expect(src).toContain('export function allowEditBlocksEdit(');
    const guard = src.indexOf('if (config.editGateAllowEdit && allowEditBlocksEdit(row)) {');
    expect(guard).toBeGreaterThan(src.indexOf('async function openEdit(row: Row) {'));
    expect(guard).toBeLessThan(src.indexOf('config.formAction', guard));
    expect(src).toContain("setError('Bản ghi này không cho phép sửa (Cho phép sửa: Không).');");
    expect(src).toContain(
      'disabled={Boolean(config.editGateAllowEdit && allowEditBlocksEdit(row))}',
    );
    expect(src).toContain(
      "'Bản ghi này không cho phép sửa (Cho phép sửa: Không)'",
    );
    // openAdd/deleteRow khong bi gate (goc btn_add khong check)
    const add = src.slice(src.indexOf('function openAdd()'), src.indexOf('async function openEdit'));
    expect(add).not.toContain('allowEditBlocksEdit');
  });
});
