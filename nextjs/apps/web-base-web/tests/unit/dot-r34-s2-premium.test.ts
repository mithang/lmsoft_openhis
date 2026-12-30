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

describe('vòng 34 S2 giới thiệu nền tảng premium ocean', () => {
  it('eyebrow thành huy hiệu phạm vi 44px nền xanh biển đậm kèm điểm nhấn', () => {
    expect(about).toContain(
      'mb-3 inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-white/25 bg-[#073B5C]/60 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-wide text-[var(--his-ocean-accent-soft)]',
    );
    expect(about).toContain('h-1.5 w-1.5 shrink-0 rounded-full bg-[#7FC3E6]');
    expect(about).not.toContain('text-xs');
    expect(about).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
  });

  it('hero có huy chương nền tảng trang trí ẩn màn hình hẹp và vạch gradient đáy', () => {
    expect(about).toContain(
      'hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-[#DCEEF7] shadow-sm md:flex',
    );
    expect(about).toContain(
      'pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-[#073B5C] via-[#0A5C8C] to-[#1283C3]',
    );
    // Chuỗi khóa cũ vòng 13/dot-3367 giữ nguyên.
    expect(about).toContain('bg-[image:var(--his-gradient-sidebar)]');
    expect(about).toContain('shadow-[var(--his-shadow-md)]');
    expect(about).toContain(
      '<h1 className="mt-1 text-2xl font-bold text-white">Giới thiệu nền tảng Newtouch</h1>',
    );
    expect(about).toContain('aria-label="Điểm chính"');
  });

  it('ba chip điểm chính tối thiểu 44px chữ text-sm, chấm trạng thái giữ nguyên', () => {
    expect(
      about.match(
        /inline-flex min-h-\[44px\] items-center gap-2 rounded-full border border-white\/30 bg-white\/10 px-4 py-2 text-sm font-semibold text-white/g,
      ),
    ).toHaveLength(3);
    expect(about.match(/his-status-dot/g)).toHaveLength(3);
    expect(about).toContain('Mã nguồn mở');
    expect(about).toContain('Giấy phép Apache License 2.0');
    expect(about).toContain('Nhiều loại cơ sở dữ liệu');
  });

  it('thẻ nội dung: số thứ tự huy chương 44px, tiêu đề/nội dung phân cấp lớn hơn', () => {
    expect(about).toContain(
      'flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#073B5C] text-sm font-extrabold tabular-nums tracking-widest text-white shadow-sm',
    );
    expect(about).toContain("String(index + 1).padStart(2, '0')");
    expect(about).toContain('border-t-4 border-t-[var(--his-ocean-accent)]');
    expect(about).toContain('motion-safe:hover:-translate-y-0.5');
    expect(about).toContain('mt-4 text-lg font-bold leading-snug text-[var(--his-ocean-deep)]');
    expect(about).toContain('mt-2 text-[15px] leading-7 text-[var(--his-ocean-text)]');
    // Nhãn truy cập thẻ giữ nguyên (dot-3374).
    expect(about).toContain('aria-labelledby={`gioi-thieu-the-${index}`}');
    expect(about).toContain('<h2 id={`gioi-thieu-the-${index}`}');
  });

  it('ghi chú cuối trang có biểu tượng trong ô 44px, vạch trái và nền tint giữ nguyên', () => {
    expect(about).toContain(
      'mt-5 flex items-start gap-4 rounded-2xl border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] p-5 text-[15px] leading-7 text-[var(--his-ocean-text)] sm:p-6',
    );
    expect(about).toContain(
      'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#0A4D73] shadow-sm ring-1 ring-[var(--his-ocean-border)]',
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

  it('cặp chữ/nền ocean đạt AA ≥ 4.5:1', () => {
    // Eyebrow #7FC3E6 trên huy hiệu xanh biển đậm 60% phủ đầu sáng
    // gradient #0A4D73 (màu trộn #084265); chữ trắng chip trên trắng
    // 10% phủ #0A4D73 (màu trộn #225F81); giới thiệu #EDF5FA trên
    // gradient; số thứ tự trắng trên huy chương #0A4D73→#073B5C;
    // tiêu đề/nội dung thẻ trên trắng; ghi chú trên nền tint.
    expect(contrast('7FC3E6', '084265')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '225F81')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('EDF5FA', '0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('102A3C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('102A3C', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
  });
});
