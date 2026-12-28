import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3079 slice6 demo assets/flow web-base-hosp (cơ sở V2.2
 * 73200339b, demo tối 2026-12-30, chỉ portal đầu tiên).
 * Quy trình 6 bước: Planning (nghiên cứu VNPT HIS / Viettel HIS /
 * FPT.eHospital: luồng theo chặng, danh mục chuẩn hóa một nơi;
 * Oracle Health Command Center / Epic Grand Central: tổng quan
 * trạng thái trước, luồng theo chặng) → Review (senior tự phê
 * duyệt: trang giới thiệu là điểm rơi chặng 1 nhưng chỉ hai hộp
 * phẳng không điều hướng — nâng cấp hẹp hero + lưới sáu chặng
 * liên kết thật, máy tính hai/ba cột, điện thoại một cột, chạm
 * 44px, không nút/số giả, ZZFAKE nói rõ, không đụng Shell.tsx)
 * → Development (chỉ src/app/gioi-thieu/page.tsx + khóa này)
 * → Testing (khóa đối chiếu sáu chặng/route thật/tài sản công
 * khai; không live/login/build) → Review (web-checker chụp máy
 * tính + điện thoại trang giới thiệu trên bản dựng trình diễn)
 * → Publishing (commit cục bộ chờ parent; không merge/push,
 * HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const page = readFileSync(join(appRoot, 'src/app/gioi-thieu/page.tsx'), 'utf8');
const doc = readFileSync(
  join(appRoot, 'docs/kich-ban-demo-6-chang-dot3067.md'),
  'utf8',
);

describe('dot-3079 trang giới thiệu dẫn luồng demo sáu chặng', () => {
  it('đủ sáu chặng đúng thứ tự kịch bản dot-3067, tiếng Việt có dấu', () => {
    const titles = [
      'Trang chủ và trạng thái kết nối',
      'Tổ chức, con người và phân quyền',
      'Dữ liệu cơ bản dùng chung',
      'Thanh toán: hạng mục phí và giường bệnh',
      'Thông báo và hội chẩn',
      'Kết và bước tiếp theo',
    ];
    let at = -1;
    for (const title of titles) {
      const next = page.indexOf(title);
      expect(next, title).toBeGreaterThan(at);
      at = next;
    }
    for (let i = 1; i <= 6; i += 1) {
      expect(page).toContain(`Chặng ${i}`);
      expect(doc).toContain(`Chặng ${i}`);
    }
    expect(page).toContain('Luồng trình diễn sáu chặng');
    expect(page).toContain('khoảng mười phút');
    // Hộp phẳng sơ sài cũ đã thay bằng hero/thẻ đồng bộ trang chủ.
    expect(page).toContain('his-hero');
    expect(page).toContain('his-surface');
    expect(page).not.toContain('rounded-md border border-slate-200 bg-white p-4');
    expect(page).not.toContain('bệnh viện  —');
  });

  it('mọi liên kết chặng là route thật có page.tsx, không nút giả', () => {
    const hrefs = [...page.matchAll(/href: '([^']+)'/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThanOrEqual(10);
    for (const href of hrefs) {
      const rel = href === '/' ? 'src/app/page.tsx' : `src/app${href}/page.tsx`;
      expect(existsSync(join(appRoot, rel)), href).toBe(true);
      expect(doc, href).toContain(href === '/' ? 'quay về `/`' : href);
    }
    expect(page).not.toContain('<button');
    expect(page).toContain('prefetch={false}');
  });

  it('máy tính hai/ba cột, điện thoại một cột, chạm 44px, không tràn ngang', () => {
    expect(page).toContain('grid-cols-1');
    expect(page).toContain('sm:grid-cols-2');
    expect(page).toContain('lg:grid-cols-3');
    expect(page).toContain('min-h-[44px]');
    expect(page).toContain('[&_*]:min-w-0');
    expect(page).toContain('break-words');
    expect(page).toContain('focus-visible:ring-2');
  });

  it('giữ phạm vi/lưu ý cũ, nói rõ ZZFAKE và giới hạn portal đầu tiên', () => {
    for (const needle of [
      'Giới thiệu nền tảng | Base HOSP',
      'aria-label="Phạm vi quản trị"',
      'aria-label="Lưu ý về dữ liệu"',
      'không hiển thị số liệu quản trị',
      'ZZFAKE',
      'dữ liệu giả có đánh dấu',
      'dọn sạch đếm về không trước khi triển khai thật',
      'Đây là portal đầu tiên',
      'nghiệm thu với nhân viên thật',
    ]) {
      expect(page, needle).toContain(needle);
    }
  });
});

describe('dot-3079 tài sản demo công khai còn nguyên', () => {
  it('icon/manifest/favicon tồn tại, tiếng Việt có dấu, đúng định dạng', () => {
    const icon = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { name: string; lang: string; icons: { src: string }[] };
    const favicon = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(icon).toContain('Biểu tượng Viet HIS — Base HOSP');
    expect(manifest.name).toContain('Quản trị bệnh viện');
    expect(manifest.lang).toBe('vi-VN');
    expect(manifest.icons[0].src).toBe('/icon.svg');
    // ICO magic: 00 00 01 00.
    expect([...favicon.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
    expect(favicon.length).toBeGreaterThan(0);
  });
});
