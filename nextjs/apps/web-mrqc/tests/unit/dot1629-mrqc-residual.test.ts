import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { filterRows, normalizeSearchText } from '@/lib/browse-filter';
import { workspaceOf } from '@/lib/menu';
import { filterNoticeGroups } from '@/lib/notice-group';
import { normalizeGrid } from '@/lib/sso-admin';

/**
 * dot-1629 (residual MRQC chắc chắn, stacked dot-1624 7cad0376b; base
 * V2.2 544f734ca):
 * (0) BẮT BUỘC verify dot-1624 FAIL: 5 assertion cũ ở dot1592:40-41 và
 * dot1608:62,66-67 còn khóa state.applied/applied trong khi nguồn đã
 * đổi loadedApplied ở dot-1624 — cập nhật đúng loadedApplied, không
 * nới guard (kèm not.toContain('state.applied') ở cả hai file).
 * (1) Tìm kiếm client-side ghi "không phân biệt dấu" nhưng chỉ
 * lowerCase: gõ "Nhập viện"/"Đại hạn" không khớp dữ liệu gốc không dấu
 * "Nhap vien"/"Dai han" (ManageBrowse/BllxTree/nhóm thông báo/trang
 * chủ/drug-usage); đ/Đ không tách bằng NFD.
 * (2) ManageBrowse/BllxTree/HangMucTypes: body rỗng mất mã HTTP,
 * data sai shape nuốt thành danh sách trống; BllxTree/HangMucTypes
 * thử lại bằng reload cả trang (mất từ khóa), chi tiết BllxTree không
 * đóng khi đổi từ khóa.
 * (3) Trang chủ ?page=2.5 hiện "Trang 2.5" cắt dòng lệch; drug-usage
 * page/rows lẻ/Infinity, yplx lạ gửi NaN lên gốc thành 502.
 * (4) normalizeGrid/Users total âm/lẻ hiện thẳng lên đếm/trang;
 * typo "Tác không nằm…" ở sso-admin; UserDetail lỗi không có thử lại;
 * NoticeTabs role=tab trơ không tabpanel/phím mũi tên.
 * Giữ apiPath/payload/mặc định, không đụng Sfzh policy (parent quyết)/
 * polling nhịp/Shell/HO71.
 * DEPENDENCY: merge chuỗi MRQC …1624–1629 và dot-1137 + dot-1242
 * trước khi lên live. MRQC merge chặn tới khi commit này được merge
 * (chứa sửa 5 assertion verify dot-1624 FAIL).
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const manageBrowse = read('src/components/ManageBrowse.tsx');
const bllxTree = read('src/components/BllxTree.tsx');
const hangMucTypes = read('src/components/HangMucTypes.tsx');
const dashboard = read('src/app/page.tsx');
const drugUsage = read('src/app/api/drug-usage/route.ts');
const ssoAdminRoute = read('src/app/api/sso-admin/route.ts');
const userDetail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
const noticeTabs = read('src/components/NoticeTabs.tsx');
const dot1592 = read('tests/unit/dot1592-mrqc-residual.test.ts');
const dot1608 = read('tests/unit/dot1608-mrqc-residual.test.ts');

describe('dot-1629 MRQC residual chắc chắn', () => {
  it('verify dot-1624 FAIL: 5 assertion cũ đã sang loadedApplied, không nới guard', () => {
    for (const src of [dot1592, dot1608]) {
      expect(src).toContain("{...emptyProps(state.grid, state.loadedApplied, 'dòng nhật ký')}");
      expect(src).toContain("{...emptyProps(state.grid, state.loadedApplied, 'vai trò')}");
    }
    expect(read('src/components/SsoAdminGrids.tsx')).not.toContain('state.applied');
    expect(dot1608).toContain(
      'function emptyProps(grid: SsoAdminGrid<unknown> | null, loadedApplied: string, noun: string)',
    );
  });

  it('tìm kiếm không phân biệt dấu/hoa-thường, gồm đ/Đ', () => {
    expect(normalizeSearchText('Nhập viện')).toBe('nhap vien');
    expect(normalizeSearchText('Đại hạn ĐÔNG y')).toBe('dai han dong y');
    expect(normalizeSearchText(null)).toBe('');
    const rows = [
      { Mbbm: '00338', Mbmc: 'Nhap vien Ghi chep' },
      { Mbbm: '00364', Mbmc: 'Dai han Y lenh' },
    ];
    expect(filterRows(rows, { query: 'Nhập viện', searchFields: ['Mbmc'] }).map((r) => r.Mbbm)).toEqual([
      '00338',
    ]);
    expect(filterRows(rows, { query: 'đại hạn', searchFields: ['Mbmc'] }).map((r) => r.Mbbm)).toEqual([
      '00364',
    ]);
    // Gõ không dấu vẫn khớp dữ liệu có dấu (chiều ngược lại).
    expect(
      filterRows([{ Mbmc: 'Nhập viện' }], { query: 'nhap vien', searchFields: ['Mbmc'] }),
    ).toHaveLength(1);
    expect(
      filterNoticeGroups([{ GroupName: 'Thong bao van ban' }], 'thông báo'),
    ).toHaveLength(1);
    expect(workspaceOf('Đông y')).toBe('Chung');
    expect(workspaceOf('Dược phẩm')).toBe('Dược');
    expect(workspaceOf('Nội trú')).toBe('Nội trú');
  });

  it('ManageBrowse/BllxTree/HangMucTypes: HTTP lỗi/body rỗng/data sai shape là lỗi, thử lại tại chỗ', () => {
    expect(manageBrowse).toContain('await res.json().catch(() => null)');
    expect(manageBrowse).toContain('dataRows === null'); // dot-2145 objectRows
    expect(manageBrowse).not.toContain('setRows(Array.isArray(json.data) ? json.data : []);');
    for (const src of [bllxTree, hangMucTypes]) {
      expect(src).toContain('await res.json().catch(() => null)');
      expect(src).toContain('types === null || templates === null'); // dot-2145 objectRows
      expect(src).toContain('onRetry={() => void load()}');
      expect(src).not.toContain('window.location.reload()');
      expect(src).toContain("fetch('/api/qc/cay-loai-mau')");
    }
    // BllxTree tìm không dấu + đóng chi tiết khi đổi từ khóa.
    expect(bllxTree).toContain('normalizeSearchText(t.Mbmc).includes(q)');
    expect(bllxTree).toContain('setSelectedTemplate(null);');
  });

  it('trang chủ/drug-usage: page/rows nguyên kẹp biên, yplx chỉ 1/2, tìm không dấu', () => {
    // dot-2087: Number()+finite/floor -> intParamOf (chặt hơn: hex/
    // exponent cũng về fallback, khóa chi tiết ở dot2087 test).
    expect(dashboard).toContain('Math.max(1, intParamOf(sp.page, 1) || 1)');
    expect(dashboard).toContain('normalizeSearchText(q)');
    expect(drugUsage).toContain("Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10))");
    expect(drugUsage).toContain("yplxParam === '1' || yplxParam === '2'");
    expect(drugUsage).toContain('normalizeSearchText(sp.get');
    expect(drugUsage).not.toContain("Number(sp.get('yplx'))");
  });

  it('normalizeGrid đếm/trang hỏng fail-closed (dot-2164); typo sso-admin; UserDetail thử lại; NoticeTabs đủ mẫu tab', () => {
    // dot-2164: đếm hỏng/payload thiếu không còn kẹp/lùi fallback
    // thành tổng giả — ném lỗi để route 502 (mẫu web-mrms dot-2163).
    expect(() => normalizeGrid({ rows: [{}, {}], total: -2, page: 0, records: -5 }, (r) => r))
      .toThrow('không đúng định dạng');
    expect(() => normalizeGrid({ rows: [{}], total: 3.9, page: 2.5, records: 41.2 }, (r) => r))
      .toThrow('không đúng định dạng');
    expect(() => normalizeGrid(null, (r) => r)).toThrow('không đúng định dạng');
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }, (r) => r))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(ssoAdminRoute).toContain('Thao tác không nằm trong danh sách cho phép');
    expect(ssoAdminRoute).not.toContain("'Tác không nằm");
    expect(userDetail).toContain('onRetry={() => void load()}');
    expect(userDetail).toContain('if (seq !== seqRef.current) return;');
    expect(noticeTabs).toContain('aria-controls="notice-panel-chua-doc"');
    expect(noticeTabs).toContain('role="tabpanel" id="notice-panel-cho-xu-ly"');
    expect(noticeTabs).toContain("e.key === 'ArrowRight'");
    expect(noticeTabs).toContain('data-testid="notice-tab-chua-doc"');
  });
});
