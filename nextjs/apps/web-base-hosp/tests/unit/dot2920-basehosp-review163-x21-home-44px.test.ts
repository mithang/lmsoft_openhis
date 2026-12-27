import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2920 (review163 slice1, X-21): trang chủ còn 25 link inline
 * cao ~20px đo live r162 (17 link nhóm MENU_GROUPS render từ 1
 * template + 7 link inline câu "Đủ 59 trang" + 1 link phân trang
 * hiển thị ở trang 1; template "Trang trước" cùng họ). Senior tự
 * approve (WCAG 2.5.5 target 44px, mẫu dot-2901/2907/2912):
 * link nhóm -> flex min-h-[44px] items-center (hàng danh sách
 * chạm được trọn chiều cao, giữ gạch chân/màu/href); link inline
 * trong câu + phân trang -> inline-flex min-h-[44px] items-center
 * align-middle (boundingBox >=44px, giữ nguyên văn câu chữ/dấu
 * câu ngoài link). Thêm focus-visible ring teal đồng bộ nút SSO
 * cùng trang. Không đổi href/nhãn/nghiệp vụ, không đụng Shell/
 * components dùng chung/globals.css. Nút SSO + input + nút Tìm
 * kiếm đã min-h-[44px] từ trước, khóa luôn tại đây: MỌI
 * a/Link/button/input/select/textarea trong page.tsx phải có
 * min-h-[44px] (sr-only duy nhất là label, không phải control).
 * X-21 giữ PARTIAL tới live boundingBox desktop+mobile của
 * web-checker; test này chỉ khóa nguồn.
 */
const root = join(__dirname, '..', '..');
const page = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');

/** Mọi thẻ tương tác trong page.tsx kèm className của nó. */
function interactiveTags(src: string): { tag: string; cls: string }[] {
  const tags: { tag: string; cls: string }[] = [];
  const re = /<(a|Link|button|input|select|textarea)\b[^>]*?className="([^"]*)"/g;
  for (const m of src.matchAll(re)) tags.push({ tag: m[1], cls: m[2] });
  return tags;
}

describe('dot2920 X-21 trang chủ vùng bấm >=44px', () => {
  it('mọi a/Link/button/input/select/textarea trong page.tsx đều min-h-[44px]', () => {
    const tags = interactiveTags(page);
    // 1 template nhóm + 7 inline + 2 phân trang + 1 SSO + input + button
    expect(tags).toHaveLength(13);
    for (const { tag, cls } of tags) {
      expect(cls, `<${tag}> ${cls}`).toContain('min-h-[44px]');
      // a/Link/button cần flex/inline-flex để min-h thành boundingBox;
      // input là replaced element, min-h tự đủ.
      if (tag !== 'input') expect(cls, `<${tag}> ${cls}`).toMatch(/\b(inline-)?flex\b/);
    }
    expect(page).not.toMatch(/min-[hw]-\[(?:[0-9]|1[0-9]|2[0-9]|3[0-9]|4[0-3])px\]/);
  });

  it('số học 25 link r162: MENU_GROUPS 17 mục (5+6+6) + 7 inline + 1 phân trang hiển thị', () => {
    const groups = page.slice(page.indexOf('const MENU_GROUPS'), page.indexOf('export default'));
    expect(groups.match(/\{ href: '\//g)).toHaveLength(17);
    expect(page.match(/className="inline-flex min-h-\[44px\] items-center rounded-sm px-1 align-middle text-teal-800 underline/g)).toHaveLength(9);
  });

  it('link nhóm flex 44px giữ href/nhãn động, không link giả', () => {
    expect(page).toContain(
      '<Link prefetch={false} href={it.href} className="flex min-h-[44px] items-center break-words rounded-sm px-1 text-sm text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">',
    );
  });

  it('giữ nguyên href/nhãn 7 link inline + phân trang (chỉ đổi class)', () => {
    for (const href of [
      '/to-chuc', '/tu-dien', '/du-lieu-co-ban/thuoc', '/thanh-toan/hang-muc-phi',
      '/phuc-hoi/hang-muc-phi', '/san-pham/loai-san-pham', '/he-thong/cau-hinh-toan-cuc',
    ]) {
      expect(page).toContain(`href="${href}"`);
    }
    expect(page).toContain('Trang trước');
    expect(page).toContain('Trang sau');
    expect(page).toContain('href="/api/auth/return-sso-home"');
  });

  it('không div/span/li onClick, sr-only chỉ là label tìm kiếm', () => {
    expect(page).not.toMatch(/<(div|span|li)[^>]*onClick/);
    expect(page.match(/sr-only/g)).toHaveLength(1);
    expect(page).toContain('<label className="sr-only" htmlFor="q">');
  });
});
