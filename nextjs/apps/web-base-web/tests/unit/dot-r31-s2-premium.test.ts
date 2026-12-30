import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 31 slice S2 web-base-web — premium ocean họ đầu trang
 * quản lý từ điển (trang /tu-dien). Quy trình: Planning → Review
 * → Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push). Thiết kế senior tự duyệt ghi ở
 * docs/round31-s2-premium.md: họ này chưa có slice premium riêng
 * vòng 13–30 (vòng 26 S3 chỉ panel dữ liệu khởi tạo cuối trang),
 * tránh S1/S3 vòng 31, đổi mật khẩu/Shell/CSRF/catalog/session/
 * docs matrix. Không đổi API, nghiệp vụ, route, data-testid.
 */
const src = readFileSync('src/app/tu-dien/page.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 31 S2 đầu trang quản lý từ điển premium ocean', () => {
  it('hero có vạch gradient đáy, eyebrow text-sm và tiêu đề phân cấp', () => {
    expect(src).toContain('relative mb-6 overflow-hidden rounded-2xl');
    expect(src).not.toContain('rounded-full border border-white/15');
    expect(src).not.toContain('text-xs');
    expect(src).toContain(
      'aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-[image:var(--his-gradient-primary)]"',
    );
    expect(src).toContain('text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-sidebar-group)]');
    expect(src).toContain('Hệ thống thông tin bệnh viện — Base Web · Quản trị hệ thống');
    expect(src).toContain(
      '<h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Quản lý từ điển</h1>',
    );
    expect(src).not.toContain('#1283C3');
  });

  it('ba chip điểm chính 44px kèm điểm nhấn, giữ nguyên chữ và nhãn', () => {
    expect(src).toContain('aria-label="Điểm chính"');
    for (const chip of [
      'Loại từ điển dùng chung toàn hệ thống',
      'Mục con theo từng loại, đếm trực tiếp từ dữ liệu thật',
      'Dữ liệu thật, chỉ đọc ở phần xem',
    ]) {
      expect(src).toContain(chip);
    }
    expect(
      (src.match(/inline-flex min-h-\[44px\] items-center gap-2 rounded-full border border-white\/25 bg-white\/10 px-3\.5 py-1\.5/g) ?? [])
        .length,
    ).toBe(3);
  });

  it('thẻ xem từ điển dùng chung có vạch gradient đỉnh và huy hiệu phạm vi 44px', () => {
    expect(src).toContain(
      'aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]"',
    );
    expect(src).toContain('Dữ liệu dùng chung');
    expect(src).toContain('Dữ liệu thật · Chỉ đọc');
    expect(
      (src.match(/inline-flex min-h-\[44px\] items-center gap-2 rounded-full border border-\[var\(--his-ocean-border\)\] bg-\[var\(--his-ocean-tint\)\] px-3\.5 py-1\.5/g) ?? [])
        .length,
    ).toBe(2);
    expect(src).toContain('Xem từ điển dùng chung (dữ liệu thật, chỉ-đọc)');
  });

  it('liên kết mở từ điển giữ nguyên đích, nhãn mô tả và thêm mũi tên trang trí', () => {
    expect(src).toContain('href={SYS_ITEMS_HREF}');
    expect(src).toContain('aria-describedby="tu-dien-dung-chung-mo-ta"');
    expect(src).toContain('Mở từ điển dùng chung');
    expect(src).toContain('<span aria-hidden="true">→</span>');
  });
});

describe('vòng 31 S2 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên testid, mốc truy cập, cấu hình CRUD và panel phía dưới', () => {
    expect(src).toContain('data-testid="tu-dien-sys-items-link"');
    expect(src).toContain('aria-labelledby="tu-dien-dung-chung-tieu-de"');
    expect(src).toContain('id="tu-dien-dung-chung-tieu-de"');
    expect(src).toContain('id="tu-dien-dung-chung-mo-ta"');
    expect(src).toContain("listAction: 'ItemsData_GetGridJson'");
    expect(src).toContain("formAction: 'ItemsData_GetFormJson'");
    expect(src).toContain("submitAction: 'ItemsData_SubmitForm'");
    expect(src).toContain('<ClientsDataPanel />');
    expect(src).toContain('<PremiumGuideStrip');
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
  });

  it('chip, huy hiệu, liên kết tối thiểu 44px, không còn 32px', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(6);
    expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
    expect(src).toContain('focus-visible:ring-[var(--his-ocean-accent)]');
  });

  it('cặp chữ/nền ocean dùng ở đầu trang đạt AA ≥ 4.5:1', () => {
    // Eyebrow/chữ phụ trên xanh biển sâu, tiêu đề trắng, huy hiệu trên tint, chữ phụ trên trắng.
    expect(contrast('9CCFE8', '073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('EAF4FA', '073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});
