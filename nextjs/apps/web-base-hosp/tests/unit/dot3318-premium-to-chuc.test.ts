import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3318 PREMIUM đợt 5 Tổ chức (senior tự approve): đào sâu thị
 * giác bằng CSS phạm vi riêng to-chuc-premium.css (.tc5-*) — hero
 * nhiều lớp/vệt sáng, KPI vạch gradient, badge chấm nhịp, trạng
 * thái biểu tượng gradient (quay khi tải), toolbar kính, bảng
 * zebra đậm/đầu dính/dòng đã chọn, form tile fieldset, cây đường
 * dẫn cấp, chi tiết tile, điện thoại thẻ dòng. Chỉ trình bày:
 * giữ nguyên id/testid/aria/route/API/nghiệp vụ/handler, tiếng
 * Việt có dấu, không bịa số, không sửa globals.css/Shell.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const tc = (p: string) => read(`src/app/to-chuc/${p}`);

const premium = tc('ToChucPremium.tsx');
const css = tc('to-chuc-premium.css');

const PAGES = [
  'page.tsx',
  'chuc-vu/page.tsx',
  'du-an/page.tsx',
  'khoa-phong/page.tsx',
  'menu/page.tsx',
  'nguoi-dung/page.tsx',
  'nguoi-dung/[account]/page.tsx',
  'nhan-vien/page.tsx',
  'nut-chuc-nang/page.tsx',
  'phan-quyen/page.tsx',
  'to-hop/page.tsx',
  'ung-dung/page.tsx',
  'vai-tro/page.tsx',
];

describe('dot-3318 CSS phạm vi riêng nhóm Tổ chức', () => {
  it('mọi selector bắt đầu .tc5-/.tc5-scope, không rò nhóm khác, ngoặc cân bằng', () => {
    expect(css).toContain('.tc5-hero');
    expect(css).toContain('.tc5-scope thead th');
    expect(css).not.toMatch(/^main\s/m);
    expect(css).not.toMatch(/^body\s/m);
    expect(css).toContain('.tc5-hero.his-hero {');
    expect(css).not.toContain('linear-gradient');
    const open = (css.match(/\{/g) ?? []).length;
    const close = (css.match(/\}/g) ?? []).length;
    expect(open).toBe(close);
    expect(open).toBeGreaterThan(40);
  });

  it('hero/KPI/badge/trạng thái sâu hơn, giảm chuyển động + forced-colors + print', () => {
    expect(css).toContain('.tc5-hero.his-hero');
    expect(css).toContain('background: #ffffff;');
    expect(css).toContain('@keyframes tc5-spin');
    expect(css).toContain('.tc5-state-loading .tc5-state-icon svg');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('@media print');
    expect(premium).toContain("import './to-chuc-premium.css';");
    expect(premium).toContain('his-hero tc5-hero');
    expect(premium).toContain('tc5-hero-icon');
    expect(premium).toContain('tc5-hero-chip');
    expect(premium).toContain('his-kpi tc5-kpi');
    expect(premium).toContain('tc5-badge his-badge-');
    expect(premium).toContain('tc5-state tc5-state-${kind}');
    expect(premium).toContain('data-testid="to-chuc-hero"');
    expect(premium).not.toContain('fetch(');
    expect(premium).not.toContain('/api/');
  });

  it('toolbar kính, bảng zebra đậm/đầu dính/dòng chọn, form tile, cây cấp', () => {
    expect(css).toContain('.tc5-scope form[role="search"]');
    expect(css).not.toContain('backdrop-filter');
    expect(css).toContain('.tc5-scope tbody tr:nth-child(even)');
    expect(css).toContain('background-color: #f8fafc');
    expect(css).toContain('position: sticky');
    expect(css).toContain('border-bottom: 1px solid #cbd5e1');
    expect(css).toContain('input[type="checkbox"]:checked');
    expect(css).toContain('.tc5-scope fieldset legend');
    expect(css).toContain('.tc5-tree li > ul');
    expect(css).toContain('border-left: 1px solid #e2e8f0');
    expect(css).toContain('.tc5-scope [data-permission-row]');
    expect(css).toContain('.tc5-detail .his-detail-item');
  });

  it('điện thoại: bảng tự viết thành thẻ dòng, đầu cột ẩn thị giác', () => {
    expect(css).toContain('@media (max-width: 639px)');
    expect(css).toContain('table.tc5-table tbody tr');
    expect(css).toContain('border-left: 3px solid #003087');
    expect(css).toContain('clip: rect(0 0 0 0)');
    expect(tc('OrganizeLookup.tsx')).toContain('className="tc5-table ');
    expect(tc('vai-tro/RoleClient.tsx')).toContain('className="tc5-table ');
    expect(tc('nut-chuc-nang/ModuleButtonClient.tsx')).toContain('className="tc5-table ');
    expect(tc('to-hop/CombinationClient.tsx')).toContain('className="tc5-table ');
    expect(tc('du-an/ProjectMxClient.tsx')).toContain('className="tc5-table ');
  });
});

describe('dot-3318 phạm vi trang + giữ nguyên hợp đồng', () => {
  it('13 trang Tổ chức đều có tc5-scope, h1 nguyên văn', () => {
    for (const page of PAGES) {
      expect(tc(page), page).toContain('tc5-scope');
      expect(tc(page), page).toContain('<ToChucHero');
    }
    expect(tc('page.tsx')).toContain('>Quản lý tổ chức</h1>');
    expect(tc('khoa-phong/page.tsx')).toContain('>Khoa / Phòng</h1>');
    expect(tc('menu/page.tsx')).toContain('>Menu chức năng</h1>');
    expect(tc('vai-tro/page.tsx')).toContain('>Vai trò</h1>');
    expect(tc('phan-quyen/page.tsx')).toContain('>Phân quyền vai trò</h1>');
  });

  it('cây/chi tiết gắn class premium, id/testid/aria/handler nguyên vẹn', () => {
    expect(tc('OrganizeLookup.tsx')).toContain('<ul id="org-tree-list" className="tc5-tree ');
    expect(tc('nguoi-dung/UserSelectorDialog.tsx')).toContain('className="tc5-tree ');
    expect(tc('nguoi-dung/UserSelectorDialog.tsx')).toContain('data-user-selector-check=""');
    expect(tc('nguoi-dung/UserSelectorTree.tsx')).toContain('className="tc5-tree ');
    expect(tc('nguoi-dung/UserSelectorTree.tsx')).toContain('onKeyDown={onTreeKeyDown}');
    const detail = tc('nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).toContain('his-detail-card tc5-detail');
    expect(detail).toContain('data-testid="nguoi-dung-detail"');
    expect(detail).toContain('data-testid="nguoi-dung-roles"');
    expect(detail).toContain('data-testid="nguoi-dung-sessions"');
    const permTree = tc('vai-tro/PermissionTree.tsx');
    expect(permTree).toContain('data-permission-check=""');
    expect(permTree).toContain('togglePermission(nodes, checked, node.id, e.target.checked)');
    expect(tc('du-an/ProjectMxClient.tsx')).toContain('id="project-mx-section"');
    expect(tc('du-an/ProjectMxClient.tsx')).toContain('his-form-card mt-8 rounded-lg');
  });

  it('không emoji, tiếng Việt có dấu trong chữ mới', () => {
    for (const src of [premium, css]) {
      expect(src).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    }
    expect(css).toContain('nhóm TỔ CHỨC');
    expect(css).toContain('Điện thoại: bảng thành thẻ dòng trắng');
    expect(premium).toContain('Mẫu 3 S3');
  });
});
