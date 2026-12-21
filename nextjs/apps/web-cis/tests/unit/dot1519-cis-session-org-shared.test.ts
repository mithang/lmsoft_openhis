import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveSessionOrgName } from '@/lib/session-org';
import { resolveTemperatureSheetOrgName } from '@/lib/temperature-sheet';

/**
 * dot-1519: residual dot-1511 — resolver exact-trước chỉ áp cho phiếu
 * nhiệt độ; /chon-co-so còn find(organizeId||topOrganizeId) ?? orgs[0]
 * (con đứng trước gốc hiện tên con, không khớp hiện org đầu) và
 * /api/menu còn fallback orgs[0]?.name (không khớp hiện tên cơ sở
 * khác, trái comment dot-179 organizeName=null). Nay cả ba điểm dùng
 * resolver chung lib/session-org: exact trước, một khớp top duy nhất
 * thì dùng, mơ hồ/không khớp/thiếu phiên/tên trống -> null (UI hiện
 * '—' hoặc mã cắt ngắn), không fallback org đầu, không bịa AppConfig.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

const CHILD_FIRST = [
  { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
  { organizeId: 'ORG-C', topOrganizeId: 'ORG-A', name: 'Cơ sở con C' },
  { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: '  Cơ sở gốc A  ' },
];

describe('dot-1519 resolver tổ chức phiên dùng chung menu/chon-co-so/phiếu', () => {
  it('con đứng trước gốc -> tên gốc (logic chon-co-so cũ hiện tên con)', () => {
    expect(resolveSessionOrgName(CHILD_FIRST, { topOrganizeId: 'org-a' })).toBe('Cơ sở gốc A');
    expect(resolveSessionOrgName([...CHILD_FIRST].reverse(), { topOrganizeId: 'ORG-A' })).toBe(
      'Cơ sở gốc A',
    );
  });

  it('không khớp tổ chức nào -> null, không fallback org đầu (menu/chon-co-so cũ hiện org đầu)', () => {
    expect(resolveSessionOrgName(CHILD_FIRST, { topOrganizeId: 'ORG-Z' })).toBeNull();
    expect(resolveSessionOrgName([], { topOrganizeId: 'ORG-A' })).toBeNull();
    expect(resolveSessionOrgName(null, { topOrganizeId: 'ORG-A' })).toBeNull();
  });

  it('nhiều con cùng top, không exact -> null mơ hồ, không chọn theo thứ tự', () => {
    const orgs = CHILD_FIRST.slice(0, 2);
    expect(resolveSessionOrgName(orgs, { topOrganizeId: 'ORG-A' })).toBeNull();
    expect(resolveSessionOrgName([...orgs].reverse(), { topOrganizeId: 'ORG-A' })).toBeNull();
  });

  it('phiên thiếu mã tổ chức -> null, không khớp undefined/org đầu', () => {
    expect(resolveSessionOrgName(CHILD_FIRST, {})).toBeNull();
    expect(resolveSessionOrgName(CHILD_FIRST, null)).toBeNull();
    expect(resolveSessionOrgName([{ name: 'Không mã' }], {})).toBeNull();
  });

  it('exact tên trống -> null, không lùi sang con/org đầu', () => {
    expect(
      resolveSessionOrgName(
        [
          { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
          { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: '   ' },
        ],
        { topOrganizeId: 'ORG-A' },
      ),
    ).toBeNull();
  });

  it('một khớp top duy nhất vẫn dùng; thiếu top thì khớp organizeId phiên', () => {
    expect(
      resolveSessionOrgName(
        [
          { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
          { organizeId: 'ORG-Z', topOrganizeId: 'ORG-Z', name: 'Cơ sở Z' },
        ],
        { topOrganizeId: 'ORG-A' },
      ),
    ).toBe('Cơ sở con B');
    expect(resolveSessionOrgName(CHILD_FIRST, { organizeId: ' ORG-A ' })).toBe('Cơ sở gốc A');
  });

  it('phiếu nhiệt độ giữ nguyên hành vi qua resolver chung', () => {
    expect(resolveTemperatureSheetOrgName(CHILD_FIRST, { topOrganizeId: 'ORG-A' })).toEqual({
      status: 'ok',
      name: 'Cơ sở gốc A',
    });
    expect(
      resolveTemperatureSheetOrgName(CHILD_FIRST.slice(0, 2), { topOrganizeId: 'ORG-A' }),
    ).toEqual({ status: 'blocked', reason: 'org-ambiguous' });
  });

  it('menu + chon-co-so dùng resolver chung, không còn orgs[0]/find lệch', () => {
    const menu = read('app/api/menu/route.ts');
    const choose = read('app/chon-co-so/page.tsx');
    expect(menu).toContain('resolveSessionOrgName(orgs, operator)');
    for (const src of [menu, choose]) {
      expect(src).not.toContain('orgs[0]');
      expect(src).not.toMatch(/o\.topOrganizeId === operator\.topOrganizeId/);
    }
    // dot-2231: chon-co-so qua resolveOrgChooseState (phân biệt lỗi
    // tải/rỗng thật) nhưng helper vẫn ủy quyền khớp cho resolver
    // chung resolveSessionOrg — không quay lại find-đầu/fallback đầu.
    expect(choose).toContain(
      'resolveOrgChooseState(orgResult.orgs, operator, orgResult.loadError)',
    );
    expect(choose).toContain('displayText(sessionOrgCode(operator))');
    expect(choose).toContain("import { sessionOrgCode } from '@/lib/session-org';");
    expect(choose).toContain("import { resolveOrgChooseState } from '@/lib/org-choose';");
  });
});
