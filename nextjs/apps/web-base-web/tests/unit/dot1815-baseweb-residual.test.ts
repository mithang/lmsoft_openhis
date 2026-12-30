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

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1815 — cột AllowEdit ItemsData gốc chưa có ở FE: grid HOSP
 * ItemsData/Index colModel Name/Code/AllowEdit('Cho phép sửa',
 * formatter cellvalue == 1 ? toggle-on : toggle-off)/Description;
 * controller gốc + API ItemsData_GetGridJson set
 * AllowEdit = OrganizeId != "*" trên SysItemsDetailVO (bool).
 * 4 trang FE dùng ItemsData_GetGridJson (tu-dien, ma-loi,
 * phuong-thuc-tra-tien-mat, tinh-chat-benh-nhan) thiếu cột này.
 * Nay thêm field cột-only hideInForm sau Code (đúng thứ tự gốc)
 * valueLabels true Được sửa/false+'' Không được sửa ('' phủ
 * nhánh ScopeOrg='*' API trả entity không có AllowEdit — mục
 * chung OrganizeId='*' gốc toggle-off). Chỉ hiển thị, không vào
 * form/payload, options/required/actions giữ nguyên.
 * Verify dot-1808 CONDITIONAL PASS không fix-forward code bắt
 * buộc; union base-actions.ts parent resolve, không sửa file đó.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, pin
 * formFields(config.fields) giữ 8.
 *
 * VÒNG 20 S1 ĐẢO QUYẾT ĐỊNH NÀY: grid/controller trích ở trên là
 * bản HOSP theo tổ chức; Base Web gốc (ItemsData/Index.cshtml +
 * ItemsDataController.SubmitForm ép OrganizeId='*') không có cột
 * hay chặn AllowEdit — mục dùng chung là đối tượng quản trị của
 * portal này và sửa được. BFF ép orgScope='*' nên API không set
 * AllowEdit, cột dot-1815 hiện "Không được sửa" mọi dòng và nút
 * Sửa bị khóa vĩnh viễn (LC-016 PARTIAL). Đã bỏ field khỏi 4
 * trang; test dưới khóa trạng thái mới, provenance HOSP giữ để
 * đối chiếu. Chi tiết: docs/round20-s1-dict-edit.md.
 */
const PAGES = [
  'src/app/tu-dien/page.tsx',
  'src/app/du-lieu-co-ban/ma-loi/page.tsx',
  'src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx',
  'src/app/du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx',
];
const EXACT =
  "{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }";

describe('dot-1815 AllowEdit ItemsData — vòng 20 S1 bỏ cột HOSP khỏi Base Web', () => {
  it('provenance: formatter AllowEdit Index gốc + API/VO set bool OrganizeId != *', () => {
    const grid = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/ItemsData/Index.cshtml',
    );
    expect(grid).toContain('label: "Cho phép sửa", name: "AllowEdit"');
    expect(grid).toContain('return cellvalue == 1 ?');
    expect(grid).toContain('fa-toggle-on');
    expect(grid).toContain('fa-toggle-off');
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    );
    expect(api).toContain('item.AllowEdit = item.OrganizeId != "*";');
    const vo = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysItemsDetailVO.cs',
    );
    expect(vo).toContain('public bool AllowEdit { get; set; }');
  });

  it('FE vòng 20 S1: 4 trang ItemsData không còn AllowEdit, Code trước ItemId, listAction giữ nguyên', () => {
    for (const page of PAGES) {
      const src = read(page);
      expect(src, page).toContain("listAction: 'ItemsData_GetGridJson'");
      expect(src, page).not.toContain(EXACT);
      expect(src, page).not.toContain("name: 'AllowEdit'");
      const codeAt = src.indexOf("{ name: 'Code', label: 'Mã mục'");
      const itemAt = src.indexOf("{ name: 'ItemId'");
      expect(codeAt, page).toBeGreaterThanOrEqual(0);
      expect(itemAt, page).toBeGreaterThan(codeAt);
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

  it('pin formFields=8, blocked vắng mặt ở 4 trang', () => {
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
