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

describe('vòng 33 S1 đầu trang danh mục mẫu 3 (cập nhật vòng 38 S4)', () => {
  it('eyebrow chữ xanh #003087 trên trắng, đầu trang vạch trên phẳng full màn hình', () => {
    expect(hero).toContain(
      'mb-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none sm:p-6',
    );
    expect(hero).toContain('text-xs font-bold uppercase tracking-[0.14em] text-[#003087]');
    expect(hero).toContain('mt-3 block h-1 w-16 bg-[#003087]');
    expect(hero).not.toContain('gradient');
    expect(hero).not.toContain('var(--his-ocean-');
    expect(hero).not.toContain('#073B5C');
    expect(hero).not.toContain('#0A4D73');
    expect(hero).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
  });

  it('tiêu đề tối phân cấp, bỏ ô biểu tượng trang trí mép phải (vòng 80 S2)', () => {
    expect(hero).toContain(
      'mt-3 break-words text-2xl font-bold leading-tight tracking-tight text-[#212b32] sm:text-3xl',
    );
    // Vòng 80 S2: huy hiệu h-16 nép mép phải bỏ hẳn, nội dung hết ngang căn trái.
    expect(hero).not.toContain('h-16 w-16');
    expect(hero).toContain(
      '<div className="w-full min-w-0 max-w-none text-left">',
    );
  });

  it('ghi chú phạm vi trắng vạch trái #003087, nút quay lại trắng viền xám', () => {
    expect(hero).toContain(
      'mt-5 flex w-full items-start gap-3 rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3',
    );
    expect(hero).toContain('flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-[#003087]');
    expect(hero).toContain('data-testid={noteTestId}');
    expect(hero).toContain('data-testid={titleTestId}');
    expect(hero).toContain(
      'mb-4 inline-flex min-h-[44px] items-center gap-2.5 rounded-sm border border-[#768692] bg-white px-3.5 text-sm font-semibold text-[#003087]',
    );
    expect(hero).toContain('flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white');
  });

  it('thẻ nội dung trắng phẳng full màn hình, không cắt nội dung tràn', () => {
    expect(hero).toContain(
      'mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5',
    );
    // Không overflow-hidden ở thẻ: hộp chọn/hộp thoại CRUD bên trong
    // không bị cắt.
    expect(hero).not.toContain('overflow-hidden');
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

  it('cặp chữ/nền mẫu 3 ở đầu trang đạt AA ≥ 4.5:1', () => {
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212B32', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});
