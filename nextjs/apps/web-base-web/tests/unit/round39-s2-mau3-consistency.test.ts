import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 39 S2 web-base-web: rà soát nhất quán mẫu 3 trên toàn bộ
 * TSX của cổng (thanh trên xanh biển đậm, menu ngang, không thanh
 * bên, nội dung full màn hình không gom giữa, trắng trong, một
 * xanh duy nhất #003087). Guard này quét mọi tệp .tsx trong src,
 * không chỉ vài trang mẫu, để điểm lệch mới không lọt lại.
 *
 * Điểm lệch đã sửa trong vòng này: đoạn giới thiệu bị bó
 * max-w-3xl/max-w-2xl ở BaseDot160Tools/ClientsDataPanel, hai
 * đầu bảng nền xanh đậm (bảng chính đầu xám nhạt), nền hồng
 * bg-red-50 ở hộp lỗi/nút xóa, dấu sao bắt buộc text-red-600
 * lệch tông đỏ lỗi, rounded-md ở UsersClient, huy hiệu tròn
 * rounded-full ở trang cơ sở, chú thích thanh bên cũ ở
 * LogoutButton.
 *
 * Ngoại lệ có chủ đích, không phải gom nội dung: thẻ đăng nhập
 * và hộp thoại xác nhận max-w-md (biểu mẫu/hộp thoại hẹp chuẩn
 * HIS, trang bao ngoài vẫn full màn hình), ô tìm từ điển
 * sm:max-w-sm và chữ lỗi trong ô bảng max-w-40 (kích thước điều
 * khiển/ô, không phải vùng chứa trang), ô bảng max-w-[240px],
 * danh mục thả xuống của Shell, chấm trạng thái rounded-full
 * h-1.5/h-2, bóng shadow-lg duy nhất cho danh mục thả xuống
 * của Shell, vàng #ffdd00 chỉ cho tiêu điểm/bỏ qua điều hướng
 * trên thanh xanh, đỏ chỉ cho lỗi/phá hủy.
 *
 * Residual trung thực: hai bảng xám cùng tồn tại trong TSX —
 * bảng chuẩn token mẫu 3 (#212b32/#4c6272/#d8dde0) và bảng
 * trang danh mục (#1f2a33/#425466/#42525e/#5a6b76/#d0d7de).
 * Guard khóa danh sách hex hiện có để không thêm màu mới; hợp
 * nhất hai bảng xám cần một vòng quét riêng có kiểm tra tương
 * phản và ảnh chụp, không gộp vội vào slice này. globals.css
 * thuộc slice khác, guard này không đọc/sửa tệp đó.
 */
const SRC = join(process.cwd(), 'src');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(full);
    return entry.name.endsWith('.tsx') ? [full] : [];
  });
}

// Bỏ chú thích để chữ trong chú thích (ví dụ "không thanh bên",
// "cấm gradient") không bị tính là lớp thật; giữ nguyên chuỗi
// chứa "//" như địa chỉ SSO.
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const files = tsxFiles(SRC).map((full) => ({
  rel: relative(process.cwd(), full),
  code: strip(readFileSync(full, 'utf8')),
}));

const ALLOWED_HEX = new Set([
  '#003087', // xanh biển đậm duy nhất
  '#00215c', // hover của xanh chính
  '#212b32', '#4c6272', '#768692', '#d8dde0', '#f0f4f5', // xám chuẩn token mẫu 3
  '#1f2a33', '#425466', '#42525e', '#5a6b76', '#d0d7de', '#e5e9ec', // xám trang danh mục (residual ở trên)
  '#ffffff',
  '#b91c1c', // đỏ lỗi/phá hủy
  '#ffdd00', // vàng tiêu điểm trên thanh xanh
  '#c2dcec', '#eaf4fa', // chữ phụ trên thanh trên xanh đậm của Shell
]);

// Vùng chứa bị bó chiều ngang chỉ được phép ở các ngoại lệ trên.
const MAX_W_EXCEPTIONS: Record<string, string[]> = {
  'src/components/LoginForm.tsx': ['max-w-md'],
  'src/components/OceanConfirmDialog.tsx': ['max-w-md'],
  'src/components/ClientsDataPanel.tsx': ['sm:max-w-sm'],
  'src/components/BaseDot160Tools.tsx': ['max-w-40'],
};

describe('vòng 39 S2 — nhất quán mẫu 3 toàn cổng web-base-web', () => {
  it('quét đủ toàn bộ TSX, không thanh bên, không gradient', () => {
    expect(files.length).toBeGreaterThanOrEqual(60);
    for (const { rel, code } of files) {
      expect(code, rel).not.toMatch(/<aside\b/);
      expect(code, rel).not.toMatch(/\bsidebar\b/i);
      expect(code, rel).not.toMatch(/gradient/i);
      expect(code, rel).not.toMatch(/\bbg-gradient/);
    }
  });

  it('nội dung full màn hình: không mx-auto/container, không bó max-w ngoài ngoại lệ', () => {
    for (const { rel, code } of files) {
      expect(code, rel).not.toMatch(/\bmx-auto\b/);
      expect(code, rel).not.toMatch(/className="[^"]*\bcontainer\b/);
      const narrowing =
        code.match(
          /\b(?:sm:|md:|lg:|xl:)?max-w-(?:xs|sm|md|lg|xl|[0-9]xl|screen(?:-[a-z]+)?|prose|[0-9]+)\b/g,
        ) ?? [];
      expect(narrowing.sort(), rel).toEqual(
        [...(MAX_W_EXCEPTIONS[rel] ?? [])].sort(),
      );
    }
  });

  it('một xanh duy nhất: hex trong danh sách khóa, màu đặt tên chỉ đỏ lỗi', () => {
    for (const { rel, code } of files) {
      for (const hex of code.match(/#[0-9a-fA-F]{6}\b/g) ?? []) {
        expect(ALLOWED_HEX.has(hex.toLowerCase()), `${rel} ${hex}`).toBe(true);
      }
      const named =
        code.match(
          /\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|divide|placeholder|accent|caret|decoration|shadow)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-[0-9]+\b/g,
        ) ?? [];
      for (const cls of named) {
        expect(cls, rel).toMatch(/-red-(200|700|800)$/);
      }
      expect(code, rel).not.toContain('bg-red-50');
      expect(code, rel).not.toContain('text-red-600');
    }
  });

  it('bo góc nhỏ và phẳng: không rounded-md/lg/xl, tròn chỉ chấm trạng thái, bóng chỉ danh mục Shell', () => {
    for (const { rel, code } of files) {
      expect(code, rel).not.toMatch(/\brounded-(?:md|lg|xl|2xl|3xl)\b/);
      for (const line of code.split('\n')) {
        if (line.includes('rounded-full')) {
          expect(line, rel).toMatch(/\bh-(?:1\.5|2)\b/);
        }
      }
      const shadows = code.match(/\bshadow-(?:sm|md|lg|xl|2xl|inner)\b/g) ?? [];
      if (rel === 'src/components/Shell.tsx') {
        expect(shadows, rel).toEqual(['shadow-lg']);
      } else {
        expect(shadows, rel).toEqual([]);
      }
    }
  });

  it('đầu bảng xám nhạt thống nhất, không mảng xanh đậm trong bảng', () => {
    for (const { rel, code } of files) {
      expect(code, rel).not.toMatch(/<thead[^>]*bg-\[#003087\]/i);
    }
    const dot160 = files.find((f) => f.rel.endsWith('BaseDot160Tools.tsx'));
    const clients = files.find((f) => f.rel.endsWith('ClientsDataPanel.tsx'));
    expect(dot160?.code).toContain('<thead className="bg-[#f0f4f5] text-[#212b32]">');
    expect(clients?.code).toContain('<thead className="bg-[#f0f4f5] text-[#212b32]">');
  });

  it('mọi trang qua Shell thanh trên xanh đậm menu ngang, trừ đăng nhập có thanh trên riêng', () => {
    const pages = files.filter((f) => /src\/app\/.*\/page\.tsx$/.test(f.rel) || f.rel === 'src/app/page.tsx');
    expect(pages.length).toBeGreaterThanOrEqual(30);
    for (const { rel, code } of pages) {
      if (rel === 'src/app/login/page.tsx') {
        expect(code, rel).toContain('bg-[#003087]');
        expect(code, rel).toContain('w-full max-w-none');
      } else if (rel === 'src/app/doi-mat-khau/page.tsx') {
        // Phiên hạn chế buộc đổi mật khẩu: trang cô lập không menu
        // có chủ đích, vẫn trắng full màn hình vạch đỉnh một xanh.
        expect(code, rel).toContain('w-full max-w-none');
        expect(code, rel).toContain('border-t-[#003087]');
      } else if (
        rel === 'src/app/du-lieu-co-ban/dang-bao-che/lien-he-cach-dung/page.tsx'
      ) {
        // Route cũ chỉ chuyển hướng về tab, không trình bày gì.
        expect(code, rel).toContain('redirect(');
        expect(code, rel).not.toContain('<main');
      } else {
        expect(code, rel).toMatch(/<Shell\b|CatalogPageShell/);
      }
    }
    const shell = files.find((f) => f.rel === 'src/components/Shell.tsx');
    expect(shell?.code).toContain('bg-[#003087]');
    expect(shell?.code).toMatch(/<nav\b/);
    expect(shell?.code).not.toMatch(/<aside\b/);
  });
});
