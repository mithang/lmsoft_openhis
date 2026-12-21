import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveChargeOrganizeId } from '@/lib/charge-items';
import { resolveStaffOrganizeId } from '@/lib/staff';
import { resolveUserOrganizeId } from '@/lib/users';

/**
 * dot-1750 OR residual (stacked dot-1742 ae368234d, base V2.2
 * 544f734ca; verify dot-1742 PASS tĩnh, không fix-forward bắt buộc).
 * FE/BFF org-scope tĩnh, không backend:
 * - staff (nhân viên) + charge-items (hạng mục phí mẫu phí) thiếu org
 *   session fallback org demo -> đọc dữ liệu cơ sở khác; dictionary
 *   dot-1418/1556/1623 đã fail-closed không demo. Bỏ fallback, thiếu
 *   org throw trước upstream; staff ?? cũ để org toàn khoảng trắng
 *   che organizeId thật -> trim-pick như charge.
 * - users/baseapi menu/dictionary cqfs+relative-type cùng lỗi ??
 *   khoảng trắng -> trim-pick.
 * - menu route + chon-co-so fallback orgs[0]: org session không khớp
 *   danh sách thì gắn tên cơ sở đầu tiên (sai cơ sở) -> null/'—',
 *   khớp trim/không phân biệt hoa-thường.
 * - parity/patients/trang chủ parityOperator trim-pick (or-api
 *   fallback demo giữ nguyên residual union, không chạm).
 * Không or-api/Shell/HO71/allowlist/backend, không quyết Lưu mẫu
 * phí/BedCode, không probe GetNewFieldUniqueValueDB.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1750 staff/charge org fail-closed', () => {
  it('không còn DEMO fallback, guard throw trước upstream', () => {
    const staff = read('src/lib/staff.ts');
    const charge = read('src/lib/charge-items.ts');
    expect(staff).not.toContain('DEMO_ORGANIZE_ID');
    expect(charge).not.toContain('DEMO_ORGANIZE_ID');
    expect(staff).toContain("if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');");
    expect(charge).toContain("if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');");
    expect(staff.indexOf('thiếu mã tổ chức')).toBeLessThan(staff.indexOf('getHisDoctor(organizeId)'));
    expect(charge.indexOf('thiếu mã tổ chức')).toBeLessThan(
      charge.indexOf('getChargeItemPage(organizeId, opts)'),
    );
  });

  it('logic resolve: top trim trước, khoảng trắng không che org thật, thiếu -> rỗng', () => {
    for (const resolve of [resolveStaffOrganizeId, resolveChargeOrganizeId, resolveUserOrganizeId]) {
      expect(resolve({ topOrganizeId: ' org-a ', organizeId: 'org-b' } as never)).toBe('org-a');
      expect(resolve({ topOrganizeId: ' ', organizeId: ' org-b ' } as never)).toBe('org-b');
      expect(resolve({ topOrganizeId: '', organizeId: null } as never)).toBe('');
      expect(resolve({} as never)).toBe('');
    }
  });
});

describe('dot-1750 trim-pick org còn lại', () => {
  it('users/baseapi/dictionary hết ?? khoảng trắng', () => {
    expect(read('src/lib/users.ts')).not.toContain('operator.topOrganizeId ?? operator.organizeId');
    const baseapi = read('src/lib/baseapi.ts');
    const menuFn = baseapi.slice(baseapi.indexOf('export async function getMenuListbyAppId'));
    expect(menuFn).toContain('operator.topOrganizeId?.trim()');
    expect(menuFn).not.toContain('operator.topOrganizeId ?? operator.organizeId');
    for (const p of [
      'src/app/api/dictionary/cqfs/route.ts',
      'src/app/api/dictionary/relative-type/route.ts',
    ]) {
      const route = read(p);
      expect(route).toContain('operator.topOrganizeId?.trim()');
      expect(route).not.toContain('operator.topOrganizeId ?? operator.organizeId');
      expect(route).toContain('status: 502');
    }
  });

  it('parity/patients/trang chủ trim-pick, không ?? trần', () => {
    for (const p of [
      'src/app/api/or/parity/route.ts',
      'src/app/api/or/patients/route.ts',
      'src/app/page.tsx',
    ]) {
      const src = read(p);
      expect(src).toContain('operator.organizeId?.trim() || operator.topOrganizeId?.trim()');
      expect(src).not.toContain('operator.organizeId ?? operator.topOrganizeId');
    }
  });
});

describe('dot-1750 tên cơ sở không fallback orgs[0]', () => {
  it('menu route: không khớp -> null, trim-pick organizeId', () => {
    const route = read('src/app/api/menu/route.ts');
    expect(route).not.toContain('orgs[0]');
    expect(route).toContain('operator.topOrganizeId?.trim()');
    expect(route).toContain('[o.organizeId, o.topOrganizeId]');
    expect(route).toContain('matchedOrg?.name?.trim() ? matchedOrg.name.trim() : null');
  });

  it('chon-co-so: khớp session trim/case-insensitive, không orgs[0]', () => {
    // dot-2232: logic khớp chuyển sang lib/org-choose.ts (resolveOrgChooseState),
    // semantics dot-1750 giữ nguyên; page chỉ còn wiring + plainCellText.
    const page = read('src/app/chon-co-so/page.tsx');
    const helper = read('src/lib/org-choose.ts');
    expect(page).not.toContain('orgs[0]');
    expect(helper).toContain('sessionOrgIds.includes(o.organizeId.trim().toLowerCase())');
    expect(helper).toContain('sessionOrgIds.includes(o.topOrganizeId.trim().toLowerCase())');
    expect(page).toContain('plainCellText(org?.name)');
  });
});
