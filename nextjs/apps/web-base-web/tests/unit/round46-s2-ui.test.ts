import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 46 S2 web-base-web — giao diện mẫu 3: trắng trong nghiêm
 * túc, một xanh biển đậm #003087, không chuyển màu, không thẻ
 * nhiều màu, nội dung trải hết màn hình không gom giữa, bảng
 * trắng đầu xám nhạt.
 *
 * Khuyết thật đã sửa: sáu hộp cảnh báo ở trang chủ, biểu đồ số
 * lượng người khám và đăng nhập dùng hộp dùng chung của gói
 * giao diện với nền phấn hồng/vàng/xanh nhạt theo mức độ kèm
 * biểu tượng cảm xúc — guard vòng 39 chỉ quét TSX của cổng nên
 * màu trong gói dùng chung lọt qua, và lớp nhuộm globals.css
 * không phủ các nền phấn đó. Nay cả sáu nơi dùng Mau3Alert của
 * cổng: nền trắng, viền xám nhạt, vạch trái một xanh (đỏ chỉ
 * cho lỗi thật), chữ tối, không biểu tượng cảm xúc.
 *
 * Residual trung thực: trạng thái tải/rỗng/lỗi và đầu bảng của
 * bảng dùng chung vẫn nằm trong gói giao diện ngoài phạm vi
 * slice này (đầu bảng đã được globals.css trả xám nhạt, chữ
 * xám xanh đã được nhuộm về mẫu 3; biểu tượng cảm xúc ở trạng
 * thái tải/rỗng/lỗi chưa xử lý tại nơi dùng). Hai bảng xám của
 * vòng 39 vẫn cùng tồn tại. Chưa kiểm trực tiếp trên trình
 * duyệt trong slice này — web-checker xác nhận máy tính và
 * điện thoại sau khi parent hợp nhất.
 */
const SRC = join(process.cwd(), 'src');
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(full);
    return entry.name.endsWith('.tsx') ? [full] : [];
  });
}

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

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 46 S2 — cảnh báo mẫu 3 trắng trong, một xanh', () => {
  it('không nơi nào còn nhập hộp cảnh báo nền phấn của gói dùng chung', () => {
    for (const { rel, code } of files) {
      expect(code, rel).not.toMatch(
        /import\s*\{[^}]*\bAppAlert\b[^}]*\}\s*from\s*'@his-next\/ui-web'/,
      );
      expect(code, rel).not.toMatch(
        /\bbg-(?:red|yellow|amber|green|blue|sky|teal|emerald|rose|orange|pink|purple|violet|indigo|cyan|lime|fuchsia)-(?:50|100)\b/,
      );
    }
  });

  it('cả sáu nơi dùng cảnh báo đều qua Mau3Alert của cổng', () => {
    const users = files.filter((f) => f.code.includes('<AppAlert'));
    expect(users.map((f) => f.rel).sort()).toEqual([
      'src/app/page.tsx',
      'src/components/LoginForm.tsx',
      'src/components/VisitNumChart.tsx',
    ]);
    const total = users.reduce(
      (sum, f) => sum + (f.code.match(/<AppAlert\b/g) ?? []).length,
      0,
    );
    expect(total).toBe(6);
    for (const f of users) {
      expect(f.code, f.rel).toContain(
        "import { Mau3Alert as AppAlert } from '@/components/Mau3Alert';",
      );
    }
  });

  it('Mau3Alert: trắng full chiều ngang, vạch một xanh, đỏ chỉ cho lỗi, không biểu tượng cảm xúc', () => {
    const alert = read('src/components/Mau3Alert.tsx');
    const code = strip(alert);
    expect(code).toContain('role="alert"');
    expect(code).toContain('w-full min-w-0 max-w-none');
    expect(code).toContain('bg-white');
    expect(code).toContain('border-[#d8dde0]');
    expect(code).toContain('border-l-4');
    expect(code).toContain("danger ? 'border-l-red-700' : 'border-l-[#003087]'");
    expect(code).toContain("danger ? 'text-red-800' : 'text-[#212b32]'");
    expect(code).toContain('shadow-none');
    expect(code).not.toMatch(/gradient/i);
    expect(code).not.toMatch(/\bmx-auto\b/);
    expect(code).not.toMatch(/⚠|⛔|ℹ|⏳|🗂/u);
    // Chỉ các màu mẫu 3 trong mã thật: xanh duy nhất, xám, đỏ lỗi.
    const hexes = new Set(
      [...code.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()),
    );
    expect([...hexes].sort()).toEqual(['#003087', '#212b32', '#d8dde0']);
    // Chữ tối và chữ lỗi đỏ trên nền trắng đều đạt AA.
    expect(contrast('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('991b1b', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('bảng trắng đầu xám nhạt và nội dung không gom giữa vẫn giữ nguyên', () => {
    for (const { rel, code } of files) {
      expect(code, rel).not.toMatch(/<thead[^>]*bg-\[#003087\]/i);
      expect(code, rel).not.toMatch(/\bmx-auto\b/);
      expect(code, rel).not.toMatch(/gradient/i);
    }
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('[&_thead_th]:!bg-[#f0f4f5]');
    expect(crud).toContain('[&_table]:!bg-white');
    const shell = read('src/components/Shell.tsx');
    expect(shell).toContain('his-main w-full min-w-0 flex-1');
    expect(shell).toContain('bg-[#003087]');
  });
});
