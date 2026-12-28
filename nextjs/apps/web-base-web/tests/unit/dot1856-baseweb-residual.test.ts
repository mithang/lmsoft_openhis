import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) =>
    v === null || v === undefined || v === '' ? '—' : String(v),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { cellDisplayValue, type BaseField } from '@/components/BaseCrudClient';
import { derivedColumnValue, rowAllowEdit } from '@/lib/derived-column';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1856 — residual AllowEdit còn lại sau dot-1815 (ItemsData)
 * + dot-1842 (Organize): lưới HOSP SysTCMSyndrome/Index cột
 * AllowEdit "Cho phép sửa" hiện thật nhưng formatter suy từ
 * rowData.OrganizeId (`!(!!!OrganizeId || OrganizeId === '*')`
 * toggle-on/off), API SysTCMSyndrome_GetGridJson trả entity
 * gồm OrganizeId, không có AllowEdit. Nay thêm cơ chế cột suy
 * lib/derived-column + field cột-only hideInForm ở trang
 * chung-hau-dong-y (sau wb, trước px như thứ tự gốc
 * wb/AllowEdit/zt), valueLabels true Được sửa/false+''
 * Không được sửa. Kèm chặn nút Sửa generic khi AllowEdit
 * false đúng btn_edit gốc TCM/Organize/ItemsData (return lặng
 * khi toggle-off): rowAllowEdit gom nguồn derived (TCM) và
 * bool API (Organize/ItemsData), trang không khai AllowEdit
 * không chặn. SysDiagnosis formatter giống hệt nhưng cột
 * hidden:true + check btn_edit đã comment nên không port.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, không đụng
 * Application keyword/sn onkeyup (parent quyết), pin
 * formFields(config.fields) giữ 8.
 */
const TCM_PAGE = 'src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx';
const EXACT =
  "{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, derived: { sourceField: 'OrganizeId', kind: 'allowEditByOrganizeId' }, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }";
const SPEC = { sourceField: 'OrganizeId', kind: 'allowEditByOrganizeId' } as const;

describe('dot-1856 AllowEdit suy TCM + chặn Sửa theo AllowEdit', () => {
  it('provenance: formatter TCM suy OrganizeId + btn_edit chặn toggle-off; Diagnosis cột ẩn/check comment; entity có OrganizeId', () => {
    const grid = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysTCMSyndrome/Index.cshtml',
    );
    expect(grid).toContain('label: "Cho phép sửa", name: "AllowEdit"');
    expect(grid).toContain(
      "return !(!!!rowData.OrganizeId || rowData.OrganizeId === '*') ?",
    );
    expect(grid).toContain("if (AllowEdit.indexOf('fa-toggle-off') >= 0)");
    const diagnosis = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysDiagnosis/Index.cshtml',
    );
    expect(diagnosis).toContain('name: "AllowEdit", width: 60, align: "left",hidden: true');
    expect(diagnosis).toContain('//if (AllowEdit.indexOf');
    const entity = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysTCMSyndromeEntity.cs',
    );
    expect(entity).toContain('public string OrganizeId { get; set; }');
    for (const view of ['Organize', 'ItemsData']) {
      const src = readRepo(
        `nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/${view}/Index.cshtml`,
      );
      expect(src, view).toContain("if (AllowEdit.indexOf('fa-toggle-off') >= 0)");
    }
  });

  it('FE: trang TCM có AllowEdit suy exact sau wb trước px, listAction giữ nguyên, chan-doan không có cột ẩn', () => {
    const src = read(TCM_PAGE);
    expect(src).toContain("listAction: 'SysTCMSyndrome_GetGridJson'");
    expect(src.split(EXACT).length - 1).toBe(1);
    const wbAt = src.indexOf("{ name: 'wb'");
    const allowAt = src.indexOf(EXACT);
    const pxAt = src.indexOf("{ name: 'px'");
    expect(wbAt).toBeGreaterThanOrEqual(0);
    expect(allowAt).toBeGreaterThan(wbAt);
    expect(pxAt).toBeGreaterThan(allowAt);
    expect(read('src/app/du-lieu-co-ban/chan-doan/page.tsx')).not.toContain(
      "name: 'AllowEdit'",
    );
  });

  it('derivedColumnValue + cellDisplayValue: OrganizeId cơ sở Được sửa, rỗng/*/thiếu Không được sửa', () => {
    const field: Pick<BaseField, 'name' | 'valueLabels'> = {
      name: 'AllowEdit',
      valueLabels: {
        true: 'Được sửa',
        false: 'Không được sửa',
        '': 'Không được sửa',
      },
    };
    for (const [row, expected] of [
      [{ OrganizeId: 'org-1' }, 'Được sửa'],
      [{ OrganizeId: '*' }, 'Không được sửa'],
      [{ OrganizeId: '' }, 'Không được sửa'],
      [{ OrganizeId: null }, 'Không được sửa'],
      [{}, 'Không được sửa'],
    ] as const) {
      expect(cellDisplayValue(field, derivedColumnValue(SPEC, row))).toBe(expected);
    }
  });

  it('rowAllowEdit: derived TCM, bool API Organize/ItemsData, không khai field thì không chặn', () => {
    const derivedFields = [{ name: 'AllowEdit', hideInForm: true, derived: SPEC }];
    expect(rowAllowEdit(derivedFields, { OrganizeId: 'org-1' })).toBe(true);
    expect(rowAllowEdit(derivedFields, { OrganizeId: '*' })).toBe(false);
    expect(rowAllowEdit(derivedFields, {})).toBe(false);
    const boolFields = [{ name: 'AllowEdit', hideInForm: true }];
    expect(rowAllowEdit(boolFields, { AllowEdit: true })).toBe(true);
    expect(rowAllowEdit(boolFields, { AllowEdit: 'true' })).toBe(true);
    expect(rowAllowEdit(boolFields, { AllowEdit: 1 })).toBe(true);
    expect(rowAllowEdit(boolFields, { AllowEdit: false })).toBe(false);
    expect(rowAllowEdit(boolFields, { AllowEdit: null })).toBe(false);
    expect(rowAllowEdit(boolFields, {})).toBe(false);
    expect(rowAllowEdit([{ name: 'zt' }], { AllowEdit: false })).toBeUndefined();
    expect(
      rowAllowEdit([{ name: 'AllowEdit' }], { AllowEdit: false }),
    ).toBeUndefined();
  });

  it('client nối cột suy + disabled nút Sửa, pin formFields=8, blocked vắng ở trang TCM', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('derivedColumnValue(c.derived, row)');
    expect(client).toContain('disabled={writeBusy || rowAllowEdit(config.fields, row) === false}');
    expect(client.split('formFields(config.fields)').length - 1).toBe(8);
    const src = read(TCM_PAGE);
    for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(src, blocked).not.toContain(`name: '${blocked}'`);
    }
  });
});
