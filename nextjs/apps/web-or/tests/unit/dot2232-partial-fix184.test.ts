import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveOrgChooseState } from '@/lib/org-choose';

/**
 * dot-2232 (partial-fix184): web-or /chon-co-so không nuốt lỗi danh sách
 * cơ sở thành rỗng giả (mẫu web-emr dot-2230/web-cis dot-2231).
 * Spec: OrgServiceController.GetOrgListAsync FAIL khi OrganizeId trống,
 * ngược lại SUCCESS + List<SysOrgVo> từ GetOrganizeList(showTopOrg:true)
 * — rỗng thật [] được, không null; lỗi token/mạng/schema ném ở
 * getOrgList (lib/baseapi.ts POST /api/organize/OrgList,
 * SysOrgVoRowsSchema). Khác emr/cis: web-or đã bỏ fallback orgs[0] từ
 * dot-1750 và resolver khớp cả topOrganizeId lẫn organizeId của phiên
 * (trim, không phân biệt hoa/thường) — giữ nguyên semantics đó.
 * /api/menu catch-trả-rỗng dot-179 là degradation có chủ đích (tên cơ
 * sở chỉ trang trí phụ cho menu) — giữ nguyên, khóa ở dưới.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const TOP = '6D5752A7-234A-403E-AA1C-DF8B45D3469F';
const operator = { topOrganizeId: TOP, organizeId: 'org-con-1' };

describe('dot-2232 resolveOrgChooseState', () => {
  it('load-error: lỗi tải không thành rỗng giả, không khẳng định một cơ sở', () => {
    const s = resolveOrgChooseState([], operator, true);
    expect(s.kind).toBe('load-error');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(0);
    expect(s.note).toContain('Không tải được danh sách cơ sở');
    expect(s.note).toContain('không có nghĩa là chỉ có một cơ sở');
    // Kể cả khi caller lỡ truyền danh sách kèm cờ lỗi vẫn fail-closed.
    expect(
      resolveOrgChooseState([{ organizeId: TOP, name: 'Cơ sở fixture' }], operator, true).kind,
    ).toBe('load-error');
  });

  it('empty: rỗng thật [] phân biệt với lỗi tải', () => {
    const s = resolveOrgChooseState([], operator, false);
    expect(s.kind).toBe('empty');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(0);
    expect(s.note).toContain('không trả cơ sở nào');
    expect(s.note).toContain('không có nghĩa là chỉ có một cơ sở');
  });

  it('single: khớp organizeId không phân biệt hoa/thường + trim phiên', () => {
    const s = resolveOrgChooseState(
      [{ organizeId: TOP.toLowerCase(), topOrganizeId: null, name: 'Bệnh viện fixture' }],
      { topOrganizeId: ` ${TOP} `, organizeId: null },
      false,
    );
    expect(s.kind).toBe('single');
    expect(s.org?.name).toBe('Bệnh viện fixture');
    expect(s.orgCount).toBe(1);
    expect(s.note).toContain('chỉ trả một cơ sở');
  });

  it('single: khớp qua organizeId của phiên hoặc topOrganizeId của dòng (dot-1750)', () => {
    const bySessionOrg = resolveOrgChooseState(
      [{ organizeId: 'ORG-CON-1', topOrganizeId: 'khac', name: 'Cơ sở con fixture' }],
      operator,
      false,
    );
    expect(bySessionOrg.kind).toBe('single');
    expect(bySessionOrg.org?.name).toBe('Cơ sở con fixture');
    const byRowTop = resolveOrgChooseState(
      [{ organizeId: 'org-khac', topOrganizeId: TOP.toLowerCase(), name: 'Cơ sở thuộc gốc fixture' }],
      operator,
      false,
    );
    expect(byRowTop.kind).toBe('single');
    expect(byRowTop.org?.name).toBe('Cơ sở thuộc gốc fixture');
  });

  it('multiple: nói đúng số lượng, org khớp phiên, chưa hỗ trợ chuyển', () => {
    const s = resolveOrgChooseState(
      [
        { organizeId: 'org-a', topOrganizeId: null, name: 'Cơ sở A fixture' },
        { organizeId: TOP, topOrganizeId: null, name: 'Cơ sở gốc fixture' },
        { organizeId: 'org-c', topOrganizeId: null, name: 'Cơ sở C fixture' },
      ],
      operator,
      false,
    );
    expect(s.kind).toBe('multiple');
    expect(s.orgCount).toBe(3);
    expect(s.org?.name).toBe('Cơ sở gốc fixture');
    expect(s.note).toContain('trả 3 cơ sở');
    expect(s.note).toContain('chưa hỗ trợ chuyển sang cơ sở khác');
  });

  it('no-match: không trình bày cơ sở đầu danh sách là cơ sở hiện tại', () => {
    const s = resolveOrgChooseState(
      [
        { organizeId: 'org-a', topOrganizeId: 'top-a', name: 'Cơ sở A fixture' },
        { organizeId: 'org-b', topOrganizeId: 'top-b', name: 'Cơ sở B fixture' },
      ],
      operator,
      false,
    );
    expect(s.kind).toBe('no-match');
    expect(s.org).toBeNull();
    expect(s.orgCount).toBe(2);
    expect(s.note).toContain('trả 2 cơ sở');
    expect(s.note).toContain('không cơ sở nào khớp phiên');
  });

  it('no-match: phiên thiếu mã tổ chức nói đúng lý do', () => {
    for (const op of [null, undefined, {}, { topOrganizeId: '  ', organizeId: null }]) {
      const s = resolveOrgChooseState(
        [{ organizeId: TOP, topOrganizeId: null, name: 'Bệnh viện fixture' }],
        op,
        false,
      );
      expect(s.kind).toBe('no-match');
      expect(s.org).toBeNull();
      expect(s.orgCount).toBe(1);
      expect(s.note).toContain('không có mã tổ chức');
    }
  });

  it('id null/rỗng/toàn khoảng trắng không tự khớp', () => {
    const s = resolveOrgChooseState(
      [
        { organizeId: null, topOrganizeId: null, name: 'Cơ sở null fixture' },
        { organizeId: '   ', topOrganizeId: '', name: 'Cơ sở trắng fixture' },
      ],
      { topOrganizeId: '   ', organizeId: '' },
      false,
    );
    expect(s.kind).toBe('no-match');
    expect(s.org).toBeNull();
    const s2 = resolveOrgChooseState(
      [{ organizeId: null, topOrganizeId: '   ', name: 'Cơ sở null fixture' }],
      operator,
      false,
    );
    expect(s2.kind).toBe('no-match');
    expect(s2.org).toBeNull();
  });

  it('name nullable/trống giữ nguyên null, ghi chú nói rõ tên trống', () => {
    for (const name of [null, undefined, '', '   ']) {
      const s = resolveOrgChooseState(
        [{ organizeId: TOP, topOrganizeId: null, name }],
        operator,
        false,
      );
      expect(s.kind).toBe('single');
      expect(s.org?.name ?? null).toBe(name ?? null);
      expect(s.note).toContain('Tên cơ sở trong dữ liệu trả về đang trống');
    }
  });
});

describe('dot-2232 wiring page + degradation /api/menu giữ nguyên', () => {
  it('page: không catch-trả-rỗng, alert khi load-error, không orgs[0]/chữ API thô', () => {
    const page = read('src/app/chon-co-so/page.tsx');
    expect(page).not.toContain('.catch(() => [])');
    expect(page).not.toContain('orgs[0]');
    expect(page).not.toContain('`OrgList`');
    expect(page).toContain('resolveOrgChooseState(orgResult.orgs, operator, orgResult.loadError)');
    expect(page).toContain("role={state.kind === 'load-error' ? 'alert' : undefined}");
    expect(page).toContain('plainCellText(org?.name)');
    expect(page).not.toContain('chỉ có một cơ sở trong triển khai này');
  });

  it('/api/menu dot-179 catch-trả-rỗng giữ nguyên (degradation có chủ đích)', () => {
    const route = read('src/app/api/menu/route.ts');
    expect(route).toContain('getOrgList(operator).catch(() => [])');
  });
});
