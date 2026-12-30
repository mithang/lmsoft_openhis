import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 39 S1 web-base-web: xóa 15 gradient legacy còn sót trong
 * globals.css (sidebar 1, hero trang chủ/đăng nhập 3, nền trạng
 * thái trống 1, vạch thương hiệu 1, vạch tiêu đề mục 1, dải đáy
 * hero đăng nhập 1, thanh trên cùng 1, chân trang 2, trang hệ
 * thống 4), thay bằng màu phẳng mẫu 3: một xanh biển đậm duy
 * nhất #003087, trắng #ffffff, nền xám nhạt #f0f4f5 — trắng
 * trong nghiêm túc, không chuyển màu trang trí. Không đổi chức
 * năng/logic; lớp mẫu 3 cuối tệp vẫn là lớp thắng khi hiển thị.
 *
 * Tên token --his-gradient-* được giữ vì nơi dùng ngoài tệp còn
 * tham chiếu, nhưng mọi giá trị đều là màu phẳng mẫu 3, không
 * còn hàm chuyển màu nào trong toàn bộ CSS của cổng.
 *
 * Vòng 41 S1 cập nhật theo vòng 40 S3b: 7 khối :root đã gộp
 * thành một khối duy nhất ở đầu tệp nên bản sao hex của token ở
 * cuối tệp không còn; mỗi token khai đúng một lần trong :root
 * và trỏ về token mẫu 3. Guard khóa dạng var kèm hex của token
 * mẫu 3 đích (màu hiệu lực không đổi), cấm bản sao hex quay lại
 * và cấm khai trùng token.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const globals = read('src/app/globals.css');
// Bỏ chú thích để chữ nhắc token trong chú thích không tính là
// khai báo thật khi khóa token và đếm số lần khai.
const globalsCode = globals.replace(/\/\*[\s\S]*?\*\//g, '');
// Khối :root duy nhất ở đầu tệp (vòng 40 S3b): nơi khai mọi token.
const rootBlock = globalsCode.match(/^:root \{[\s\S]*?^\}/m)?.[0] ?? '';

function cssFiles(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir), { withFileTypes: true })
    .flatMap((entry) => {
      const rel = join(dir, entry.name);
      if (entry.isDirectory()) return cssFiles(rel);
      return entry.name.endsWith('.css') ? [rel] : [];
    })
    .sort();
}

const GRADIENT_FN =
  /(?:linear|radial|conic|repeating-linear|repeating-radial)-gradient\s*\(/g;

describe('vòng 39 S1 — 0 gradient legacy, màu phẳng mẫu 3', () => {
  it('globals.css không còn hàm gradient nào', () => {
    expect(globals.match(GRADIENT_FN) ?? []).toHaveLength(0);
  });

  it('mọi tệp CSS trong src không còn hàm gradient nào', () => {
    const files = cssFiles('src');
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(read(file).match(GRADIENT_FN) ?? [], file).toHaveLength(0);
    }
  });

  it('các vị trí legacy cũ nay dùng màu phẳng mẫu 3', () => {
    // Hero trang chủ/đăng nhập: xanh biển đậm phẳng một màu.
    expect(globals).toContain(
      '.his-home-hero,\n.his-login-hero {\n  background-color: #003087;',
    );
    // Nền trạng thái trống: trắng phẳng qua token bề mặt mẫu 3
    // trong :root duy nhất, hex đích vẫn là trắng #ffffff.
    expect(rootBlock).toContain('--his-empty-bg: var(--his-mau3-surface);');
    expect(rootBlock).toContain('--his-mau3-surface: #ffffff;');
    // Trang hệ thống: nền xám nhạt phẳng mẫu 3.
    expect(globals).toContain('background: var(--his-mau3-bg);');
    // Không còn màu xanh sáng trang trí riêng của gradient cũ
    // (vòng bóng tiêu điểm rgb(18 131 195 / 0.22) không thuộc
    // phạm vi slice này nên không khẳng định tại đây).
    expect(globals).not.toContain('#7fc3e6');
    expect(globals).not.toContain('rgb(127 195 230');
  });

  it('token --his-gradient-* cũ chỉ trả màu phẳng mẫu 3', () => {
    // Một :root duy nhất; mỗi token khai đúng một lần tại đó, trỏ
    // về token mẫu 3 mà hex đích khóa đúng màu phẳng hiệu lực cũ.
    expect(globalsCode.match(/^:root \{/gm)).toHaveLength(1);
    expect(rootBlock).not.toBe('');
    for (const line of [
      '--his-gradient-primary: var(--his-mau3-blue);',
      '--his-gradient-primary-hover: var(--his-mau3-blue);',
      '--his-gradient-sidebar: var(--his-mau3-blue);',
      '--his-gradient-thead: var(--his-mau3-header-grey);',
      '--his-gradient-page: var(--his-mau3-bg);',
      '--his-mau3-blue: #003087;',
      '--his-mau3-header-grey: #e8edee;',
      '--his-mau3-bg: #f0f4f5;',
    ]) {
      expect(rootBlock).toContain(line);
    }
    // Bản sao hex ở cuối tệp (trước vòng 40) không được quay lại,
    // và không token nào bị khai trùng ở bất kỳ đâu trong tệp.
    for (const line of [
      '--his-gradient-primary: #003087;',
      '--his-gradient-primary-hover: #003087;',
      '--his-gradient-sidebar: #003087;',
      '--his-gradient-thead: #e8edee;',
      '--his-gradient-page: #f0f4f5;',
    ]) {
      expect(globalsCode).not.toContain(line);
    }
    for (const name of [
      '--his-gradient-primary',
      '--his-gradient-primary-hover',
      '--his-gradient-sidebar',
      '--his-gradient-thead',
      '--his-gradient-page',
      '--his-empty-bg',
    ]) {
      expect(globalsCode.split(`${name}:`).length - 1, name).toBe(1);
    }
  });
});
