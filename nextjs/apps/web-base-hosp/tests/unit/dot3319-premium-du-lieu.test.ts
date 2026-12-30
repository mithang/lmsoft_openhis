import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3319 — PREMIUM dữ liệu cơ bản đợt 5 web-base-hosp, cơ sở
 * V2.2 aabf2a528. Nâng sâu sau dot-3313: hero vạch sáng + ô icon
 * kính lớn + thẻ KPI đánh số mờ, thẻ mục vạch gradient/icon vòng
 * nhẫn, scoped toolbar nhãn chữ hoa/ô kính, bảng header cao chữ
 * hoa/cột đầu đậm/hover vạch trái/link pill, badge phân loại +
 * chip mã đổ bóng, chi tiết his-detail-* thẻ lưới + chip mã thật
 * ở 3 trang chi tiết, trạng thái trống/lỗi/đang tải khung
 * gradient, phân trang pill, mobile toolbar xếp dọc. Chỉ trình
 * bày: giữ id/testid/aria/API/nghiệp vụ, tiếng Việt có dấu,
 * không bịa số, không sửa globals.css/nhóm khác.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const premium = read('src/app/du-lieu-co-ban/DuLieuPremium.tsx');
const bhyt = read('src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx');
const antibiotic = read(
  'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3319 hero/KPI/thẻ mục premium đợt 5', () => {
  it('hero vạch sáng, ô icon kính lớn, KPI đánh số mờ + icon gradient', () => {
    expect(premium).not.toContain('bg-gradient');
    expect(premium).toContain('flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#003087] text-white');
    expect(premium).toContain('HIGHLIGHT_ICONS[index % HIGHLIGHT_ICONS.length]');
    expect(premium).toContain('text-2xl font-extrabold leading-tight tracking-tight text-[#003087] sm:text-3xl');
    expect(premium).toContain(
      'his-hero relative mb-4 w-full rounded-lg border border-[#D7E6EF] border-l-4 border-l-[#003087] bg-white',
    );
  });

  it('thẻ mục vạch gradient, icon vòng nhẫn, tiêu đề đậm, ngăn cách', () => {
    expect(premium).toContain('absolute inset-x-0 top-0 h-1 bg-[#003087]');
    expect(premium).toContain('flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#003087] text-white');
    expect(premium).toContain('text-xl font-extrabold');
    expect(premium).toContain('border-b border-[#D7E6EF] pb-4');
  });
});

describe('dot-3319 scoped toolbar/bảng/badge/chi tiết/trạng thái/mobile', () => {
  it('toolbar kính nhãn chữ hoa, bảng đậm zebra hover vạch trái, link pill', () => {
    expect(premium).toContain('[&_.bh-toolbar]:bg-white');
    expect(premium).not.toContain('backdrop-blur');
    expect(premium).toContain('[&_.bh-toolbar_label]:uppercase');
    expect(premium).toContain('[&_.bh-toolbar_input]:min-h-[46px]');
    expect(premium).toContain('[&_thead_th]:bg-[#003087]');
    expect(premium).toContain('[&_thead_th]:uppercase');
    expect(premium).toContain('[&_tbody_tr:nth-child(even)]:bg-[#F4F9FC]/60');
    expect(premium).toContain('[&_tbody_tr:hover]:shadow-[inset_4px_0_0_#003087]');
    expect(premium).toContain('[&_tbody_td:first-child]:font-semibold');
    expect(premium).toContain('[&_tbody_a]:rounded-full');
    expect(premium).toContain('[&_caption]:font-bold');
  });

  it('badge phân loại, chip mã, chi tiết thẻ lưới, pill đếm gradient', () => {
    expect(premium).toContain('[&_.his-badge]:font-bold');
    expect(premium).toContain('[&_.his-code-chip]:bg-white');
    expect(premium).toContain('[&_.his-detail-card]:rounded-[20px]');
    expect(premium).toContain('[&_.his-detail-item]:rounded-2xl');
    expect(premium).toContain('[&_.his-detail-note]:border-l-[#003087]');
    expect(premium).toContain('[&_.his-back-link]:rounded-full');
    expect(premium).toContain('[&_.bh-count-pill]:bg-[#003087]');
    expect(premium).toContain('[&_.bh-pagination_button]:rounded-full');
  });

  it('trạng thái trống/lỗi/đang tải khung gradient + mobile xếp dọc', () => {
    expect(premium).toContain('[&_.his-state]:rounded-[24px]');
    expect(premium).toContain('[&_.his-state-empty]:border-dashed');
    expect(premium).toContain('[&_.his-state-error]:border-red-200');
    expect(premium).toContain('[&_.ds-empty-art]:drop-shadow-');
    expect(premium).toContain('[&_.his-skeleton]:rounded-xl');
    expect(premium).toContain('[&_.bh-toolbar]:max-sm:flex-col');
    expect(premium).toContain('[&_.bh-toolbar_button]:max-sm:w-full');
    expect(premium).toContain('[&_.bh-table-wrap]:overflow-x-auto');
    expect(premium).not.toMatch(/[一-鿿]/);
  });

  it('tương phản AA ≥4.5 cho chữ trên nền đậm/mới', () => {
    expect(contrast('#f0fdfa', '#08333a')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#f0fdfa', '#155e75')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#00215C', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#134e4a', '#f0fdfa')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('dot-3319 chi tiết chip mã thật + client trong khu', () => {
  it('3 trang chi tiết chip mã từ tham số thật, giữ component/chữ cũ', () => {
    const med = read('src/app/du-lieu-co-ban/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(med).toContain('Mã thuốc');
    expect(med).toContain('{decodeURIComponent(ypCode)}');
    expect(med).toContain('<MedicineDetail ypCode={decodeURIComponent(ypCode)} />');
    const fee = read('src/app/du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(fee).toContain('Mã hạng mục');
    expect(fee).toContain('<ChargeItemDetail sfxmCode={decodeURIComponent(sfxmCode)} />');
    const sup = read('src/app/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]/page.tsx');
    expect(sup).toContain('Mã nhà cung cấp');
    expect(sup).toContain('<SupplierDetail gysCode={decodeURIComponent(gysCode)} />');
    for (const src of [med, fee, sup]) {
      expect(src).not.toContain('backdrop-blur');
      const block = src.slice(src.indexOf('highlights={['), src.indexOf(']}\n      >'));
      expect(block).not.toMatch(/\d/);
    }
  });

  it('BHYT: panel vạch gradient, toolbar mobile dọc, badge chấm, icon trạng thái ô tròn', () => {
    expect(bhyt).toContain('before:bg-[#003087]');
    expect(bhyt).not.toContain('bg-gradient');
    expect(bhyt).toContain('max-sm:flex-col max-sm:items-stretch');
    expect(bhyt).toContain('first:font-semibold first:text-slate-900');
    expect(bhyt).toContain('bg-[#003087] hover:bg-[#00215C]');
    expect(bhyt).toContain('before:bg-[#9CC6DE]');
    expect(bhyt).toContain('id="medicine-bhyt-yb-panel"');
    expect(bhyt).toContain('data-testid="medicine-bhyt-yb-count"');
    expect(bhyt).toContain('aria-label="Bảng Thuốc BHYT (cuộn ngang)"');
  });

  it('kháng sinh: pill gradient chấm, badge cấp chấm, icon trạng thái ô tròn, giữ id', () => {
    expect(antibiotic).toContain('bg-[#003087] hover:bg-[#00215C]');
    expect(antibiotic).toContain('before:bg-[#9CC6DE]');
    expect(antibiotic).not.toContain('bg-gradient');
    expect(antibiotic).toContain('rounded-[20px] border border-[#E3F0F7] bg-white');
    expect(antibiotic).toContain('id="antibiotic-panel"');
    expect(antibiotic).toContain('data-testid="antibiotic-group-count"');
    expect(antibiotic).toContain('Đang tải…');
  });
});
