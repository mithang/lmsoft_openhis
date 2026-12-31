import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 32 S1 web-base-web: thương hiệu thanh bên bị cắt "Viet H…"
 * (web-checker vòng 31 quan sát trên web thật). Nguyên nhân đo
 * được: thanh bên máy tính rộng 288px (lg:w-72), hàng thương hiệu
 * gồm đệm ngang 32px + biểu tượng 44px + hai khoảng 12px + huy
 * hiệu "Cổng quản trị" co cứng khoảng 115px, cột chữ chỉ còn
 * khoảng 73px nên lớp truncate cắt mất tên cổng.
 *
 * Senior tự phê duyệt (docs/round32-s1-brand.md): bỏ huy hiệu khỏi
 * hàng ngang, đưa xuống dưới dòng phụ trong cùng cột chữ; tên
 * thương hiệu bỏ truncate, cho xuống dòng (break-words) kèm title
 * đầy đủ, nên hiển thị trọn ở mọi bề rộng/phóng to thay vì dấu ba
 * chấm. Giữ premium ocean xanh biển + trắng, đích chạm 44px,
 * tương phản AA, tiếng Việt có dấu, không đổi menu/route/phiên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shell = read('src/components/Shell.tsx');
// Vòng 54 S1: mốc cắt cũ stale — 'his-nav-details' nay xuất
// hiện lần đầu trong mã phím điều hướng trước khối thương hiệu
// nên lát cắt rỗng; mốc đúng là thẻ mở khối thương hiệu và thẻ
// details điều hướng di động sau thanh trên mẫu 3.
const brandBlock = shell.slice(
  shell.indexOf('<div className="his-brand'),
  shell.indexOf('<details className="his-nav-details'),
);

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

describe('vòng 32 S1 — thương hiệu thanh bên hiển thị trọn', () => {
  it('tên thương hiệu không còn truncate, xuống dòng được và có title đầy đủ', () => {
    expect(brandBlock).toContain('title="Viet HIS — Base Web"');
    expect(brandBlock).toContain('>Viet HIS — Base Web</span>');
    const titleLine = brandBlock
      .split('\n')
      .find((line) => line.includes('>Viet HIS — Base Web</span>'));
    expect(titleLine).toBeDefined();
    expect(titleLine).not.toContain('truncate');
    expect(titleLine).toContain('break-words');
    expect(titleLine).toContain('text-white');
  });

  it('huy hiệu xuống dưới dòng phụ trong cột chữ, không còn co cứng cùng hàng', () => {
    const titleAt = brandBlock.indexOf('>Viet HIS — Base Web</span>');
    const subtitleAt = brandBlock.indexOf('Quản trị dữ liệu cơ sở');
    const badgeAt = brandBlock.indexOf('Cổng quản trị');
    expect(titleAt).toBeGreaterThan(-1);
    expect(subtitleAt).toBeGreaterThan(titleAt);
    expect(badgeAt).toBeGreaterThan(subtitleAt);
    // Huy hiệu nằm trong cột chữ (trước thẻ đóng cột) và tự co theo
    // nội dung ở dòng riêng, không phải phần tử shrink-0 của hàng.
    const badgeLine = brandBlock
      .split('\n')
      .find((line) => line.includes('Cổng quản trị') || line.includes('sm:inline-flex'));
    expect(badgeLine).toBeDefined();
    expect(brandBlock).toContain('sm:inline-flex');
    expect(brandBlock).toContain('w-fit');
    expect(brandBlock).not.toContain('sm:block');
  });

  it('dòng phụ xuống dòng được, tiếng Việt có dấu', () => {
    const subtitleLine = brandBlock
      .split('\n')
      .find((line) => line.includes('Quản trị dữ liệu cơ sở'));
    expect(subtitleLine).toBeDefined();
    expect(subtitleLine).toContain('break-words');
    expect(brandBlock).not.toContain('Quan tri du lieu');
    expect(brandBlock).not.toContain('Cong quan tri');
  });

  it('đích chạm thương hiệu ≥44px, nhãn đọc màn hình và vòng focus giữ nguyên', () => {
    expect(brandBlock).toContain('min-h-[44px]');
    expect(brandBlock).toContain('h-11 w-11 shrink-0');
    expect(brandBlock).toContain('aria-label="Viet HIS — Base Web, về trang chủ"');
    expect(brandBlock).toContain('focus-visible:ring-inset');
    expect(brandBlock).toContain('focus-visible:ring-white');
    expect(brandBlock).toContain('prefetch={false}');
  });

  it('tương phản AA trên cả hai đầu gradient xanh biển', () => {
    // Tên trắng, dòng phụ #C2DCEC, huy hiệu #EAF4FA trên nền huy
    // hiệu trắng 10% phủ gradient #073B5C→#0A4D73 (pha màu tính
    // tay: #204F6C và #225F81). Chữ nhỏ cần ≥4,5:1 (WCAG 1.4.3).
    expect(contrast('FFFFFF', '073B5C')).toBeGreaterThanOrEqual(7);
    expect(contrast('FFFFFF', '0A4D73')).toBeGreaterThanOrEqual(7);
    expect(contrast('C2DCEC', '073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('C2DCEC', '0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('EAF4FA', '204F6C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('EAF4FA', '225F81')).toBeGreaterThanOrEqual(4.5);
    expect(brandBlock).toContain('text-[#C2DCEC]');
    expect(brandBlock).toContain('text-[#EAF4FA]');
  });
});
