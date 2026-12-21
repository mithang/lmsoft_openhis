import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveSessionOrg, resolveSessionOrgName } from '@/lib/session-org';
import { resolveTemperatureSheetOrgName } from '@/lib/temperature-sheet';

/**
 * dot-1527: residual dot-1519 — trùng exact organizeId (dữ liệu hỏng)
 * vẫn lấy bản ghi đầu tiên (find) nên tên phụ thuộc thứ tự OrgList:
 * khác tên thì đảo thứ tự đổi tên hiển thị, một bản tên trống/một bản
 * có tên còn lật org-name-empty <-> ok. Nay trùng exact khác tên
 * (sau trim) hoặc khác topOrganizeId (chuẩn hoá) -> blocked
 * 'org-ambiguous'/null như mơ hồ top (dot-1511), không chọn theo thứ
 * tự; giống hệt nhau (cùng tên/top) vẫn dùng, tên trống giống hệt
 * vẫn org-name-empty. API dot-1499/1511/1519 và fallback
 * menu/chon-co-so (null -> mã cắt ngắn/'—') giữ nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');
const OP = { topOrganizeId: 'ORG-A' };
const AMBIGUOUS = { status: 'blocked', reason: 'org-ambiguous' };

describe('dot-1527 trùng exact organizeId fail-closed', () => {
  it('trùng exact khác tên -> org-ambiguous/null cả hai thứ tự (cũ hiện A1/A2 theo thứ tự)', () => {
    const orgs = [
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A1' },
      { organizeId: ' org-a ', topOrganizeId: 'ORG-A', name: 'Cơ sở A2' },
    ];
    for (const list of [orgs, [...orgs].reverse()]) {
      expect(resolveSessionOrg(list, OP)).toEqual(AMBIGUOUS);
      expect(resolveSessionOrgName(list, OP)).toBeNull();
      expect(resolveTemperatureSheetOrgName(list, OP)).toEqual(AMBIGUOUS);
    }
  });

  it('trùng exact cùng tên khác top -> org-ambiguous cả hai thứ tự (cũ lấy bản đầu)', () => {
    const orgs = [
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A' },
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-Z', name: 'Cơ sở A' },
    ];
    for (const list of [orgs, [...orgs].reverse()]) {
      expect(resolveSessionOrg(list, OP)).toEqual(AMBIGUOUS);
      expect(resolveSessionOrgName(list, OP)).toBeNull();
    }
    // Thiếu top so với có top cũng là khác top.
    const missingTop = [
      { organizeId: 'ORG-A', name: 'Cơ sở A' },
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A' },
    ];
    expect(resolveSessionOrg(missingTop, OP)).toEqual(AMBIGUOUS);
    expect(resolveSessionOrg([...missingTop].reverse(), OP)).toEqual(AMBIGUOUS);
  });

  it('trùng exact một tên trống một có tên -> org-ambiguous, không lật theo thứ tự', () => {
    const orgs = [
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: '   ' },
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A' },
    ];
    for (const list of [orgs, [...orgs].reverse()]) {
      expect(resolveSessionOrg(list, OP)).toEqual(AMBIGUOUS);
      expect(resolveSessionOrgName(list, OP)).toBeNull();
    }
  });

  it('ba bản exact, hai giống một khác -> org-ambiguous mọi thứ tự', () => {
    const orgs = [
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A' },
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A' },
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A khác' },
    ];
    expect(resolveSessionOrg(orgs, OP)).toEqual(AMBIGUOUS);
    expect(resolveSessionOrg([...orgs].reverse(), OP)).toEqual(AMBIGUOUS);
  });

  it('trùng exact giống hệt (chuẩn hoá id/top, trim tên) vẫn dùng như một bản', () => {
    const orgs = [
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: '  Cơ sở A  ' },
      { organizeId: ' org-a', topOrganizeId: 'org-a ', name: 'Cơ sở A' },
    ];
    for (const list of [orgs, [...orgs].reverse()]) {
      expect(resolveSessionOrg(list, OP)).toEqual({ status: 'ok', name: 'Cơ sở A' });
      expect(resolveSessionOrgName(list, OP)).toBe('Cơ sở A');
    }
  });

  it('trùng exact giống hệt tên trống -> org-name-empty như cũ', () => {
    const orgs = [
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: '' },
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: '   ' },
    ];
    for (const list of [orgs, [...orgs].reverse()]) {
      expect(resolveSessionOrg(list, OP)).toEqual({
        status: 'blocked',
        reason: 'org-name-empty',
      });
      expect(resolveSessionOrgName(list, OP)).toBeNull();
    }
  });

  it('không phá dot-1511/1519: exact duy nhất thắng con, mơ hồ top, một top duy nhất', () => {
    const childFirst = [
      { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở gốc A' },
    ];
    expect(resolveSessionOrgName(childFirst, OP)).toBe('Cơ sở gốc A');
    expect(resolveSessionOrgName([...childFirst].reverse(), OP)).toBe('Cơ sở gốc A');
    const twoChildren = [
      { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
      { organizeId: 'ORG-C', topOrganizeId: 'ORG-A', name: 'Cơ sở con C' },
    ];
    expect(resolveSessionOrg(twoChildren, OP)).toEqual(AMBIGUOUS);
    expect(resolveSessionOrgName(twoChildren.slice(0, 1), OP)).toBe('Cơ sở con B');
    expect(resolveSessionOrgName(childFirst, { topOrganizeId: 'ORG-Z' })).toBeNull();
  });

  it('menu/chon-co-so fallback null giữ nguyên; copy phiếu bao trùng exact', () => {
    const menu = read('app/api/menu/route.ts');
    const choose = read('app/chon-co-so/page.tsx');
    const sheet = read('app/sinh-hieu/page.tsx');
    expect(menu).toContain('resolveSessionOrgName(orgs, operator)');
    for (const src of [menu, choose]) {
      expect(src).not.toContain('orgs[0]');
    }
    // dot-2231: chon-co-so qua resolveOrgChooseState ủy quyền khớp
    // cho resolver chung; tên chưa xác định nói rõ thay vì '—' trơ.
    expect(choose).toContain(
      'resolveOrgChooseState(orgResult.orgs, operator, orgResult.loadError)',
    );
    expect(choose).toContain("orgName ?? '— (chưa xác định được từ dữ liệu trả về)'");
    expect(sheet).toContain("sheetOrg.reason === 'org-ambiguous'");
    expect(sheet).toContain('trùng mã tổ chức gốc');
  });
});
