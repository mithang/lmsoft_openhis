import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveOrgChooseState } from '@/lib/org-choose';

/**
 * dot-2230 (partial-fix182): đóng residual verify216/218/220/221 —
 * chon-co-so `.catch(() => [])` nuốt lỗi OrgList thành rỗng giả.
 * Spec: OrgServiceController.GetOrgListAsync FAIL khi OrganizeId trống,
 * ngược lại SUCCESS + List<SysOrgVo> từ SysOrgDmnService.GetOrganizeList
 * (Adapt query zt="1", rỗng thật [] được, không null); lỗi token/mạng/
 * schema (dot-2224) ném ở getOrgList. Mẫu web-mrqc dot-1592.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

const TOP = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const orgA = { organizeId: TOP, topOrganizeId: 'parent-1', name: 'Bệnh viện A' };
const orgB = { organizeId: 'org-b', topOrganizeId: TOP, name: 'Cơ sở B' };

describe('dot-2230 — resolveOrgChooseState', () => {
  it('lỗi tải: load-error, không org, không khẳng định đơn cơ sở', () => {
    const s = resolveOrgChooseState([], TOP, true);
    expect(s.kind).toBe('load-error');
    expect(s.org).toBeNull();
    expect(s.note).toContain('Không tải được danh sách cơ sở');
    expect(s.note).toContain('không có nghĩa là chỉ có một cơ sở');
  });

  it('rỗng thật [] giữ nguyên: empty, khác lỗi tải', () => {
    const s = resolveOrgChooseState([], TOP, false);
    expect(s.kind).toBe('empty');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(0);
    expect(s.note).toContain('không trả cơ sở nào');
  });

  it('đúng một cơ sở khớp phiên: single + tên thật', () => {
    const s = resolveOrgChooseState([orgA], TOP, false);
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBe('Bệnh viện A');
    expect(s.note).toContain('chỉ trả một cơ sở');
  });

  it('khớp qua topOrganizeId và không phân biệt hoa/thường GUID', () => {
    const s = resolveOrgChooseState([orgB], TOP.toUpperCase(), false);
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBe('Cơ sở B');
  });

  it('không khớp phiên: không fallback orgs[0] làm cơ sở hiện tại', () => {
    const s = resolveOrgChooseState([orgA, orgB], 'org-khac', false);
    expect(s.kind).toBe('no-match');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(2);
    expect(s.note).toContain('không cơ sở nào khớp phiên');
  });

  it('nhiều cơ sở có khớp: multiple, nói đúng số lượng, chưa hỗ trợ chuyển', () => {
    const s = resolveOrgChooseState([orgA, orgB], TOP, false);
    expect(s.kind).toBe('multiple');
    expect(s.org?.name).toBe('Bệnh viện A');
    expect(s.note).toContain('trả 2 cơ sở');
    expect(s.note).toContain('chưa hỗ trợ chuyển');
  });

  it('id null/rỗng không tự khớp nhau; name nullable hợp lệ giữ nguyên', () => {
    const noId = { organizeId: null, topOrganizeId: null, name: null };
    expect(resolveOrgChooseState([noId], null, false).kind).toBe('no-match');
    expect(resolveOrgChooseState([noId], undefined, false).kind).toBe('no-match');
    const s = resolveOrgChooseState([{ organizeId: TOP, topOrganizeId: null, name: null }], TOP, false);
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBeNull();
  });
});

describe('dot-2230 — chon-co-so page wiring', () => {
  it('không còn catch-[] nuốt lỗi, không fallback orgs[0]', () => {
    const src = read('src/app/chon-co-so/page.tsx');
    expect(src).not.toContain('.catch(() => [])');
    expect(src).not.toContain('?? orgs[0]');
    expect(src).toContain('loadError: true');
    expect(src).toContain('resolveOrgChooseState(orgResult.orgs, operator.topOrganizeId, orgResult.loadError)');
    expect(src).toContain("role={state.kind === 'load-error' ? 'alert' : undefined}");
    expect(src).toContain('{state.note}');
  });
});
