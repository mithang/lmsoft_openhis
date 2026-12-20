import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractItemDetailsItems } from '@/lib/cyfs-dictionary';
import { extractDepartmentItems } from '@/lib/department-dictionary';
import { parseNotchGradeList, ztLabel } from '@/lib/or-enum-labels';
import { resolveUserTokenContext } from '@/lib/user-token';

/**
 * dot-1763 OR residual (stacked dot-1750 f825bcf02, base V2.2
 * 544f734ca; verify dot-1750 PASS tĩnh 20/20, không fix-forward bắt
 * buộc — note menu route chỉ khớp o.organizeId được sửa ở đây).
 * FE/BFF tĩnh, không backend:
 * - menu route khớp cả topOrganizeId của org như chon-co-so, tên
 *   toàn khoảng trắng -> null (không fallback org đầu danh sách).
 * - user-token GetUserToken: ?? cũ để userCode/topOrganizeId toàn
 *   khoảng trắng che userName/organizeId thật, org khoảng trắng gửi
 *   AuthCenter, khóa cache chưa trim -> trim-pick + guard thiếu
 *   account/org trước upstream (caller users/menu đã guard org).
 * - dictionary cqfs/department pick camel ?? Pascal: alias camel
 *   ''/khoảng trắng che alias Pascal thật -> mục/khoa bị bỏ oan;
 *   department zt '' là vắng mặt (backend đã lọc zt='1'), zt khác
 *   '1' vẫn bỏ, lọc org session nguyên.
 * - catalog cấp vết mổ Code/Name '' che code/name thật -> trim-pick.
 * - zt mẫu phí DTO string: 'True'/'False' (.NET bool ToString) qua
 *   map true/false thường thành mã chưa xác minh -> khớp
 *   không phân biệt hoa/thường, chỉ nhãn chi tiết/grid mẫu phí.
 * - baseapi getMenuListbyAppId userId toàn khoảng trắng qua guard
 *   -> trim (không đụng svcOrganizeId fallback, chờ quyết cùng union).
 * Không or-api/Shell/HO71/allowlist/backend, không quyết Lưu mẫu
 * phí/BedCode, không probe GetNewFieldUniqueValueDB.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1763 user-token trim-pick/guard', () => {
  it('khoảng trắng không che account/org/userName thật, khóa cache đã trim', () => {
    expect(
      resolveUserTokenContext({
        userId: ' u1 ',
        userCode: ' ',
        userName: ' bacsi ',
        topOrganizeId: ' ',
        organizeId: ' org-b ',
      } as never),
    ).toEqual({ account: 'bacsi', organizeId: 'org-b', userName: 'bacsi', cacheKey: 'u1@org-b' });
    expect(
      resolveUserTokenContext({
        userCode: ' 000000 ',
        userName: ' ',
        topOrganizeId: ' org-a ',
        organizeId: 'org-b',
      } as never),
    ).toEqual({ account: '000000', organizeId: 'org-a', userName: '000000', cacheKey: '000000@org-a' });
  });

  it('thiếu account/org throw trước upstream, hết ?? trần', () => {
    expect(() => resolveUserTokenContext({ userCode: ' ', userName: '' } as never)).toThrow(
      'thiếu mã người dùng',
    );
    expect(() =>
      resolveUserTokenContext({ userCode: 'a', topOrganizeId: ' ', organizeId: null } as never),
    ).toThrow('thiếu mã tổ chức');
    const src = read('src/lib/user-token.ts');
    expect(src).not.toContain('operator.userCode ?? operator.userName');
    expect(src).not.toContain("operator.topOrganizeId ?? ''");
    expect(src.indexOf('resolveUserTokenContext(operator)')).toBeLessThan(
      src.indexOf("'/api/Auth/GetUserToken'"),
    );
  });
});

describe('dot-1763 dictionary alias rỗng + department zt', () => {
  it('cqfs: code/name/type/items camel rỗng không che PascalCase thật', () => {
    expect(
      extractItemDetailsItems(
        [
          { type: ' ', Type: 'cqfs', items: [], Items: [{ code: '', Code: '1', name: ' ', Name: 'Một' }] },
          { type: 'cqfs', items: [{ code: '2', name: 'Hai' }] },
        ],
        'cqfs',
      ),
    ).toEqual([
      { code: '1', name: 'Một' },
      { code: '2', name: 'Hai' },
    ]);
  });

  it('department: alias rỗng không che thật, zt rỗng là vắng, zt 0 vẫn bỏ, org khác vẫn bỏ', () => {
    expect(
      extractDepartmentItems(
        [
          { code: '', Code: 'K01', name: ' ', Name: 'Khoa một', organizeId: ' ', OrganizeId: 'org-a', zt: '', Zt: '1' },
          { code: 'K02', name: 'Khoa hai', organizeId: 'org-a', zt: '  ' },
          { code: 'K03', name: 'Ngừng', organizeId: 'org-a', zt: '0' },
          { code: 'K04', name: 'Org khác', organizeId: 'org-b', zt: '1' },
        ],
        ['org-a'],
      ),
    ).toEqual([
      { code: 'K01', name: 'Khoa một' },
      { code: 'K02', name: 'Khoa hai' },
    ]);
    for (const p of ['src/lib/cyfs-dictionary.ts', 'src/lib/department-dictionary.ts']) {
      expect(read(p)).not.toContain('return rec[camel] ?? rec[pascal];');
    }
  });
});

describe('dot-1763 catalog/zt/menu/baseapi', () => {
  it('cấp vết mổ Code/Name rỗng không che code/name; zt True/False có nhãn, lạ chưa xác minh', () => {
    expect(
      parseNotchGradeList([
        { Code: ' ', code: 'I', Name: '', name: 'Cấp I' },
        { Code: 'II', Name: 'Cấp II' },
      ]),
    ).toEqual([
      { code: 'I', name: 'Cấp I' },
      { code: 'II', name: 'Cấp II' },
    ]);
    expect(ztLabel('True')).toBe('Hiệu lực');
    expect(ztLabel(' FALSE ')).toBe('Không hiệu lực');
    expect(ztLabel('1')).toBe('Hiệu lực');
    expect(ztLabel('0')).toBe('Không hiệu lực');
    expect(ztLabel('yes')).toContain('chưa xác minh');
    expect(ztLabel('')).toBe('—');
  });

  it('menu khớp topOrganizeId + tên trim/null; baseapi userId trim, svcOrganizeId nguyên', () => {
    const route = read('src/app/api/menu/route.ts');
    expect(route).toContain('[o.organizeId, o.topOrganizeId]');
    expect(route).toContain('matchedOrg?.name?.trim() ? matchedOrg.name.trim() : null');
    expect(route).not.toContain('orgs[0]');
    const baseapi = read('src/lib/baseapi.ts');
    const menuFn = baseapi.slice(baseapi.indexOf('export async function getMenuListbyAppId'));
    expect(menuFn).toContain("const userId = operator.userId?.trim() ?? '';");
    expect(baseapi).toContain(
      'return operator?.topOrganizeId || operator?.organizeId || SVC_DEMO_ORGANIZE_ID;',
    );
  });
});
