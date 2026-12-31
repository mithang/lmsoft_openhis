import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 55 slice S3 web-base-web — rà accessibility/diacritics
 * (focus, aria, đích chạm 44px, tương phản, tiếng Việt có dấu,
 * 0 CJK) ngoài Shell.tsx/globals.css.
 *
 * Khuyết thật còn sót sau vòng 51 S3 (role="alert" không bọc
 * nút/liên kết hành động trong src/components):
 * (1) Trang chủ src/app/page.tsx còn 3 hộp Mau3Alert
 *     role="alert" bọc mỗi hộp 2 liên kết hành động (thử tải
 *     lại / xem chi tiết / mở danh mục). Vùng live assertive
 *     chỉ nên bọc câu chữ lỗi; liên kết nằm trong vùng live bị
 *     trình đọc màn hình đọc dồn cùng thông báo và khó tới
 *     bằng điều hướng liên kết. Nay liên kết nằm ngoài hộp
 *     alert, ngay dưới hộp, đúng mẫu VisitNumChart vòng 51;
 *     giữ nguyên href, chữ, data-testid của hộp chứa, đích
 *     chạm ≥44px cả hai chiều và viền focus-visible đặc 2px.
 * (2) Nhãn ô tích bị khóa bằng aria-disabled vẫn hiện
 *     cursor-pointer (và hover như bấm được): nhãn cơ sở ủy
 *     quyền AppOrgAuthClient (busy/staleAuth), khung ô tích
 *     biểu mẫu BaseCrudClient (saving), hai nhãn ô tích xuất
 *     Excel BaseDot160Tools (busy) — nhãn xuất cột còn dùng
 *     has-[:disabled] trong khi ô tích chỉ có aria-disabled
 *     nên selector không bao giờ khớp. Nay con trỏ/hover theo
 *     đúng điều kiện khóa, khớp nhãn chọn liên hệ BaseCrud
 *     đã đúng từ trước; không đổi guard chặn đổi lựa chọn.
 *
 * Rà soát không thấy khuyết khác trong phạm vi: 0 CJK trong
 * src, chữ hiển thị có dấu, cặp chữ/nền đang dùng đạt AA,
 * không tabIndex dương. Guard quét tĩnh, không thay kiểm
 * chứng trình đọc màn hình thật (BLOCKED trong VM) hay
 * web-checker live của vòng.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const channels = [0, 2, 4].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

const home = read('src/app/page.tsx');

/** Tách từng khối <AppAlert ...>...</AppAlert> của trang chủ. */
function alertBlocks(src: string): string[] {
  return [...src.matchAll(/<AppAlert\b[\s\S]*?<\/AppAlert>/g)].map((m) => m[0]);
}

describe('vòng 55 S3 — hộp alert trang chủ không bọc liên kết hành động', () => {
  it('Mau3Alert vẫn là role="alert" (chỉ đổi nơi đặt liên kết)', () => {
    expect(read('src/components/Mau3Alert.tsx')).toContain('role="alert"');
  });

  it('cả 3 hộp alert trang chủ chỉ bọc câu chữ, không bọc Link/nút', () => {
    const blocks = alertBlocks(home);
    expect(blocks).toHaveLength(3);
    for (const block of blocks) {
      expect(block).not.toContain('<Link');
      expect(block).not.toContain('<button');
      expect(block).not.toContain('<a ');
    }
  });

  it('6 liên kết hành động nằm ngoài hộp alert, giữ nguyên href/chữ', () => {
    const outside = home.replace(/<AppAlert\b[\s\S]*?<\/AppAlert>/g, '');
    for (const href of [
      'href="/"',
      'href="/#trang-thai-ket-noi"',
      'href="/du-lieu-co-ban/dang-bao-che"',
      'href="/du-lieu-co-ban/cach-dung-thuoc"',
    ]) {
      expect(outside, href).toContain(href);
    }
    expect(outside.match(/Thử tải lại trang chủ/g) ?? []).toHaveLength(3);
    expect(outside).toContain('Xem chi tiết từng nguồn');
    expect(outside).toContain('Mở danh mục dạng bào chế');
    expect(outside).toContain('Mở danh mục cách dùng thuốc');
    // Hộp chứa giữ nguyên data-testid cho kiểm tra live/e2e.
    for (const testid of ['jwt-blocked-banner', 'formulations-error', 'drug-usage-error']) {
      expect(home, testid).toContain(`data-testid="${testid}"`);
    }
  });

  it('liên kết hành động đạt đích chạm 44px hai chiều + focus đặc 2px, chữ đạt AA', () => {
    const links = [...home.matchAll(/<Link[^>]*className="([^"]*)"[^>]*>\s*(?:Thử tải lại trang chủ|Xem chi tiết từng nguồn|Mở danh mục)/g)];
    expect(links).toHaveLength(6);
    for (const [, cls] of links) {
      expect(cls).toContain('min-h-[44px]');
      expect(cls).toContain('min-w-[44px]');
      expect(cls).toContain('focus-visible:outline-2');
      expect(cls).toContain('focus-visible:outline-[#003087]');
    }
    // Chữ trắng trên nút chính, chữ xanh biển trên trắng/xám nhạt.
    expect(contrastRatio('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('003087', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 55 S3 — nhãn ô tích khóa không hiện con trỏ bấm được', () => {
  it('AppOrgAuthClient: nhãn cơ sở theo busy/staleAuth', () => {
    const src = read('src/components/AppOrgAuthClient.tsx');
    expect(src).toContain("${busy || staleAuth ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-[#f0f4f5]'}");
    expect(src).not.toContain('flex min-h-[44px] cursor-pointer items-center gap-3');
  });

  it('BaseCrudClient: khung ô tích biểu mẫu theo saving', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain("${saving ? 'cursor-not-allowed forced-colors:!text-[GrayText]' : 'cursor-pointer hover:bg-[#f0f4f5]'}");
    expect(src).not.toContain('min-w-[44px] cursor-pointer items-center gap-2 rounded-sm px-2 transition hover:bg-[#f0f4f5]');
  });

  it('BaseDot160Tools: hai nhãn ô tích theo busy, bỏ selector chết has-[:disabled]', () => {
    const src = read('src/components/BaseDot160Tools.tsx');
    expect(src).not.toContain('has-[:disabled]');
    expect(src.match(/\$\{busy \? 'cursor-not-allowed' : 'cursor-pointer hover:/g) ?? []).toHaveLength(2);
  });
});

describe('vòng 55 S3 — 0 CJK, không tabIndex dương trong src (trừ Shell)', () => {
  it('quét toàn bộ .ts/.tsx', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    const files = walk(join(appRoot, 'src')).filter(
      (f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('Shell.tsx'),
    );
    expect(files.length).toBeGreaterThan(50);
    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      expect(src, file).not.toMatch(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
      expect(src, file).not.toMatch(/tabIndex=\{[1-9]/);
    }
  });
});
