import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 70 — S2 UI mẫu 3. Residual vòng 69: menu chính
 * (Shell) đã bỏ next/link vì hover/touch prefetch RSC vô điều
 * kiện dù prefetch={false} (Next 15.5.31), bấm nhanh hủy
 * stream đang bay -> Firefox ghi "TypeError: Error in input
 * stream" ra console. Liên kết nội dung trong trang còn
 * nguyên cơ chế đó: 18 chỗ <Link prefetch={false}> trong 12
 * file (trang chủ, người dùng, chi tiết người dùng, chọn
 * người dùng, cài đặt, nhật ký, thông báo, thông tin cá
 * nhân, xem trước hồ sơ, HangMucTypes, PatientSearch) — rê
 * chuột qua dòng người dùng/chỉ số rồi bấm ngay vẫn hủy
 * stream prefetch như lỗi menu vòng 68/69.
 * Sửa: component client dùng chung ContentLink theo đúng mẫu
 * NavLink vòng 69 — giữ href thật (ctrl/cmd/chuột giữa mở
 * tab mới, sao chép địa chỉ), bấm thường router.push giữ
 * điều hướng RSC (kèm nhận lại phiên SSO vòng 36), không
 * hover/touch prefetch nên không còn stream bị hủy. Trang
 * server component dùng được vì ContentLink là client
 * component nhận href/className/aria-label/data-testid.
 * Assertion cũ cần parent cập nhật: mrqc-r63-s1 mock
 * 'next/link' cho trang chủ (mock thừa, vô hại — trang chủ
 * không còn import next/link; ContentLink không bị render
 * trong test đó nên useRouter không chạy). Không test cũ
 * nào ghim <Link/prefetch trong 12 file nội dung (đã rà
 * tests/unit: chỉ r69 ghim Shell, r34/r36 là prefetch phía
 * middleware/SSO, không phải JSX).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const rel = join(dir, name);
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });
}

const CONTENT_FILES: Array<[string, number]> = [
  ['src/app/cai-dat/page.tsx', 1],
  ['src/app/ho-so/xem-truoc/page.tsx', 1],
  ['src/app/nguoi-dung/UsersClient.tsx', 2],
  ['src/app/nguoi-dung/[account]/UserDetailClient.tsx', 2],
  ['src/app/nguoi-dung/chon/page.tsx', 1],
  ['src/app/nguoi-dung/page.tsx', 1],
  ['src/app/nhat-ky/page.tsx', 1],
  ['src/app/page.tsx', 4],
  ['src/app/thong-bao/page.tsx', 1],
  ['src/app/thong-tin-ca-nhan/page.tsx', 2],
  ['src/components/HangMucTypes.tsx', 1],
  ['src/components/PatientSearch.tsx', 1],
];

describe('MRQC r70 S2 — liên kết nội dung hết hover prefetch gây Error in input stream', () => {
  it('không file nào trong src còn next/link/<Link/prefetch (kể cả Shell vòng 69)', () => {
    const offenders = walk('src')
      .filter((p) => /\.(tsx|ts)$/.test(p))
      .filter((p) => {
        const s = read(p);
        return s.includes("from 'next/link'") || s.includes('<Link') || s.includes('prefetch={');
      });
    expect(offenders).toEqual([]);
  });

  it('ContentLink là client component tự điều hướng bằng router.push khi bấm thường', () => {
    const link = read('src/components/ContentLink.tsx');
    expect(link.startsWith("'use client';")).toBe(true);
    expect(link).toContain("from 'next/navigation'");
    expect(link).toContain('useRouter');
    expect(link).toContain('router.push(href)');
    expect(link).toContain('e.preventDefault()');
    expect(link).not.toMatch(/console\./);
  });

  it('phím bổ trợ/chuột giữa không bị chặn: href thật cho mở tab mới/sao chép địa chỉ', () => {
    const link = read('src/components/ContentLink.tsx');
    expect(link).toContain('<a href={href}');
    expect(link).toContain('e.button !== 0');
    expect(link).toContain('e.metaKey');
    expect(link).toContain('e.ctrlKey');
    expect(link).toContain('e.shiftKey');
    expect(link).toContain('e.altKey');
    expect(link).toContain('e.defaultPrevented');
  });

  it('ContentLink giữ aria-label/data-testid/className như Link cũ', () => {
    const link = read('src/components/ContentLink.tsx');
    expect(link).toContain('aria-label={ariaLabel}');
    expect(link).toContain('data-testid={testId}');
    expect(link).toContain('className={className}');
  });

  it('đủ 18 liên kết nội dung trong 12 file chuyển sang ContentLink, không sót chỗ nào', () => {
    let total = 0;
    for (const [file, count] of CONTENT_FILES) {
      const s = read(file);
      expect(s, file).toContain("from '@/components/ContentLink'");
      expect(s.match(/<ContentLink/g), file).toHaveLength(count);
      total += count;
    }
    expect(total).toBe(18);
  });

  it('href/aria-label/data-testid thật giữ nguyên sau khi đổi component', () => {
    expect(read('src/app/nguoi-dung/page.tsx')).toContain('href="/nguoi-dung/chon"');
    expect(read('src/app/nguoi-dung/chon/page.tsx')).toContain('href="/nguoi-dung"');
    expect(read('src/app/cai-dat/page.tsx')).toContain('href="/nhat-ky"');
    expect(read('src/app/nhat-ky/page.tsx')).toContain('href="/cai-dat"');
    expect(read('src/app/thong-bao/page.tsx')).toContain('href="/thong-bao-chua-doc"');
    expect(read('src/app/thong-tin-ca-nhan/page.tsx')).toContain('href="/chon-co-so"');
    expect(read('src/components/HangMucTypes.tsx')).toContain('href="/cay-loai-mau-benh-an"');
    expect(read('src/app/nguoi-dung/UsersClient.tsx')).toContain(
      'data-testid={`nguoi-dung-row-${trimmedCode(r.account)}`}',
    );
    expect(read('src/app/page.tsx')).toContain('aria-label="Trang trước cách dùng thuốc"');
    expect(read('src/app/page.tsx')).toContain('aria-label="Trang sau cách dùng thuốc"');
    expect(read('src/components/PatientSearch.tsx')).toContain('href={l.href}');
    expect(read('src/app/ho-so/xem-truoc/page.tsx')).toContain('href={XEM_TRUOC_TREE_HREF}');
  });
});
