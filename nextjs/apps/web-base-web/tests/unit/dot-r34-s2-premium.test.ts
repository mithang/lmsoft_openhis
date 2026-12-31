import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 34 slice S2 web-base-web — premium ocean họ trang giới
 * thiệu nền tảng (/gioi-thieu), họ còn phẳng nhất của cổng sau
 * các vòng 29–33. Quy trình: Planning → Review → Development →
 * Testing → Review → Publishing (chỉ commit branch
 * dot-r34-baseweb-s2-premium, không merge/push). Thiết kế senior
 * tự phê duyệt ghi ở docs/round34-s2-premium.md. Không đổi API,
 * nghiệp vụ, route, data-testid, nội dung hay nhãn truy cập;
 * trang tĩnh vẫn không tự gọi API/nút ghi.
 */
const about = readFileSync('src/app/gioi-thieu/page.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 34 S2 giới thiệu nền tảng mẫu 3 (cập nhật vòng 38 S4)', () => {
  it('eyebrow nhãn trắng 44px chữ xanh #003087 kèm chấm xanh', () => {
    expect(about).toContain(
      'mb-3 inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-sm border border-[#D0D7DE] bg-white px-3.5 py-1.5 text-sm font-semibold uppercase tracking-wide text-[#003087]',
    );
    expect(about).toContain('h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]');
    expect(about).not.toContain('gradient');
    expect(about).not.toContain('var(--his-ocean-');
    expect(about).not.toContain('#073B5C');
    expect(about).not.toContain('#0A4D73');
    expect(about).not.toContain('text-xs');
    expect(about).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
  });

  it('đầu trang trắng vạch trên #003087, ô biểu tượng trắng ẩn màn hình hẹp', () => {
    expect(about).toContain(
      'hidden h-16 w-16 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-[#003087] shadow-none md:flex',
    );
    expect(about).toContain(
      'mb-6 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-5 shadow-none sm:p-8',
    );
    expect(about).toContain('mt-3 block h-1 w-16 bg-[#003087]');
    expect(about).toContain(
      '<h1 className="mt-1 break-words text-2xl font-bold text-[#1F2A33] sm:text-3xl">Giới thiệu nền tảng Newtouch</h1>',
    );
    expect(about).toContain('aria-label="Điểm chính"');
  });

  it('ba mục điểm chính trắng tối thiểu 44px chữ text-sm, hết chấm trang trí (vòng 77 S2)', () => {
    expect(
      about.match(
        /flex min-h-\[44px\] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-\[#D0D7DE\] border-l-4 border-l-\[#003087\] bg-white px-4 py-2 text-left text-sm font-semibold text-\[#1F2A33\] shadow-none/g,
      ),
    ).toHaveLength(3);
    expect(about).not.toContain('h-1.5 w-1.5'); // vòng 77 S2: bỏ chấm trang trí trùng vạch trái
    expect(about).toContain('Mã nguồn mở');
    expect(about).toContain('Giấy phép Apache License 2.0');
    expect(about).toContain('Nhiều loại cơ sở dữ liệu');
  });

  it('thẻ nội dung trắng: ô số thứ tự 44px nền #003087, tiêu đề/nội dung phân cấp', () => {
    expect(about).toContain(
      'flex h-11 w-11 items-center justify-center rounded-sm bg-[#003087] text-sm font-extrabold tabular-nums tracking-widest text-white shadow-none',
    );
    expect(about).toContain("String(index + 1).padStart(2, '0')");
    expect(about).toContain('rounded-sm border border-[#D0D7DE] border-t-2 border-t-[#003087] bg-white p-6 shadow-none');
    expect(about).not.toContain('motion-safe:hover:-translate-y-0.5');
    expect(about).toContain('mt-4 text-lg font-bold leading-snug text-[#1F2A33]');
    expect(about).toContain('mt-2 text-[15px] leading-7 text-[#42525E]');
    // Nhãn truy cập thẻ giữ nguyên (dot-3374).
    expect(about).toContain('aria-labelledby={`gioi-thieu-the-${index}`}');
    expect(about).toContain('<h2 id={`gioi-thieu-the-${index}`}');
  });

  it('ghi chú cuối trang trắng có biểu tượng trong ô 44px, vạch trái #003087', () => {
    expect(about).toContain(
      'mt-5 flex w-full max-w-none items-start gap-4 rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white p-5 text-[15px] leading-7 text-[#42525E] shadow-none sm:p-6',
    );
    expect(about).toContain(
      'flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-[#003087] shadow-none',
    );
  });
});

describe('vòng 34 S2 không đổi nghiệp vụ và tương phản AA', () => {
  it('trang tĩnh giữ nguyên nội dung gốc, guard và không tự gọi API', () => {
    expect(about).toContain('requireOperator()');
    expect(about).toContain("export const dynamic = 'force-dynamic';");
    expect(about).toContain('Quyền giải thích cuối cùng về bản quyền thuộc về «Nhóm Newtouch».');
    expect(about).toContain('giấy phép Apache License 2.0');
    expect(about).toContain('SQL Server, MySQL, Oracle, SQLite, Access');
    expect(about).toContain(
      'Cổng Base Web này là lớp giao diện mới cho trang quản trị dữ liệu cơ sở — nghiệp vụ và dữ liệu vẫn chạy trên hệ thống gốc, không viết lại.',
    );
    expect(about).not.toContain('BaseCrudClient');
    expect(about).not.toContain('fetch(');
    expect(about).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
    expect(about).not.toMatch(/^(<{7}|={7}|>{7})/m);
  });

  it('cặp chữ/nền mẫu 3 đạt AA ≥ 4.5:1', () => {
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1F2A33', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('42525E', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});
