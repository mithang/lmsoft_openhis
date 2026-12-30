import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { baseRowSchemaForAction } from '@/lib/base-api';
import { pageClientRows } from '@/lib/client-paging';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

/**
 * Vòng 16 S3 — sẵn sàng live L3 họ F2 từ điển LC-011..023.
 * Khóa: allowlist/schema 9 action, phân trang phía trình duyệt cho
 * hai lưới trả toàn bộ danh sách (D8), chữ trạng thái cạnh hộp kiểm
 * (D7), placeholder Tên/Mã đúng Index gốc, và nhóm điều kiện tìm
 * kiếm backend không lọt mục loại khác (LC-014).
 */
const tuDien = readApp('src/app/tu-dien/page.tsx');
const sysItems = readApp('src/app/du-lieu-co-ban/sys-items/page.tsx');
const crud = readApp('src/components/BaseCrudClient.tsx');
const detailRepo = readRepo(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysItemsDetailRepo.cs',
);

describe('vòng 16 S3 L3 — route/schema 9 action họ F2', () => {
  it('allowlist đủ 7 action đọc đúng kind, 2 action ghi ack, không bịa xóa', () => {
    expect(BASE_READ_ACTIONS['ItemsData_GetSelectJson']).toBe('rows');
    expect(BASE_READ_ACTIONS['ItemsData_GetGridJson']).toBe('paged');
    expect(BASE_READ_ACTIONS['ItemsData_GetFormJson']).toBe('row');
    expect(BASE_READ_ACTIONS['ItemsType_GetTreeSelectJson']).toBe('rows');
    expect(BASE_READ_ACTIONS['ItemsType_GetTreeJson']).toBe('rows');
    expect(BASE_READ_ACTIONS['ItemsType_GetTreeGridJson']).toBe('paged');
    expect(BASE_READ_ACTIONS['ItemsType_GetFormJson']).toBe('row');
    expect(BASE_WRITE_ACTIONS['ItemsData_SubmitForm']).toBe('ack');
    expect(BASE_WRITE_ACTIONS['ItemsType_SubmitForm']).toBe('ack');
    expect(BASE_WRITE_ACTIONS['ItemsData_DeleteForm']).toBeUndefined();
    expect(BASE_WRITE_ACTIONS['ItemsType_DeleteForm']).toBeUndefined();
  });

  it('schema form typed fail-closed: bản ghi đúng qua, rác bị chặn', () => {
    const audit = {
      CreatorCode: '000000',
      CreateTime: '2026-12-01 08:00:00',
      LastModifyTime: null,
      LastModifierCode: null,
      zt: '1',
    };
    const data = {
      Id: 'item-1', TopOrganizeId: '*', OrganizeId: '*', ItemId: 'type-1',
      ParentId: null, Name: 'Nam', Code: '1', Description: null, px: 1, ...audit,
    };
    expect(baseRowSchemaForAction('ItemsData_GetFormJson').parse(data)).toEqual(data);
    expect(() =>
      baseRowSchemaForAction('ItemsData_GetFormJson').parse({ ...data, px: 1.5 }),
    ).toThrow();
    const type = {
      Id: 'type-1', ParentId: null, Name: 'Giới tính', Code: 'Sex',
      Description: null, px: null, ...audit, zt: '0',
    };
    expect(baseRowSchemaForAction('ItemsType_GetFormJson').parse(type)).toEqual(type);
    expect(() =>
      baseRowSchemaForAction('ItemsType_GetFormJson').parse({ Id: 'type-1' }),
    ).toThrow();
  });
});

describe('vòng 16 S3 L3 — phân trang lưới trả toàn bộ danh sách (D8)', () => {
  const rows = Array.from({ length: 45 }, (_, i) => ({ Id: `r${i + 1}` }));

  it('trang 1/2/3 cắt đúng lát 20/20/5, tổng giữ số dòng thật', () => {
    expect(pageClientRows(rows, 1, 20).rows.map((r) => r.Id)).toEqual(
      rows.slice(0, 20).map((r) => r.Id),
    );
    expect(pageClientRows(rows, 2, 20).rows[0].Id).toBe('r21');
    expect(pageClientRows(rows, 3, 20).rows).toHaveLength(5);
    expect(pageClientRows(rows, 3, 20).total).toBe(45);
  });

  it('rỗng và trang vượt cuối trung thực, tham số rác lùi trang 1', () => {
    expect(pageClientRows([], 1, 20)).toEqual({ rows: [], total: 0 });
    expect(pageClientRows(rows, 4, 20)).toEqual({ rows: [], total: 45 });
    expect(pageClientRows(rows, 0, 20).rows[0].Id).toBe('r1');
    expect(pageClientRows(rows, Number.NaN, 0).rows).toHaveLength(20);
  });

  it('hai trang từ điển bật clientPaging, component cắt lát khi cờ bật', () => {
    for (const page of [tuDien, sysItems]) {
      expect(page).toContain('clientPaging: true');
      expect(page).toContain("keywordPlaceholder: 'Tên/Mã'");
    }
    expect(crud).toContain('pageClientRows(norm.rows, p, pageSize)');
    expect(crud).toContain('clientPaging?: boolean');
  });
});

describe('vòng 16 S3 L3 — biểu mẫu đọc rõ trạng thái (D7)', () => {
  it('hộp kiểm zt kèm chữ Đang dùng/Ngừng dùng theo trạng thái', () => {
    expect(crud).toContain("f.name === 'zt' ? (");
    expect(crud).toContain("'Đang dùng'");
    expect(crud).toContain("'Ngừng dùng'");
  });

  it('tên/mã bắt buộc, loại bắt buộc, loại cha không bắt buộc giữ nguyên', () => {
    expect(tuDien).toContain(
      "name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true",
    );
    expect(sysItems).not.toContain(
      "name: 'ParentId', label: 'Loại cha', type: 'select', required: true",
    );
    for (const page of [tuDien, sysItems]) {
      expect(page).toContain("name: 'Name'");
      expect(page).toContain("name: 'Code'");
      expect(page).not.toContain('deleteAction');
    }
  });
});

describe('vòng 16 S3 L3 — tìm kiếm lưới mục không lọt loại khác (LC-014)', () => {
  it('backend nhóm (tên HOẶC mã) trong một And, giữ lọc loại + dùng chung', () => {
    expect(detailRepo).toContain(
      'expression.And(t => t.Name.Contains(keyword) || t.Code.Contains(keyword))',
    );
    expect(detailRepo).not.toContain(
      'expression.Or(t => t.Code.Contains(keyword))',
    );
    expect(detailRepo).toContain('t.ItemId == itemId');
    expect(detailRepo).toContain('t.OrganizeId == "*"');
  });
});
