import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  clampRolePage,
  rolePageCount,
  roleTotal,
  ROLE_PAGE_SIZE,
} from '@/lib/sso-admin-shared';

/**
 * dot-2037 Partial: RoleClient cố định page 1/rows 100 + bỏ qua
 * records — backend GetRoleGridJson Skip/Take thật nên vai trò thứ
 * 101+ không xem/sửa được, dòng "Tổng số" hiện số dòng trang đầu
 * như tổng thật. Nay phân trang thật theo records (tìm về trang 1,
 * chuyển trang/lưu/xóa giữ từ khóa đã áp dụng, xóa cuối trang cuối
 * tải lại trang cuối thật).
 */
const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2037 web-sso vai trò phân trang', () => {
  it('số trang/kẹp trang từ tổng thật, tổng hỏng lùi 1', () => {
    expect(ROLE_PAGE_SIZE).toBe(100);
    expect(rolePageCount(0)).toBe(1);
    expect(rolePageCount(100)).toBe(1);
    expect(rolePageCount(101)).toBe(2);
    expect(rolePageCount(250)).toBe(3);
    expect(rolePageCount(Number.NaN)).toBe(1);
    expect(clampRolePage(0, 250)).toBe(1);
    expect(clampRolePage(2, 250)).toBe(2);
    expect(clampRolePage(99, 250)).toBe(3);
    expect(clampRolePage(Number.NaN, 250)).toBe(1);
  });

  it('tổng từ records, records vắng/hỏng/nhỏ hơn dòng thật thì lùi dòng thật', () => {
    expect(roleTotal(250, 100)).toBe(250);
    expect(roleTotal(37, 37)).toBe(37);
    expect(roleTotal(undefined, 100)).toBe(100);
    expect(roleTotal(Number.NaN, 3)).toBe(3);
    expect(roleTotal(-5, 3)).toBe(3);
    expect(roleTotal(2, 3)).toBe(3);
    expect(roleTotal('250', 100)).toBe(100);
    expect(roleTotal(0, 0)).toBe(0);
  });

  it('UI gửi page theo trang đang xem, có nút chuyển trang, không còn cố định trang 1', () => {
    const client = src('app/quan-tri/vai-tro/RoleClient.tsx');
    expect(client).toContain('keyword: kw, page: wanted, rows: ROLE_PAGE_SIZE');
    expect(client).toContain('data-testid="role-prev"');
    expect(client).toContain('data-testid="role-next"');
    expect(client).toContain('loadRoles(keyword, 1)');
    expect(client).toContain('loadRoles(appliedKeyword, rolePage)');
    expect(client).not.toContain('page: 1, rows: 100');
    expect(client).not.toContain('Tổng số: {roles.length}');
  });
});
