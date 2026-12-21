import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isDeniedAutoColumn } from '@/lib/emr-ui-helpers';

/**
 * dot-1369 (rà soát cuối, chồng dot-1368 279b647c2): grep toàn web-emr hiển
 * thị organizeId/topOrganizeId/LastModifierCode/CreatorCode/AppId ngoài
 * logic/payload/key. Chỗ hiển thị kỹ thuật còn lại duy nhất: cột "Ứng dụng"
 * (r.appId) ở /module — render tường minh của trường đã nằm denylist
 * dot-1344/1356, cùng pattern residual dot-1360/1363/1368. Bỏ cột, giữ
 * Tên mục/Mã/Đường dẫn gốc/Trạng thái và appId trong MenuNode schema.
 * Các hit còn lại đều là comment/logic tra org/payload envelope/schema/
 * type; hiển thị generic đã qua denylist (pickColumns/detailEntries/dt/
 * h3 lồng), EntityForm giữ trường sửa (ranh giới dot-1356), tên tổ chức
 * (organizeName) giữ nguyên.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(p);
    return e.name.endsWith('.tsx') ? [p] : [];
  });
}

describe('dot-1369 — EMR ẩn mã kỹ thuật còn lại (AppId /module)', () => {
  it('cả 5 trường kỹ thuật nằm trong denylist dot-1344/1356', () => {
    for (const k of ['OrganizeId', 'organizeId', 'TopOrganizeId', 'topOrganizeId', 'CreatorCode', 'LastModifierCode', 'AppId', 'appId']) {
      expect(isDeniedAutoColumn(k)).toBe(true);
    }
  });

  it('/module bỏ cột Ứng dụng (AppId), giữ cột nghiệp vụ còn lại', () => {
    const src = read('src/app/module/page.tsx');
    expect(src).not.toContain("key: 'appId'");
    expect(src).not.toContain('r.appId');
    expect(src).toContain("header: 'Tên mục'");
    expect(src).toContain("header: 'Mã'");
    expect(src).toContain("header: 'Đường dẫn gốc'");
    expect(src).toContain("header: 'Trạng thái'");
    expect(src).toContain('dot-1369: bỏ cột Ứng dụng');
  });

  it('appId/organizeId vẫn giữ trong MenuNode schema/payload', () => {
    const menu = read('src/lib/menu.ts');
    // dot-2134: needle cũ stale — schema đã sang optStr
    // (dot-2076: chuỗi/số hữu hạn -> chuỗi, sai kiểu -> null,
    // null/thiếu giữ nguyên), chặt hơn nullable trần từng ném
    // vỡ cả menu vì 1 field; appId/organizeId vẫn trong schema.
    expect(menu).toContain('appId: optStr,');
    expect(menu).toContain('organizeId: optStr,');
    expect(menu).not.toContain('appId: z.string().nullable().optional()');
    expect(menu).not.toContain('organizeId: z.string().nullable().optional()');
  });

  it('không tsx nào còn render tường minh mã tổ chức/AppId', () => {
    for (const file of tsxFiles(join(root, 'src'))) {
      const src = readFileSync(file, 'utf8');
      expect(src, file).not.toMatch(/render:[^}]*\.(appId|organizeId|topOrganizeId|CreatorCode|LastModifierCode)\b/);
      expect(src, file).not.toMatch(/<dd>\{[^}]*\.(organizeId|topOrganizeId|appId)\b/);
    }
  });

  it('tên tổ chức vẫn hiển thị (không strip nhầm organizeName)', () => {
    expect(read('src/app/nguoi-dung/UsersClient.tsx')).toContain('text(r.organizeName)');
    expect(read('src/components/RealMenu.tsx')).toContain('payload.organizeName');
  });
});
