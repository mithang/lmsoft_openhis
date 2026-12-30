import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 33 slice S1 web-base-web — premium ocean họ đầu trang danh
 * mục dùng chung (PremiumCatalogHero/Card: dữ liệu cơ bản, danh mục
 * thuốc/thu phí và chi tiết, phục hồi, cấu hình toàn cục). Quy
 * trình: Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push). Thiết kế senior
 * tự duyệt ghi ở docs/round33-s1-premium.md. Không đổi API, nghiệp
 * vụ, route, data-testid, payload; không chạm họ tổ chức, từ điển,
 * người dùng.
 */
const hero = readFileSync('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx', 'utf8');
const shell = readFileSync('src/app/du-lieu-co-ban/CatalogPageShell.tsx', 'utf8');
const globalConfig = readFileSync('src/app/cau-hinh-toan-cuc/page.tsx', 'utf8');
const rehabItem = readFileSync('src/app/phuc-hoi/khoan-thu/page.tsx', 'utf8');
const drugDetail = readFileSync('src/app/danh-muc-thuoc/[ypCode]/page.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 33 S1 đầu trang danh mục premium ocean', () => {
  it('eyebrow thành huy hiệu phạm vi 44px nền xanh biển đậm kèm điểm nhấn', () => {
    expect(hero).toContain(
      'inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-white/25 bg-[#073B5C]/60 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-wide text-[#9CCFE8]',
    );
    expect(hero).toContain('h-1.5 w-1.5 shrink-0 rounded-full bg-[#7FC3E6]');
    expect(hero).not.toContain('text-xs');
    expect(hero).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
  });

  it('tiêu đề phân cấp lớn hơn, huy chương danh mục trang trí ẩn màn hình hẹp', () => {
    expect(hero).toContain('mt-3 break-words text-2xl font-bold');
    expect(hero).toContain('leading-tight tracking-tight text-white sm:text-4xl');
    expect(hero).toContain(
      'hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-[#DCEEF7] shadow-sm md:flex',
    );
    expect(hero).toContain('via-[#0A5C8C]');
    expect(hero).toContain('bg-[image:var(--his-gradient-primary)] opacity-70');
  });

  it('ghi chú phạm vi có biểu tượng khiên, nút quay lại có vòng mũi tên', () => {
    expect(hero).toContain(
      'mt-5 flex max-w-3xl items-start gap-3 rounded-2xl border border-white/30 border-l-4 border-l-[#1283C3] bg-white/10 px-4 py-3',
    );
    expect(hero).toContain('h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15');
    expect(hero).toContain('data-testid={noteTestId}');
    expect(hero).toContain('data-testid={titleTestId}');
    expect(hero).toContain(
      'inline-flex gap-2.5 min-h-[44px] items-center rounded-lg border border-white/40',
    );
    expect(hero).toContain('h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15');
  });

  it('thẻ nội dung trắng có vạch gradient đỉnh, không cắt nội dung tràn', () => {
    expect(hero).toContain(
      'relative mt-6 min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-sm sm:p-5 border-t-4 border-t-[#1283C3]',
    );
    expect(hero).toContain(
      'pointer-events-none absolute inset-x-0 -top-1 h-1 rounded-t-2xl bg-[image:var(--his-gradient-primary)]',
    );
    // Không overflow-hidden ở thẻ: hộp chọn/hộp thoại CRUD bên trong
    // không bị cắt; hero giữ overflow-hidden như trước.
    expect(hero.match(/overflow-hidden/g)).toHaveLength(1);
  });
});

describe('vòng 33 S1 không đổi nghiệp vụ và tương phản AA', () => {
  it('trang gọi giữ nguyên action gốc, ghi chú và data-testid', () => {
    expect(shell).toContain('note="Phần ghi ở mục quản trị bên dưới."');
    expect(shell).toContain('noteTestId="readonly-note"');
    expect(globalConfig).toContain("listAction: 'SysGlobalConfig_GetGridJson'");
    expect(globalConfig).toContain("submitAction: 'SysGlobalConfig_SubmitForm'");
    expect(rehabItem).toContain("listAction: 'RehabChargeItem_GetRehabChargeItemList'");
    expect(drugDetail).toContain('titleTestId="medicine-detail-title"');
    expect(drugDetail).toContain('backLabel="Về danh mục thuốc"');
    expect(hero).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
  });

  it('cặp chữ/nền ocean ở đầu trang đạt AA ≥ 4.5:1', () => {
    // Eyebrow #9CCFE8 trên huy hiệu xanh biển đậm 60% phủ điểm giữa
    // gradient #0A5C8C (màu trộn #08486F); chữ trắng ghi chú/nút
    // quay lại trên trắng 10% phủ #0A5C8C (màu trộn #226C98);
    // giới thiệu #EAF4FA và tiêu đề trắng trên gradient.
    expect(contrast('9CCFE8', '08486F')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '226C98')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('EAF4FA', '0A5C8C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A4D73')).toBeGreaterThanOrEqual(4.5);
  });
});
