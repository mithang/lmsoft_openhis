import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveOrgChooseState } from '@/lib/org-choose';

/**
 * dot-2233 (partial-fix185): web-pds /chon-co-so không nuốt lỗi danh sách
 * cơ sở thành rỗng giả (mẫu web-emr dot-2230/web-cis dot-2231/web-or
 * dot-2232, gốc web-mrqc dot-1592).
 * Spec: OrgServiceController.GetOrgListAsync FAIL khi OrganizeId trống,
 * ngược lại SUCCESS + List<SysOrgVo> từ GetOrganizeList(showTopOrg:true)
 * — rỗng thật [] được, không null; lỗi token/mạng/schema ném ở
 * getOrgList (lib/baseapi.ts POST /api/organize/OrgList, envelope
 * His.NextJS + OrganizeId top||organize||demo, JWT dịch vụ,
 * SysOrgVoRowsSchema dot-2117).
 * Khác cis/or: web-pds không có resolver phiên riêng — khóa khớp duy
 * nhất topOrganizeId của phiên (organizeId/topOrganizeId của dòng),
 * fallback ?? orgs[0] bỏ tại vòng này.
 * /api/menu catch-trả-rỗng dot-179 là degradation có chủ đích (tên cơ
 * sở chỉ trang trí phụ cho menu) — giữ nguyên, khóa ở dưới.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const TOP = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const orgA = { organizeId: TOP, topOrganizeId: 'parent-1', name: 'Bệnh viện A' };
const orgB = { organizeId: 'org-b', topOrganizeId: TOP, name: 'Cơ sở B' };

describe('dot-2233 resolveOrgChooseState', () => {
  it('load-error: lỗi tải không thành rỗng giả, không khẳng định một cơ sở', () => {
    const s = resolveOrgChooseState([], TOP, true);
    expect(s.kind).toBe('load-error');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(0);
    expect(s.note).toContain('Không tải được danh sách cơ sở');
    expect(s.note).toContain('không có nghĩa là chỉ có một cơ sở');
    // Kể cả khi caller lỡ truyền danh sách kèm cờ lỗi vẫn fail-closed.
    expect(resolveOrgChooseState([orgA], TOP, true).kind).toBe('load-error');
    expect(resolveOrgChooseState([orgA], TOP, true).org).toBeNull();
  });

  it('empty: rỗng thật [] phân biệt với lỗi tải', () => {
    const s = resolveOrgChooseState([], TOP, false);
    expect(s.kind).toBe('empty');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(0);
    expect(s.note).toContain('không trả cơ sở nào');
    expect(s.note).toContain('không có nghĩa là chỉ có một cơ sở');
  });

  it('single: đúng một cơ sở khớp organizeId, nói đúng số lượng', () => {
    const s = resolveOrgChooseState([orgA], TOP, false);
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBe('Bệnh viện A');
    expect(s.orgCount).toBe(1);
    expect(s.note).toContain('chỉ trả một cơ sở');
    expect(s.note).toContain('không có lựa chọn khác');
  });

  it('single: khớp qua topOrganizeId của dòng, GUID trim/không phân biệt hoa-thường', () => {
    const s = resolveOrgChooseState([orgB], ` ${TOP.toUpperCase()} `, false);
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBe('Cơ sở B');
    const s2 = resolveOrgChooseState(
      [{ organizeId: ` ${TOP.toUpperCase()} `, topOrganizeId: null, name: 'Cơ sở C' }],
      TOP,
      false,
    );
    expect(s2.kind).toBe('single');
    expect(s2.org?.name).toBe('Cơ sở C');
  });

  it('multiple: nhiều cơ sở có khớp, nói đúng số lượng, chưa hỗ trợ chuyển', () => {
    const s = resolveOrgChooseState([orgA, orgB], TOP, false);
    expect(s.kind).toBe('multiple');
    expect(s.org?.name).toBe('Bệnh viện A');
    expect(s.orgCount).toBe(2);
    expect(s.note).toContain('trả 2 cơ sở');
    expect(s.note).toContain('chưa hỗ trợ chuyển');
    expect(s.note).not.toContain('chỉ trả một cơ sở');
  });

  it('no-match: không dòng nào khớp phiên thì không fallback orgs[0]', () => {
    const s = resolveOrgChooseState([orgA, orgB], 'org-khac', false);
    expect(s.kind).toBe('no-match');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(2);
    expect(s.note).toContain('không cơ sở nào khớp phiên');
    expect(s.note).not.toContain('Bệnh viện A');
  });

  it('no-match đúng lý do: phiên thiếu mã tổ chức (null/rỗng/toàn khoảng trắng)', () => {
    for (const top of [null, undefined, '', '   ']) {
      const s = resolveOrgChooseState([orgA], top, false);
      expect(s.kind).toBe('no-match');
      expect(s.org).toBeNull();
      expect(s.orgCount).toBe(1);
      expect(s.note).toContain('không có mã tổ chức');
      expect(s.note).toContain('1 cơ sở');
    }
  });

  it('id null/rỗng/toàn khoảng trắng của dòng không tự khớp', () => {
    const noId = { organizeId: null, topOrganizeId: null, name: 'Cơ sở không mã' };
    expect(resolveOrgChooseState([noId], TOP, false).kind).toBe('no-match');
    expect(resolveOrgChooseState([noId], null, false).org).toBeNull();
    const blankId = { organizeId: '', topOrganizeId: '   ', name: 'Cơ sở mã trống' };
    expect(resolveOrgChooseState([blankId], '', false).kind).toBe('no-match');
    expect(resolveOrgChooseState([blankId], '   ', false).org).toBeNull();
  });

  it('name nullable/trống giữ nguyên null + ghi chú tên trống, không bịa tên', () => {
    const s = resolveOrgChooseState([{ organizeId: TOP, topOrganizeId: null, name: null }], TOP, false);
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBeNull();
    expect(s.note).toContain('Tên cơ sở trong dữ liệu trả về đang trống');
    const s2 = resolveOrgChooseState(
      [
        { organizeId: TOP, topOrganizeId: null, name: '  ' },
        orgB,
      ],
      TOP,
      false,
    );
    expect(s2.kind).toBe('multiple');
    expect(s2.org?.name).toBe('  ');
    expect(s2.note).toContain('đang trống');
  });
});

describe('dot-2233 chon-co-so page wiring', () => {
  it('không còn catch-[] nuốt lỗi, không fallback orgs[0], alert khi load-error', () => {
    const src = read('src/app/chon-co-so/page.tsx');
    expect(src).not.toContain('.catch(() => [])');
    expect(src).not.toContain('?? orgs[0]');
    expect(src).not.toContain('Chỉ có một cơ sở nên');
    expect(src).toContain('loadError: true');
    expect(src).toContain(
      'resolveOrgChooseState(orgResult.orgs, operator.topOrganizeId, orgResult.loadError)',
    );
    expect(src).toContain("role={state.kind === 'load-error' ? 'alert' : undefined}");
    expect(src).toContain('{state.note}');
    expect(src).toContain("state.kind === 'single'");
  });

  it('/api/menu degradation dot-179 giữ nguyên (ngoài scope vòng này)', () => {
    const menu = read('src/app/api/menu/route.ts');
    expect(menu).toContain('getOrgList(operator).catch(() => [])');
  });
});
