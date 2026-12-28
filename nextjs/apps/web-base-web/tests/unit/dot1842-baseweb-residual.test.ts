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
import { sanitizeBasePayload } from '@/lib/base-actions';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1842 — (1) residual: cột AllowEdit Organize gốc chưa có ở
 * FE: grid HOSP Organize/Index colModel CategoryCode/AllowEdit
 * ('Cho phép sửa', formatter cellvalue == 1 ? toggle-on :
 * toggle-off)/TelePhone, btn_edit chặn khi toggle-off (cơ sở
 * gốc); API Organize_GetTreeGridJson set AllowEdit =
 * Id != topOrgId trên SysOrganizeVO (bool). 2 trang FE dùng
 * Organize_GetTreeGridJson (co-so, co-so/chi-tiet) thiếu cột
 * này (dot-1815 đã làm tương tự cho ItemsData). Nay thêm field
 * cột-only hideInForm sau CategoryCode (đúng thứ tự gốc)
 * valueLabels true Được sửa/false+'' Không được sửa. Chỉ hiển
 * thị, không vào form/payload, actions giữ nguyên.
 * (2) fix-forward bắt buộc verify dot-1829 CONDITIONAL PASS:
 * entity.ybksbm=null (xóa mã khoa quốc gia selector Occupation)
 * bị sanitizeBasePayload bỏ vì 'ybksbm' chưa trong allowlist
 * null-clear base-actions.ts — nay thêm vào + comment; null ở
 * cấp cao nhất/trong mảng vẫn bị bỏ. Ghi chú "không sửa
 * base-actions.ts" của dot-1829 đã sửa ở test dot1829.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, không đụng
 * Application keyword/sn onkeyup (parent quyết), pin
 * formFields(config.fields) giữ 8.
 */
const PAGES = ['src/app/co-so/page.tsx', 'src/app/co-so/chi-tiet/page.tsx'];
const EXACT =
  "{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }";

describe('dot-1842 AllowEdit Organize + fix-forward ybksbm null-clear', () => {
  it('provenance: formatter AllowEdit Organize Index gốc + API/VO set bool Id != topOrgId', () => {
    const grid = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Organize/Index.cshtml',
    );
    expect(grid).toContain('label: "Cho phép sửa", name: "AllowEdit"');
    expect(grid).toContain('return cellvalue == 1 ?');
    expect(grid).toContain('fa-toggle-on');
    expect(grid).toContain('fa-toggle-off');
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs',
    );
    expect(api).toContain('item.AllowEdit = item.Id != topOrgId;');
    const vo = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysOrganizeVO.cs',
    );
    expect(vo).toContain('public bool AllowEdit { get; set; }');
  });

  it('FE: đúng 2 trang cơ sở có AllowEdit exact sau CategoryCode trước ybxzqhCode, listAction giữ nguyên', () => {
    for (const page of PAGES) {
      const src = read(page);
      expect(src, page).toContain("listAction: 'Organize_GetTreeGridJson'");
      expect(src.split(EXACT).length - 1, page).toBe(1);
      const categoryAt = src.indexOf("{ name: 'CategoryCode'");
      const allowAt = src.indexOf(EXACT);
      const ybAt = src.indexOf("{ name: 'ybxzqhCode'");
      expect(categoryAt, page).toBeGreaterThanOrEqual(0);
      expect(allowAt, page).toBeGreaterThan(categoryAt);
      expect(ybAt, page).toBeGreaterThan(allowAt);
    }
  });

  it('cellDisplayValue: true Được sửa, false/null/rỗng Không được sửa, mã lạ giữ nguyên', () => {
    const field: Pick<BaseField, 'name' | 'valueLabels'> = {
      name: 'AllowEdit',
      valueLabels: {
        true: 'Được sửa',
        false: 'Không được sửa',
        '': 'Không được sửa',
      },
    };
    expect(cellDisplayValue(field, true)).toBe('Được sửa');
    expect(cellDisplayValue(field, false)).toBe('Không được sửa');
    expect(cellDisplayValue(field, null)).toBe('Không được sửa');
    expect(cellDisplayValue(field, undefined)).toBe('Không được sửa');
    expect(cellDisplayValue(field, '')).toBe('Không được sửa');
    expect(cellDisplayValue(field, '9')).toBe('9');
  });

  it('fix-forward verify dot-1829: sanitize giữ entity.ybksbm null, null cấp cao/trong mảng vẫn bỏ', () => {
    expect(sanitizeBasePayload({ entity: { ybksbm: null } })).toEqual({
      entity: { ybksbm: null },
    });
    expect(sanitizeBasePayload({ ybksbm: null })).toEqual({});
    expect(
      sanitizeBasePayload({ rows: [{ entity: { ybksbm: null } }] }),
    ).toEqual({ rows: [{ entity: {} }] });
    expect(read('src/lib/base-actions.ts')).toContain("'ybksbm'");
    expect(read('tests/unit/dot1829-baseweb-residual.test.ts')).not.toContain(
      "không sửa\n * base-actions.ts",
    );
  });

  it('pin formFields=8, blocked vắng mặt ở 2 trang cơ sở', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client.split('formFields(config.fields)').length - 1).toBe(8);
    for (const page of PAGES) {
      const src = read(page);
      for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
        expect(src, `${page}:${blocked}`).not.toContain(`name: '${blocked}'`);
      }
    }
  });
});
