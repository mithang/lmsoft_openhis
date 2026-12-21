import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveOrgChooseState } from '@/lib/org-choose';
import { resolveTopOrganizeId } from '@/lib/catalog';

/**
 * dot-2234 partial-fix186 (verify226): web-sett /chon-co-so không nuốt
 * lỗi OrgList thành rỗng giả — mẫu web-emr dot-2230 / web-cis dot-2231 /
 * web-or dot-2232 / web-pds dot-2233, đối chiếu spec trực tiếp:
 * OrgServiceController.GetOrgListAsync FAIL khi OrganizeId trống, ngược
 * lại SUCCESS + List<SysOrgVo> (rỗng thật [] được, không null);
 * getOrgList web-sett ném mọi lỗi FAIL/token/mạng/schema
 * (SysOrgVoRowsSchema dot-2117). Khóa khớp web-sett giữ nguyên:
 * resolveTopOrganizeId = pick(top, organize) dot-1651, khớp
 * organizeId/topOrganizeId của dòng, trim + không phân biệt hoa/thường,
 * không fallback orgs[0]. /api/menu web-sett không tải OrgList, lỗi trả
 * 503 fail-closed — không có catch-[] degradation để giữ.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2234 resolveOrgChooseState phân biệt lỗi/rỗng/không khớp/một/nhiều', () => {
  it('load-error: không rỗng giả, không khẳng định một cơ sở, org null', () => {
    const s = resolveOrgChooseState([], 'org-1', true);
    expect(s.kind).toBe('load-error');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(0);
    expect(s.note).toContain('Không tải được');
    expect(s.note).toContain('không có nghĩa là chỉ có một cơ sở');
    // Kể cả khi có dòng (không nên xảy ra) lỗi tải vẫn thắng, không bịa khớp.
    expect(resolveOrgChooseState([{ organizeId: 'org-1', name: 'BV A' }], 'org-1', true).kind).toBe('load-error');
  });

  it('empty thật []: nói đúng rỗng, không khẳng định một cơ sở', () => {
    const s = resolveOrgChooseState([], 'org-1', false);
    expect(s.kind).toBe('empty');
    expect(s.org).toBeNull();
    expect(s.note).toContain('không trả cơ sở nào');
    expect(s.note).toContain('không có nghĩa là chỉ có một cơ sở');
  });

  it('thiếu mã phiên: no-match đúng lý do, không lấy orgs[0] (envelope demo không thành cơ sở của phiên)', () => {
    const orgs = [{ organizeId: 'demo-org', name: 'BV Demo' }];
    for (const key of ['', '   ', null, undefined]) {
      const s = resolveOrgChooseState(orgs, key, false);
      expect(s.kind).toBe('no-match');
      expect(s.org).toBeNull();
      expect(s.orgCount).toBe(1);
      expect(s.note).toContain('không có mã tổ chức');
    }
  });

  it('có mã phiên nhưng không dòng nào khớp: no-match khác lý do, không fallback orgs[0]', () => {
    const s = resolveOrgChooseState(
      [
        { organizeId: 'org-a', topOrganizeId: 'top-a', name: 'BV A' },
        { organizeId: null, topOrganizeId: '  ', name: 'BV B' },
        null,
      ],
      'org-1',
      false,
    );
    expect(s.kind).toBe('no-match');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(3);
    expect(s.note).toContain('không cơ sở nào khớp phiên');
  });

  it('id null/rỗng/trắng của dòng không tự khớp mã phiên', () => {
    const s = resolveOrgChooseState(
      [{ organizeId: null, topOrganizeId: '', name: 'BV X' }],
      'org-1',
      false,
    );
    expect(s.kind).toBe('no-match');
    expect(s.org).toBeNull();
  });

  it('single: khớp organizeId trim + không phân biệt hoa/thường, khẳng định một cơ sở có căn cứ', () => {
    const s = resolveOrgChooseState(
      [{ organizeId: ' ORG-1 ', topOrganizeId: 'top-9', name: 'BV A' }],
      'org-1',
      false,
    );
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBe('BV A');
    expect(s.orgCount).toBe(1);
    expect(s.note).toContain('chỉ trả một cơ sở');
  });

  it('khớp qua topOrganizeId của dòng (semantics page cũ web-sett)', () => {
    const s = resolveOrgChooseState(
      [{ organizeId: 'org-con', topOrganizeId: 'ORG-1', name: 'BV Con' }],
      'org-1',
      false,
    );
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBe('BV Con');
  });

  it('multiple: khớp đúng dòng của phiên, nói rõ chưa hỗ trợ chuyển cơ sở', () => {
    const s = resolveOrgChooseState(
      [
        { organizeId: 'org-a', name: 'BV A' },
        { organizeId: 'org-1', name: 'BV B' },
      ],
      'org-1',
      false,
    );
    expect(s.kind).toBe('multiple');
    expect(s.org?.name).toBe('BV B');
    expect(s.orgCount).toBe(2);
    expect(s.note).toContain('trả 2 cơ sở');
    expect(s.note).toContain('chưa hỗ trợ chuyển');
  });

  it('name nullable/trắng giữ nguyên, ghi chú tên trống, không lùi sang cơ sở khác', () => {
    for (const name of [null, undefined, '   ']) {
      const s = resolveOrgChooseState(
        [
          { organizeId: 'org-1', name },
          { organizeId: 'org-a', name: 'BV A' },
        ],
        'org-1',
        false,
      );
      expect(s.kind).toBe('multiple');
      expect(s.org?.organizeId).toBe('org-1');
      expect(s.note).toContain('Tên cơ sở trong dữ liệu trả về đang trống');
    }
  });

  it('khóa phiên web-sett: resolveTopOrganizeId top trắng rơi về organizeId thật (dot-1651)', () => {
    const key = resolveTopOrganizeId({ topOrganizeId: '  ', organizeId: ' org-2 ' });
    expect(key).toBe('org-2');
    const s = resolveOrgChooseState([{ organizeId: 'ORG-2', name: 'BV B' }], key, false);
    expect(s.kind).toBe('single');
    expect(resolveTopOrganizeId({ topOrganizeId: null, organizeId: null })).toBe('');
  });
});

describe('dot-2234 wiring page /chon-co-so', () => {
  it('page không còn catch-trả-rỗng, dùng helper + role=alert khi load-error', () => {
    const page = src('src/app/chon-co-so/page.tsx');
    expect(page).not.toContain('.catch(() => [])');
    expect(page).not.toContain('?? orgs[0]');
    expect(page).toContain('resolveOrgChooseState');
    expect(page).toContain("state.kind === 'load-error' ? 'alert'");
    expect(page).toContain('state.note');
    // Khẳng định một cơ sở chỉ khi single; hiển thị mã/tên/tài khoản giữ formatTextValue.
    expect(page).toContain("state.kind === 'single'");
    expect(page).toContain('formatTextValue(currentOrgId)');
    expect(page).toContain('formatTextValue(org?.name)');
    expect(page).toContain('resolveTopOrganizeId(operator)');
  });

  it('/api/menu web-sett giữ nguyên fail-closed 503, không catch-[] org', () => {
    const menu = src('src/app/api/menu/route.ts');
    expect(menu).not.toContain('getOrgList');
    expect(menu).toContain('status: 503');
  });
});
