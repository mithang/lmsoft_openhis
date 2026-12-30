import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3312 PREMIUM đợt 4 Tổ chức (senior tự approve): đào sâu thị
 * giác trên nền dot-3303 — hero nhiều lớp, thẻ chỉ số có biểu tượng,
 * badge trạng thái/hiệu lực + khung trạng thái có biểu tượng dùng
 * chung, bảng đầu gradient/zebra/hover, form thẻ nền nhạt focus
 * ring, chi tiết dạng tile, cây menu/phân quyền badge cấp rõ ràng.
 * Chỉ trình bày: giữ nguyên chữ tiếng Việt có dấu, id/testid/aria/
 * route/API/nghiệp vụ/handler/checkbox; không bịa số, không nút giả.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const tc = (p: string) => read(`src/app/to-chuc/${p}`);

const premium = tc('ToChucPremium.tsx');
const users = tc('nguoi-dung/UsersClient.tsx');
const staff = tc('nhan-vien/StaffClient.tsx');
const organize = tc('OrganizeLookup.tsx');
const detail = tc('nguoi-dung/[account]/UserDetailClient.tsx');
const permTree = tc('vai-tro/PermissionTree.tsx');
const role = tc('vai-tro/RoleClient.tsx');

describe('dot-3312 hero + thẻ chỉ số sâu hơn', () => {
  it('đầu trắng full ngang, không vệt sáng/kính mờ', () => {
    expect(premium).toContain('his-hero tc5-hero mb-5 w-full max-w-none rounded-lg');
    expect(premium).not.toContain('linear-gradient');
    expect(premium).not.toContain('backdrop-blur');
    expect(premium).toContain('data-testid="to-chuc-hero"');
  });

  it('thẻ chỉ số có biểu tượng theo màn, hover nâng nhẹ, giảm chuyển động', () => {
    expect(premium).toContain('icon?: ToChucIcon');
    expect(premium).toContain('hover:-translate-y-0.5');
    expect(premium).toContain('motion-reduce:transform-none');
    expect(users).toContain("icon: 'nguoi-dung'");
    expect(staff).toContain("icon: 'nhan-vien'");
    expect(organize).toContain("icon: 'to-chuc'");
    // Số vẫn từ dữ liệu thật đã tải, không bịa số.
    expect(users).toContain("label: 'Tổng người dùng', value: String(total)");
    expect(staff).toContain('value: String(upstreamTotal)');
  });
});

describe('dot-3312 badge + trạng thái dùng chung', () => {
  it('ToChucBadge chấm + chữ theo tông, ToChucState có biểu tượng', () => {
    expect(premium).toContain('export function ToChucBadge');
    expect(premium).toContain('his-badge-dot');
    expect(premium).toContain('export function ToChucState');
    expect(premium).toContain("kind: 'empty' | 'error' | 'loading'");
    expect(premium).not.toContain('fetch(');
    expect(premium).not.toContain('/api/');
  });

  it('hiệu lực/ngừng dùng badge, chữ nguyên văn', () => {
    expect(organize).toContain("tone={r.active ? 'success' : 'neutral'}");
    expect(organize).toContain("'Hiệu lực' : 'Không hiệu lực'");
    expect(role).toContain("row.zt === '1' ? 'Hiệu lực' : 'Ngừng'");
    expect(tc('nut-chuc-nang/ModuleButtonClient.tsx')).toContain('ToChucBadge');
  });

  it('đang tải/rỗng có khung trạng thái, role + chữ giữ nguyên', () => {
    expect(organize).toContain('<ToChucState kind="loading" role="status">Đang tải cây cơ sở…</ToChucState>');
    expect(organize).toContain('Không có cơ sở nào còn hiệu lực.');
    expect(role).toContain('Đang tải cây quyền…');
    expect(tc('phan-quyen/PermissionTreeClient.tsx')).toContain('Đang tải danh sách vai trò…');
    expect(permTree).toContain('Tổ chức hiện tại chưa có menu hiệu lực nào để gán quyền.');
  });
});

describe('dot-3312 bảng/form/chi tiết premium', () => {
  it('bảng khung bo góc bóng, đầu gradient chữ hoa, chip mã, pill đếm', () => {
    expect(users).toContain('overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm');
    expect(users).toContain('his-table-count');
    expect(users).toContain('his-code-chip');
    expect(staff).toContain('his-code-chip');
    expect(tc('nut-chuc-nang/ModuleButtonClient.tsx')).toContain('#003087');
    expect(tc('nut-chuc-nang/ModuleButtonClient.tsx')).not.toContain('bg-gradient');
    expect(tc('nut-chuc-nang/ModuleButtonClient.tsx')).toContain('even:bg-slate-50 hover:bg-slate-100');
  });

  it('form thẻ trắng, ô nhập focus ring, nút chính phẳng', () => {
    expect(role).toContain('his-form-card');
    expect(role).toContain('focus:ring-2 focus:ring-[#003087]/40');
    expect(role).toContain('bg-[#003087] px-4 py-2 text-sm font-medium text-white hover:bg-[#00215C]');
    expect(role).not.toContain('bg-gradient');
    expect(role).toContain('rounded-full font-semibold');
  });

  it('chi tiết người dùng dạng tile, vai trò pill, phiên cảnh báo rõ', () => {
    expect(detail).toContain('his-detail-item');
    expect(detail).toContain('his-detail-card');
    expect(detail).toContain('data-testid="nguoi-dung-roles"');
    expect(detail).toContain('data-testid="nguoi-dung-sessions"');
    expect(detail).toContain('Vai trò đang giữ');
    expect(detail).toContain('Phiên đang mở');
  });
});

describe('dot-3312 cây menu/phân quyền rõ cấp', () => {
  it('cây quyền badge cấp, dòng đã chọn/một phần phân biệt, checkbox nguyên vẹn', () => {
    expect(permTree).toContain('Cấp {node.depth + 1}');
    expect(permTree).toContain('border-l-[#003087] bg-white/80');
    // Mẫu 3: dòng chọn một phần phân biệt bằng vạch xanh biển/
    // slate + nền trắng/xám nhạt, không còn amber.
    expect(permTree).toMatch(
      /isPartial \? 'border-l-(?:\[#003087\]|slate-\d+)[^']*'/,
    );
    expect(permTree).not.toMatch(/\b(?:bg|text|border|ring)-amber-\d/);
    expect(permTree).toContain('data-permission-check=""');
    expect(permTree).toContain('el.indeterminate = isPartial && !isChecked');
    expect(permTree).toContain('togglePermission(nodes, checked, node.id, e.target.checked)');
  });

  it('cây cơ sở + cây chọn người dùng badge cấp, sr-only cấp giữ nguyên', () => {
    expect(organize).toContain('id="org-tree-list"');
    expect(organize).toContain('Cấp {depth + 1}');
    expect(tc('nguoi-dung/UserSelectorDialog.tsx')).toContain('Cấp {depth + 1}');
    expect(tc('nguoi-dung/UserSelectorDialog.tsx')).toContain('data-user-selector-check=""');
    expect(tc('nguoi-dung/UserSelectorTree.tsx')).toContain('data-user-tree-check=""');
  });

  it('không nút giả, không emoji, tiếng Việt có dấu', () => {
    for (const src of [premium, users, staff, organize, detail, permTree]) {
      expect(src).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    }
    expect(premium).toContain('Chỉ số tóm tắt từ dữ liệu đang hiển thị');
  });
});
