import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveOrgChooseState } from '@/lib/org-choose';

/**
 * dot-2231 (partial-fix183): đóng residual chon-co-so catch-[] ở
 * web-cis, mẫu web-emr dot-2230. Spec: OrgServiceController.
 * GetOrgListAsync FAIL khi OrganizeId trống, ngược lại SUCCESS +
 * List<SysOrgVo> từ SysOrgDmnService.GetOrganizeList(showTopOrg:true)
 * (Adapt query zt="1", rỗng thật [] được, không null); lỗi token/mạng/
 * schema ném ở getOrgList (lib/baseapi.ts, SysOrgVoRowsSchema).
 * Khác web-emr: web-cis đã bỏ fallback tổ-chức-đầu từ dot-1519 và
 * resolver phiên chặt hơn (exact trước con, mơ hồ fail-closed
 * dot-1527, khóa sessionOrgCode top-trắng-lùi-organizeId dot-1578,
 * tên trống là org-name-empty) nên helper ủy quyền khớp cho
 * resolveSessionOrg thay vì find-đầu như web-emr.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

const TOP = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const orgA = { organizeId: TOP, topOrganizeId: 'parent-1', name: 'Bệnh viện A' };
const orgB = { organizeId: 'org-b', topOrganizeId: TOP, name: 'Cơ sở B' };

describe('dot-2231 — resolveOrgChooseState web-cis', () => {
  it('lỗi tải: load-error, không tên, không khẳng định đơn cơ sở', () => {
    const s = resolveOrgChooseState([], { topOrganizeId: TOP }, true);
    expect(s.kind).toBe('load-error');
    expect(s.orgName).toBeNull();
    expect(s.note).toContain('Không tải được danh sách cơ sở');
    expect(s.note).toContain('không có nghĩa là chỉ có một cơ sở');
  });

  it('rỗng thật [] giữ nguyên: empty, khác lỗi tải', () => {
    const s = resolveOrgChooseState([], { topOrganizeId: TOP }, false);
    expect(s.kind).toBe('empty');
    expect(s.orgName).toBeNull();
    expect(s.orgCount).toBe(0);
    expect(s.note).toContain('không trả cơ sở nào');
  });

  it('đúng một cơ sở khớp phiên: single + tên thật, GUID không phân biệt hoa/thường', () => {
    const s = resolveOrgChooseState([orgA], { topOrganizeId: TOP.toUpperCase() }, false);
    expect(s.kind).toBe('single');
    expect(s.orgName).toBe('Bệnh viện A');
    expect(s.note).toContain('chỉ trả một cơ sở');
    expect(s.note).not.toContain('OrgList');
  });

  it('khớp qua topOrganizeId duy nhất; top trắng lùi organizeId phiên (dot-1578)', () => {
    expect(resolveOrgChooseState([orgB], { topOrganizeId: TOP }, false).orgName).toBe('Cơ sở B');
    const s = resolveOrgChooseState([orgA], { topOrganizeId: '  ', organizeId: TOP }, false);
    expect(s.kind).toBe('single');
    expect(s.orgName).toBe('Bệnh viện A');
  });

  it('con đứng trước gốc vẫn tên gốc exact, không find-đầu như web-emr (dot-1511/1519)', () => {
    const s = resolveOrgChooseState([orgB, orgA], { topOrganizeId: TOP }, false);
    expect(s.kind).toBe('multiple');
    expect(s.orgName).toBe('Bệnh viện A');
    expect(s.note).toContain('trả 2 cơ sở');
    expect(s.note).toContain('chưa hỗ trợ chuyển');
  });

  it('không khớp phiên: no-match, không trình bày cơ sở đầu là cơ sở hiện tại', () => {
    const s = resolveOrgChooseState([orgA, orgB], { topOrganizeId: 'org-khac' }, false);
    expect(s.kind).toBe('no-match');
    expect(s.orgName).toBeNull();
    expect(s.orgCount).toBe(2);
    expect(s.note).toContain('không cơ sở nào khớp phiên');
  });

  it('mơ hồ top/trùng exact: no-match kèm lý do mơ hồ, không chọn theo thứ tự (dot-1527)', () => {
    const twoChildren = [
      { organizeId: 'org-b', topOrganizeId: TOP, name: 'Cơ sở B' },
      { organizeId: 'org-c', topOrganizeId: TOP, name: 'Cơ sở C' },
    ];
    for (const list of [twoChildren, [...twoChildren].reverse()]) {
      const s = resolveOrgChooseState(list, { topOrganizeId: TOP }, false);
      expect(s.kind).toBe('no-match');
      expect(s.orgName).toBeNull();
      expect(s.note).toContain('bị mơ hồ');
    }
    const dupExact = [orgA, { ...orgA, name: 'Bệnh viện A khác' }];
    const s = resolveOrgChooseState(dupExact, { topOrganizeId: TOP }, false);
    expect(s.kind).toBe('no-match');
    expect(s.orgName).toBeNull();
    expect(s.note).toContain('bị mơ hồ');
  });

  it('id null/rỗng không tự khớp; phiên thiếu mã nói đúng lý do', () => {
    const noId = { organizeId: null, topOrganizeId: null, name: 'Không mã' };
    const s = resolveOrgChooseState([noId], { topOrganizeId: null }, false);
    expect(s.kind).toBe('no-match');
    expect(s.orgName).toBeNull();
    expect(s.note).toContain('không có mã tổ chức');
    expect(resolveOrgChooseState([noId], {}, false).orgName).toBeNull();
  });

  it('name nullable/trống của cơ sở khớp giữ nguyên null, vẫn đúng số lượng', () => {
    const single = resolveOrgChooseState(
      [{ organizeId: TOP, topOrganizeId: null, name: null }],
      { topOrganizeId: TOP },
      false,
    );
    expect(single.kind).toBe('single');
    expect(single.orgName).toBeNull();
    expect(single.note).toContain('Tên cơ sở trong dữ liệu trả về đang trống');
    const multiple = resolveOrgChooseState(
      [{ organizeId: TOP, topOrganizeId: TOP, name: '  ' }, orgB],
      { topOrganizeId: TOP },
      false,
    );
    expect(multiple.kind).toBe('multiple');
    expect(multiple.orgName).toBeNull();
    expect(multiple.note).toContain('trả 2 cơ sở');
  });
});

describe('dot-2231 — chon-co-so page wiring', () => {
  it('không còn catch-[] nuốt lỗi, không fallback tổ chức đầu, load-error có role=alert', () => {
    const src = read('src/app/chon-co-so/page.tsx');
    expect(src).not.toContain('.catch(() => [])');
    expect(src).not.toContain('?? orgs[0]');
    expect(src).toContain('loadError: true');
    expect(src).toContain(
      'resolveOrgChooseState(orgResult.orgs, operator, orgResult.loadError)',
    );
    expect(src).toContain("role={state.kind === 'load-error' ? 'alert' : undefined}");
    expect(src).toContain('{state.note}');
    expect(src).not.toContain('chỉ có một cơ sở trong triển khai này');
  });
});
