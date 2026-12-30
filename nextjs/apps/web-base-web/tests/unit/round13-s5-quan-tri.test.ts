import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clientsSearchKey } from '@/components/ClientsDataPanel';

/**
 * Vòng 13 S5 web-base-web (quản trị / cấu hình toàn cục / phục hồi /
 * từ điển): premium ocean + tiếng Việt có dấu. LC-010 ClientsDataPanel
 * tìm không dấu vẫn khớp tên có dấu; nút xóa bộ lọc/từ khóa thật;
 * chọn/bỏ chọn cột xuất nhân viên; trang từ điển có dải hướng dẫn
 * premium như các trang danh mục khác. Không đổi API/logic nghiệp vụ.
 */
const app = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('vòng 13 S5 quản trị premium ocean, tiếng Việt có dấu', () => {
  it('LC-010: khóa tìm kiếm bỏ dấu, đ/Đ thành d, giữ nguyên chữ hiển thị', () => {
    expect(clientsSearchKey('Bệnh viện')).toBe('benh vien');
    expect(clientsSearchKey('Đà Nẵng')).toBe('da nang');
    expect(clientsSearchKey('  Quốc tịch  ')).toBe('  quoc tich  ');
    expect(clientsSearchKey('OrganizeType')).toBe('organizetype');
    const panel = app('src/components/ClientsDataPanel.tsx');
    expect(panel).toContain('clientsSearchKey(typeCode).includes(q)');
    expect(panel).toContain("a.localeCompare(b, 'vi')");
    expect(panel).toContain('Tìm theo mã hoặc tên, gõ không dấu vẫn khớp tên có dấu.');
    expect(panel).toContain('data-testid="clients-data-clear-search"');
    expect(panel).toContain('Xóa từ khóa');
    expect(panel).toContain('loại từ điển khớp từ khóa');
    // Mẫu 3 (vòng 36 S1): mã mono chữ #003087 trên trắng, không gradient/teal.
    expect(panel).not.toContain('gradient');
    expect(panel).toContain('font-mono text-[13px] font-bold text-[#003087]');
    expect(panel).toContain('[overflow-wrap:anywhere]');
    expect(panel).not.toMatch(/teal|emerald|#0f766e|#14b8a6/i);
  });

  it('quản trị người dùng: nút xóa bộ lọc thật, chú thích tổ chức đúng sự thật', () => {
    const users = app('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
    expect(users).toContain('data-testid="nguoi-dung-clear-filter"');
    expect(users).toContain('Xóa bộ lọc');
    expect(users).toContain("setAppliedKeyword('')");
    expect(users).toContain('cột Tổ chức hiển thị dấu gạch ngang, không hiện mã kỹ thuật');
    expect(users).not.toContain('mã rút gọn');
  });

  it('BaseDot160Tools: đếm cột đã chọn + chọn/bỏ chọn tất cả cột xuất', () => {
    const tools = app('src/components/BaseDot160Tools.tsx');
    expect(tools).toContain('Đã chọn {chosen.length} / {STAFF_EXPORT_COLS.length} cột xuất.');
    expect(tools).toContain('data-testid="staff-export-select-all"');
    expect(tools).toContain('Chọn tất cả cột');
    expect(tools).toContain('data-testid="staff-export-clear-cols"');
    expect(tools).toContain('Bỏ chọn tất cả');
  });

  it('từ điển: dải hướng dẫn premium ocean, vẫn giữ ClientsDataPanel LC-010', () => {
    const page = app('src/app/tu-dien/page.tsx');
    expect(page).toContain("import { PremiumGuideStrip } from '../danh-muc-thuoc/PremiumGuideStrip'");
    expect(page).toContain('Tra dữ liệu khởi tạo phía máy khách, tìm không cần gõ dấu.');
    expect(page).toContain('<ClientsDataPanel />');
  });

  it('cấu hình toàn cục + phục hồi giữ hero premium và hướng dẫn có dấu', () => {
    for (const rel of [
      'src/app/cau-hinh-toan-cuc/page.tsx',
      'src/app/phuc-hoi/khoan-thu/page.tsx',
      'src/app/phuc-hoi/phan-loai-phi/page.tsx',
    ]) {
      const page = app(rel);
      expect(page).toContain('PremiumCatalogHero');
      expect(page).toContain('PremiumGuideStrip');
      expect(page).not.toMatch(/teal|emerald/i);
    }
  });
});
