import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Mẫu 3 hồi quy S6 — guard TOÀN APP web-base-hosp (bổ sung cho
 * mau3-s1..s6 vốn chỉ khóa từng phạm vi slice): thanh trên xanh
 * biển đậm #003087 + menu ngang (khóa chi tiết ở mau3-s1), nội
 * dung FULL màn hình không gom content, trắng nghiêm túc một
 * xanh, tiếng Việt hiển thị đầy đủ dấu, 0 CJK hiển thị trong
 * src (tên tổ chức demo là dữ liệu DB chờ tên thật, không nằm
 * trong src). Chỉ đọc tĩnh src, không đổi nghiệp vụ/API/testid.
 *
 * Đợt 2 hồi quy mẫu 3 (các slice amber đã sửa src): banner/nền
 * amber bg-amber-* và xanh lá thành công emerald/green phải
 * bằng 0 toàn app (docs/mau3-quyet-dinh.md: cấm amber trang
 * trí, cảnh báo thường dùng trắng + vạch #003087, ngoại lệ
 * ngữ nghĩa duy nhất là đỏ lỗi/xóa). Ngoại lệ duy nhất còn
 * lại: nhánh alert lỗi thật trong DynamicMenuNav giữ
 * bg-[#FFFBEB] + border-amber-300 + chữ #78350F có chủ đích
 * (khóa phân biệt theo từng banner ở dot3326) — trần mỗi
 * dấu hiệu đó là 1, các hex hổ phách khác (#92400E/#FEF3C7/
 * #B45309) bằng 0. Identifier DuLieuAmberNote không phải
 * class hiển thị nên không tính.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const rel = join(dir, name);
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });
}

/** Bỏ comment để chỉ kiểm code thật, không kiểm lịch sử ghi chú. */
function codeOnly(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
}

const tsxFiles = walk('src').filter((f) => f.endsWith('.tsx'));
const tsxCode = tsxFiles.map(
  (f) => [relative(root, join(root, f)), codeOnly(read(f))] as const,
);

describe('mẫu 3 hồi quy S6 — full màn hình, không gom content', () => {
  it('không mx-auto gom giữa ở bất kỳ tsx nào trong src', () => {
    for (const [file, code] of tsxCode) {
      expect(code, file).not.toContain('mx-auto');
    }
  });

  it('không max-w hẹp gom khối chính (chỉ 2 đoạn văn mô tả được phép)', () => {
    // Ngoại lệ hợp lý đã rà soát: đoạn mô tả một cột chữ, không
    // phải khối nội dung chính — BaseCrudClient mô tả màn hình
    // và loading mô tả chờ. Đăng nhập max-w-[26rem], hộp thoại
    // max-w-[650px], ô bảng max-w-[240px], tên người dùng
    // truncate max-w-[12rem] là dạng arbitrary, không thuộc
    // mẫu gom content này.
    const allowlist = new Set([
      'src/components/BaseCrudClient.tsx:max-w-3xl',
      'src/app/loading.tsx:max-w-prose',
    ]);
    for (const [file, code] of tsxCode) {
      for (const m of code.matchAll(
        /max-w-(?:sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|prose)\b/g,
      )) {
        expect(allowlist.has(`${file}:${m[0]}`), `${file}: ${m[0]}`).toBe(
          true,
        );
      }
    }
  });

  it('CSS không margin auto gom giữa khối chính', () => {
    for (const file of walk('src').filter((f) => f.endsWith('.css'))) {
      const css = codeOnly(read(file));
      expect(css, file).not.toMatch(/margin(?:-inline)?\s*:\s*(?:0\s+)?auto/);
    }
  });
});

describe('mẫu 3 hồi quy S6 — trắng nghiêm túc, một xanh #003087', () => {
  it('không gradient trình bày trong tsx toàn app', () => {
    for (const [file, code] of tsxCode) {
      expect(code, file).not.toMatch(
        /bg-gradient|linear-gradient|radial-gradient|conic-gradient/,
      );
    }
  });

  it('không màu trang trí bão hòa ngoài tông xanh/trắng trong tsx', () => {
    // Đỏ lỗi/xóa (ngoại lệ ngữ nghĩa) và alert lỗi thật
    // DynamicMenuNav có trần riêng ở test dưới; các họ màu
    // trang trí còn lại phải bằng 0 trên toàn app.
    for (const [file, code] of tsxCode) {
      expect(code, file).not.toMatch(
        /\b(?:bg|text|border|ring|from|via|to)-(?:teal|violet|purple|pink|rose|cyan|sky|indigo|orange|yellow|lime|fuchsia)-\d/,
      );
    }
  });

  it('amber/xanh lá hiển thị bằng 0, chỉ alert lỗi thật giữ vàng', () => {
    const all = tsxCode.map(([, code]) => code).join('\n');
    const count = (re: RegExp) => [...all.matchAll(re)].length;
    // Đợt 2 mẫu 3: nền/chữ/vòng amber và emerald/green hết hẳn.
    expect(count(/bg-amber/g)).toBe(0);
    expect(count(/\b(?:text|ring)-amber-\d/g)).toBe(0);
    expect(count(/\bborder-[lrtb]-amber-\d/g)).toBe(0);
    expect(
      count(/\b(?:bg|text|border|ring)-(?:emerald|green)-\d/g),
    ).toBe(0);
    // Ngoại lệ duy nhất: alert lỗi thật DynamicMenuNav
    // (menu-state-notice không loading) — mỗi dấu hiệu đúng 1.
    expect(count(/bg-\[#FFFBEB\]/gi)).toBeLessThanOrEqual(1);
    expect(count(/\bborder-amber-\d/g)).toBeLessThanOrEqual(1);
    expect(count(/#78350F/gi)).toBeLessThanOrEqual(1);
    // Hex hổ phách còn lại không còn nơi nào trong tsx.
    expect(count(/#(?:92400E|FEF3C7|B45309|F59E0B|FDE68A)/gi)).toBe(0);
    expect(count(/#(?:047857|065F46|059669|ECFDF5|A7F3D0)/gi)).toBe(0);
  });
});

describe('mẫu 3 hồi quy S6 — tiếng Việt có dấu, 0 CJK trong src', () => {
  it('không ký tự CJK trong src ts/tsx/css', () => {
    const cjk = /[㐀-䶿一-鿿豈-﫿]/;
    for (const file of walk('src').filter((f) =>
      /\.(ts|tsx|css)$/.test(f),
    )) {
      expect(cjk.test(read(file)), file).toBe(false);
    }
  });

  it('nhãn menu/thanh đáy/fallback hiển thị đầy đủ dấu', () => {
    const bottom = read('src/components/MobileBottomNav.tsx');
    for (const label of ['Trang chủ', 'Thông báo', 'Cơ sở', 'Giới thiệu']) {
      expect(bottom).toContain(`label: '${label}'`);
    }
    const shell = read('src/components/Shell.tsx');
    expect(shell).toContain('Hệ thống quản trị bệnh viện');
    expect(shell).toContain('aria-label="Trang chủ Base HOSP"');
    expect(shell).toContain('aria-label="Thông báo"');
    const menuLib = read('src/lib/dynamic-menu.ts');
    expect(menuLib).toContain("label: 'Trang chủ'");
    expect(menuLib).toContain("label: 'Thông báo hệ thống'");
    const nav = read('src/components/DynamicMenuNav.tsx');
    expect(nav).toContain('Có {hiddenCount} mục menu chưa hiển thị được.');
    expect(nav).toContain('aria-label="Điều hướng chính Base HOSP"');
  });
});
