import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3303 PREMIUM Tổ chức (senior tự approve, mẫu admin console
 * HIS/EMR hiện đại + NHS/GOV.UK): banner hero gradient + biểu tượng
 * SVG + chip phạm vi cho mọi màn Tổ chức, thẻ chỉ số từ dữ liệu
 * thật đã tải (không bịa số, đang tải/lỗi không hiện thẻ), bảng/
 * biểu mẫu/trạng thái rỗng premium ở tra cứu cơ sở. Chỉ trình bày:
 * không đổi nghiệp vụ/API/route/quyền/form-binding, h1 và testid
 * cũ giữ nguyên, tiếng Việt có dấu.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const tc = (p: string) => read(`src/app/to-chuc/${p}`);

const premium = tc('ToChucPremium.tsx');
const users = tc('nguoi-dung/UsersClient.tsx');
const staff = tc('nhan-vien/StaffClient.tsx');
const organize = tc('OrganizeLookup.tsx');

const PAGES: Array<[string, string, string]> = [
  ['page.tsx', 'to-chuc', 'Quản lý tổ chức'],
  ['khoa-phong/page.tsx', 'khoa-phong', 'Khoa / Phòng'],
  ['nhan-vien/page.tsx', 'nhan-vien', 'Nhân viên'],
  ['nguoi-dung/page.tsx', 'nguoi-dung', 'Người dùng hệ thống'],
  ['vai-tro/page.tsx', 'vai-tro', 'Vai trò'],
  ['phan-quyen/page.tsx', 'phan-quyen', 'Phân quyền vai trò'],
  ['menu/page.tsx', 'menu', 'Menu chức năng'],
  ['nut-chuc-nang/page.tsx', 'nut', 'Nút chức năng'],
  ['ung-dung/page.tsx', 'ung-dung', 'Ứng dụng hệ thống'],
  ['chuc-vu/page.tsx', 'chuc-vu', 'Chức vụ'],
  ['du-an/page.tsx', 'du-an', 'Dự án / gói mẫu'],
  ['to-hop/page.tsx', 'to-hop', 'Tổ hợp (mẫu gộp)'],
];

describe('dot-3303 hero Tổ chức dùng chung', () => {
  it('đầu trang trắng full ngang, eyebrow, chip phạm vi, biểu tượng SVG', () => {
    expect(premium).toContain('his-hero tc5-hero mb-5 w-full max-w-none');
    expect(premium).toContain('data-testid="to-chuc-hero"');
    expect(premium).toContain('Quản trị tổ chức · Base HOSP');
    expect(premium).toContain('aria-label="Phạm vi màn hình"');
    expect(premium).not.toContain('blur-3xl');
    expect(premium).not.toContain('bg-gradient');
    expect(premium).toContain('<svg');
    expect(premium).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });

  it('h1 chữ đậm trên nền trắng, nguyên văn tại trang', () => {
    expect(premium).toContain('[&_h1]:text-slate-900');
    expect(premium).toContain('[&_h1]:font-bold');
    expect(tc('vai-tro/page.tsx')).toContain('>Vai trò</h1>');
  });

  it('chỉ trình bày: không gọi API/fetch, không đổi route', () => {
    expect(premium).not.toContain('fetch(');
    expect(premium).not.toContain('/api/');
    expect(premium).not.toContain('useRouter');
  });
});

describe('dot-3303 mọi màn Tổ chức có hero', () => {
  it.each(PAGES)('%s dùng hero icon %s, h1 "%s"', (file, icon, title) => {
    const src = tc(file);
    expect(src).toContain('<ToChucHero');
    expect(src).toContain(`icon="${icon}"`);
    expect(src).toContain(`>${title}</h1>`);
    expect(src).toContain('Dữ liệu thật');
  });

  it('chi tiết người dùng: hero + ghi chú chỉ-đọc giữ testid', () => {
    const src = tc('nguoi-dung/[account]/page.tsx');
    expect(src).toContain('<ToChucHero');
    expect(src).toContain('Người dùng:');
    expect(src).toContain('data-testid="readonly-note"');
    expect(tc('nguoi-dung/page.tsx')).toContain('data-testid="readonly-note"');
  });
});

describe('dot-3303 thẻ chỉ số từ dữ liệu thật', () => {
  it('người dùng: tổng/hiển thị/khoa/khóa từ state đã tải, ẩn khi tải/lỗi', () => {
    expect(users).toContain('rows !== null && !loadError');
    expect(users).toContain('data-testid="nguoi-dung-count"');
    expect(users).toContain("testId=\"nguoi-dung-stats\"");
    expect(users).toContain("label: 'Tổng người dùng', value: String(total)");
    expect(users).toContain("label: 'Đang hiển thị', value: String(rows.length)");
    expect(users).toContain('value: String(deptOptions.length)');
    expect(users).toContain('rows.filter((r) => r.locked === true).length');
    expect(users).toContain('Chỉ tính các dòng đang hiển thị');
  });

  it('nhân viên: dòng chức vụ/số người/toàn bộ nguồn từ state đã tải', () => {
    expect(staff).toContain('rows !== null && !loadError');
    expect(staff).toContain('data-testid="nhan-vien-count" aria-live="polite"');
    expect(staff).toContain("testId=\"nhan-vien-stats\"");
    expect(staff).toContain("label: 'Dòng chức vụ', value: String(total)");
    expect(staff).toContain("label: 'Số người', value: String(distinctPeople)");
    expect(staff).toContain('value: String(upstreamTotal)');
  });

  it('cơ sở: bản ghi/cây/hiệu lực từ lưới thật, ẩn khi chưa có lưới/lỗi', () => {
    expect(organize).toContain('grid && !gridError');
    expect(organize).toContain("testId=\"organize-stats\"");
    expect(organize).toContain('value: String(grid.records)');
    expect(organize).toContain('value: String(flatTree.length)');
    expect(organize).toContain('grid.rows.filter((r) => r.active).length');
  });

  it('thẻ KPI có vạch màu, số tabular, nhãn tiếng Việt có dấu', () => {
    expect(premium).toContain('his-kpi');
    expect(premium).toContain('tabular-nums');
    expect(premium).toContain('Chỉ số tóm tắt từ dữ liệu đang hiển thị');
  });
});

describe('dot-3303 bảng/biểu mẫu/trạng thái rỗng premium', () => {
  it('tra cứu cơ sở: thẻ mục, nút chính phẳng, rỗng dạng thẻ', () => {
    expect(organize).toContain('his-surface mt-8');
    expect(organize).toContain('bg-[#003087] hover:bg-[#00215C]');
    expect(organize).not.toContain('bg-gradient');
    expect(organize).toContain('his-state his-state-empty');
    expect(organize).toContain('Không có cơ sở nào khớp điều kiện tra cứu');
    expect(organize).toContain('id="org-grid-panel"');
    expect(organize).toContain('id="org-tree-list"');
  });

  it('toolbar tìm kiếm dạng thẻ trắng, nút chính phẳng, badge khóa', () => {
    for (const src of [users, staff]) {
      expect(src).toContain('rounded-lg border border-slate-200 bg-white p-4');
      expect(src).toContain('bg-[#003087] hover:bg-[#00215C]');
      expect(src).toContain('rounded-md');
      expect(src).not.toContain('bg-gradient');
    }
    expect(users).toContain('bg-red-50 text-red-800 ring-red-200');
    expect(users).toContain('bg-white text-[#003087] ring-slate-300');
  });
});
