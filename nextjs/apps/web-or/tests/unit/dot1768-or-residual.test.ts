import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeChargeItem } from '@/lib/charge-items';
import { extractItemDetailsItems } from '@/lib/cyfs-dictionary';
import { filterDrugUsage, joinFormulationUsage, yplxLabel } from '@/lib/drug-usage-dict';
import { dedupeMenuNodes, groupMenuByWorkspace, type MenuNode } from '@/lib/menu';
import { buildSysUserPageBody, filterByDepartmentCode, resolveVendorSort } from '@/lib/users';

/**
 * dot-1768 OR residual (stacked dot-1763 52c8d44c8, base V2.2
 * 544f734ca; đọc dot-1763-report + dot-1750-verify PASS tĩnh).
 * FE/BFF tĩnh, không backend:
 * - users: UI gửi sort='Account' hoa còn map khóa camelCase nên chỉ
 *   đúng nhờ fallback, 'Name'/'departmentcode' lặng lẽ thành Account
 *   -> khớp trim/hoa-thường; keyword khoảng trắng gửi trần vendor
 *   Contains trả 0 dòng -> trim/bỏ; order 'ASC' vendor != "asc" thành
 *   Desc -> chuẩn hóa; departmentCode dòng có khoảng trắng bị loại oan.
 * - dictionary cqfs/RelativeType: mục zt khác '1'/'true' là ngừng dùng
 *   (backend đã lọc zt='1' như department dot-1763) -> bỏ, zt rỗng vắng.
 * - menu: node zt ngừng dùng vẫn hiện sidebar "đang dùng" -> bỏ ở
 *   dedupe (zt rỗng vắng); id/parentId khoảng trắng: dedupe trùng oan,
 *   parentId toàn khoảng trắng thành mồ côi thay vì gốc, con tách oan.
 * - drug-usage: yplx ' 1 ' thành chưa rõ/bị lọc oan; join yfCode
 *   khoảng trắng không khớp, mã trùng mục sau ghi đè, yplx chủ đạo/
 *   values/zt chưa trim.
 * - charge-items: NaN/Infinity typeof number lọt id/giá/tỉ lệ.
 * Không or-api/Shell/HO71/allowlist/backend, không đụng svcOrganizeId
 * fallback/Lưu mẫu phí/BedCode, không probe GetNewFieldUniqueValueDB.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

function node(partial: Partial<MenuNode> & { id: string; name: string }): MenuNode {
  return { parentId: null, zt: '1', ...partial } as MenuNode;
}

describe('dot-1768 users sort/order/keyword/department', () => {
  it('sort khớp trim/hoa-thường (Account UI gửi), lạ vẫn Account', () => {
    expect(resolveVendorSort('Account')).toBe('Account');
    expect(resolveVendorSort(' Name ')).toBe('Name');
    expect(resolveVendorSort('departmentcode')).toBe('DepartmentCode');
    expect(resolveVendorSort('DEPARTMENTNAME')).toBe('DepartmentName');
    expect(resolveVendorSort('ten-la')).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
    expect(resolveVendorSort('  ')).toBe('Account');
  });

  it('keyword trim/bỏ rỗng, order chuẩn hóa, lọc khoa trim dòng', () => {
    const blank = buildSysUserPageBody('org-a', {
      offset: 0,
      limit: 10,
      keyword: '   ',
      order: 'ASC' as never,
    }) as { Data: { order: string; queryParams: Record<string, unknown> } };
    expect(blank.Data.queryParams).toEqual({});
    expect(blank.Data.order).toBe('asc');
    const real = buildSysUserPageBody('org-a', {
      offset: 0,
      limit: 10,
      keyword: ' bacsi ',
      order: ' DESC ' as never,
    }) as { Data: { order: string; queryParams: Record<string, unknown> } };
    expect(real.Data.queryParams).toEqual({ keyword: 'bacsi' });
    expect(real.Data.order).toBe('desc');
    expect(
      filterByDepartmentCode(
        [{ account: 'a', departmentCode: ' KS01 ' }, { account: 'b', departmentCode: 'KS02' }],
        'ks01',
      ).map((r) => r.account),
    ).toEqual(['a']);
  });
});

describe('dot-1768 dictionary zt + menu zt/parent', () => {
  it('cqfs zt 0/false bỏ, zt rỗng/1/True giữ', () => {
    expect(
      extractItemDetailsItems(
        [
          {
            type: 'cqfs',
            items: [
              { code: '1', name: 'Một', zt: '1' },
              { code: '2', name: 'Hai', zt: '  ' },
              { code: '3', name: 'Ba', zt: 'True' },
              { code: '4', name: 'Ngừng', zt: '0' },
              { code: '5', name: 'Ngừng hai', Zt: 'false' },
            ],
          },
        ],
        'cqfs',
      ),
    ).toEqual([
      { code: '1', name: 'Một' },
      { code: '2', name: 'Hai' },
      { code: '3', name: 'Ba' },
    ]);
  });

  it('menu dedupe bỏ zt ngừng + id trim; group parentId khoảng trắng là gốc/con khớp', () => {
    expect(
      dedupeMenuNodes([
        node({ id: ' a ', name: 'Gốc' }),
        node({ id: 'a', name: 'Bản sao' }),
        node({ id: 'b', name: 'Ngừng', zt: '0' }),
        node({ id: 'c', name: 'Không zt', zt: '  ' }),
      ]).map((n) => n.name),
    ).toEqual(['Gốc', 'Không zt']);
    const { groups, orphans } = groupMenuByWorkspace([
      node({ id: ' root ', name: 'Quan ly phau thuat', parentId: '   ' }),
      node({ id: 'child', name: 'Con', parentId: ' root ' }),
      node({ id: 'orphan', name: 'Mồ côi', parentId: 'khong-co' }),
    ]);
    expect(groups[0].roots[0].children.map((c) => c.name)).toEqual(['Con']);
    expect(orphans.map((o) => o.name)).toEqual(['Mồ côi']);
  });
});

describe('dot-1768 drug-usage + charge-items', () => {
  it('yplx trim ở nhãn/lọc/join, mã trùng giữ đầu, zt trim/null', () => {
    expect(yplxLabel(' 1 ')).toBe('Thuốc tây');
    expect(yplxLabel(' 2 ')).toBe('Thuốc đông y');
    const usages = [
      { yfCode: ' 5 ', yfmc: 'Năm', py: null, yplx: ' 1 ' },
      { yfCode: '5', yfmc: 'Năm bản sao', py: null, yplx: '2' },
      { yfCode: '6', yfmc: 'Sáu', py: null, yplx: ' 1 ' },
    ] as never[];
    expect(filterDrugUsage(usages as never, '', '1')).toHaveLength(2);
    const joined = joinFormulationUsage(
      [{ jxCode: '1', yfCode: '5,6', zt: ' 1 ' }] as never,
      usages as never,
    );
    expect(joined[0].yfNames).toEqual(['Năm', 'Sáu']);
    expect(joined[0].yplxDominant).toBe('1');
    expect(joined[0].yplxValues).toEqual(['1']);
    expect(joined[0].zt).toBe('1');
    expect(
      joinFormulationUsage([{ jxCode: '2', yfCode: '5', zt: '  ' }] as never, usages as never)[0].zt,
    ).toBeNull();
  });

  it('charge NaN/Infinity thành null, số thật giữ; svcOrganizeId nguyên', () => {
    const row = normalizeChargeItem({
      sfxmId: Number.NaN,
      dj: Number.POSITIVE_INFINITY,
      zfbl: 0.5,
      mzzybz: '1',
    } as never);
    expect(row.id).toBeNull();
    expect(row.price).toBeNull();
    expect(row.selfPayRatio).toBe(0.5);
    expect(read('src/lib/baseapi.ts')).toContain(
      'return operator?.topOrganizeId || operator?.organizeId || SVC_DEMO_ORGANIZE_ID;',
    );
  });
});
