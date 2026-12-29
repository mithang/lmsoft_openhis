import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3313 — PREMIUM dữ liệu cơ bản đợt 4 web-base-hosp, cơ sở
 * V2.2 d68696948. Nâng sâu sau dot-3309 (hero + thẻ tóm tắt):
 * icon SVG riêng theo nhóm + watermark + thẻ tóm tắt có icon,
 * toolbar lọc/tìm kiếm panel kính, bảng header đậm zebra/hover,
 * badge phân loại/đơn vị/dạng bào chế/cấp quyền, form/dialog/
 * detail premium, empty/error/loading có icon, pill đếm — cho đủ
 * 18 màn + 3 trang chi tiết + trang con khoa dược + 2 client
 * trong khu (BHYT thuốc, loại kháng sinh). Chỉ trình bày: giữ
 * chữ tiếng Việt có dấu, id/testid/aria/API/nghiệp vụ nguyên vẹn,
 * không bịa số, không nút giả, mobile không tràn, AA.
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

const PAGE_ICONS: Record<string, string> = {
  'cach-dung-thuoc': 'thuoc',
  'chan-doan': 'chan-doan',
  'chung-hau-dong-y': 'chan-doan',
  'cua-so-phat-thuoc': 'khoa-duoc',
  'dan-toc': 'quoc-te',
  'dang-bao-che': 'thuoc',
  'danh-muc-thu-phi': 'thu-phi',
  'danh-muc-thuoc': 'thuoc',
  'don-thuoc-dien-tu': 'bao-hiem',
  'don-vi-thuoc': 'vat-tu',
  'khoa-duoc': 'khoa-duoc',
  'loai-khang-sinh': 'khang-sinh',
  'nha-cung-cap-thuoc': 'to-chuc',
  'phan-loai-thuoc': 'danh-muc',
  'phuong-thuc-nhap-xuat': 'vat-tu',
  'quoc-tich': 'quoc-te',
  thuoc: 'thuoc',
  'vat-tu': 'vat-tu',
};
const pages = Object.fromEntries(
  Object.keys(PAGE_ICONS).map((name) => [
    name,
    read(`src/app/du-lieu-co-ban/${name}/page.tsx`),
  ]),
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

describe('dot-3313 khung premium sâu dữ liệu cơ bản', () => {
  it('hero icon SVG theo nhóm + watermark + đường nhịp + thẻ tóm tắt có icon', () => {
    for (const name of [
      'thuoc',
      'chan-doan',
      'vat-tu',
      'thu-phi',
      'danh-muc',
      'to-chuc',
      'quoc-te',
      'bao-hiem',
      'khoa-duoc',
      'khang-sinh',
    ]) {
      expect(premium).toContain(`'${name}'`);
    }
    expect(premium).toContain('export function DuLieuIcon');
    expect(premium).toContain('aria-hidden="true"');
    expect(premium).toContain('text-[#E3F0F7]/[0.13]');
    expect(premium).toContain('HIGHLIGHT_ICONS');
    expect(premium).toContain(
      'bg-gradient-to-r from-[#1283C3] via-[#5FA8CF] to-[#9CC6DE]',
    );
    expect(premium).toContain('motion-safe:hover:-translate-y-0.5');
    // Giữ nguyên khung dot-3309 đã khóa test.
    expect(premium).toContain(
      'his-hero relative mb-6 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#04263B] via-[#062F49] to-[#0A4D73]',
    );
    expect(premium).toContain(
      '<dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">',
    );
  });

  it('thẻ mục: pill eyebrow + chip icon + toolbar kính/bảng đậm/zebra/form/dialog/pill scoped', () => {
    expect(premium).toContain('rounded-full bg-[#F4F9FC] px-2.5 py-1');
    expect(premium).toContain('from-[#0A5C8C] to-[#0A4D73]');
    // Toolbar lọc/tìm kiếm panel kính.
    expect(premium).toContain('[&_.bh-toolbar]:backdrop-blur');
    expect(premium).toContain('[&_.bh-toolbar]:from-[#F4F9FC]/90');
    // Bảng header đậm chữ trắng bo góc + zebra/hover.
    expect(premium).toContain('[&_thead_th]:from-[#073B5C]');
    expect(premium).toContain('[&_thead_th]:to-[#062F49]');
    expect(premium).toContain('[&_thead_th]:text-[#F4F9FC]');
    expect(premium).toContain('[&_thead_th:first-child]:rounded-tl-2xl');
    expect(premium).toContain(
      '[&_tbody_tr:nth-child(even)]:bg-[#F4F9FC]/60',
    );
    expect(premium).toContain('[&_tbody_tr:hover]:bg-[#F4F9FC]/90');
    // Form focus ring, dialog, alert, pill đếm.
    expect(premium).toContain('[&_input:focus-visible]:ring-[#0A5C8C]');
    expect(premium).toContain("[&_[role='dialog']]:rounded-[24px]");
    expect(premium).toContain("[&_[role='alert']]:rounded-2xl");
    expect(premium).toContain('[&_.bh-count-pill]:bg-[#073B5C]');
    // Không tràn ngang mobile, không chữ Hán trong khung mới.
    expect(premium).not.toMatch(/(^|[^-])width:\s*(100vw|[5-9]\d\dpx|\d{4,}px)/m);
    expect(premium).not.toMatch(/[\u4e00-\u9fff]/);
  });

  it('tương phản AA ≥4.5: header bảng đậm, pill đếm, badge, eyebrow', () => {
    expect(contrast('#F4F9FC', '#062F49')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#F4F9FC', '#073B5C')).toBeGreaterThanOrEqual(4.5);
    // xanh biển 50 trên 800 (pill đếm), 900 trên 50 (badge) — dot-3340 ocean.
    expect(contrast('#F4F9FC', '#115e59')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#134e4a', '#F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#164e63', '#ecfeff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#78350f', '#fffbeb')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0A4D73', '#F4F9FC')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('dot-3313 áp dụng đủ 18 màn + chi tiết + trang con', () => {
  it('mỗi màn icon nhóm riêng ở hero và thẻ mục, giữ badge/tiêu đề cũ', () => {
    expect(Object.keys(pages)).toHaveLength(18);
    for (const [name, icon] of Object.entries(PAGE_ICONS)) {
      const src = pages[name];
      expect(src, name).toContain(`icon="${icon}"`);
      expect(src, name).toContain(`<DuLieuSection icon="${icon}" eyebrow=`);
      expect(src, name).toContain('badge="Dữ liệu cơ bản · ');
      expect(src, name).not.toContain('text-2xl font-bold text-slate-900');
    }
  });

  it('3 trang chi tiết + danh-sach-mo lên hero/thẻ, giữ chữ/mã/liên kết/component', () => {
    const med = read('src/app/du-lieu-co-ban/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(med).toContain("from '../../DuLieuPremium'");
    expect(med).toContain('title="Chi tiết thuốc"');
    expect(med).toContain('Thông tin thuốc theo mã {decodeURIComponent(ypCode)}');
    expect(med).toContain('<MedicineDetail ypCode={decodeURIComponent(ypCode)} />');
    expect(med).not.toContain('text-2xl font-bold text-slate-900');

    const fee = read('src/app/du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(fee).toContain('title="Chi tiết hạng mục thu phí"');
    expect(fee).toContain('<ChargeItemDetail sfxmCode={decodeURIComponent(sfxmCode)} />');
    expect(fee).not.toContain('text-2xl font-bold text-slate-900');

    const sup = read('src/app/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]/page.tsx');
    expect(sup).toContain('title="Chi tiết nhà cung cấp"');
    expect(sup).toContain('Dữ liệu thật từ API gốc 5333');
    expect(sup).toContain('<SupplierDetail gysCode={decodeURIComponent(gysCode)} />');
    expect(sup).not.toContain('text-2xl font-bold text-slate-900');

    const open = read('src/app/du-lieu-co-ban/khoa-duoc/danh-sach-mo/page.tsx');
    expect(open).toContain('title="Danh sách khoa dược mở"');
    expect(open).toContain('href="/du-lieu-co-ban/khoa-duoc"');
    expect(open).toContain(
      'inline-flex min-h-[44px] min-w-[44px] items-center text-[#0A4D73] underline',
    );
    expect(open).toContain('← Khoa dược');
    expect(open).toContain("listAction: 'PharmacyDepartment_GetOpenMedicineGridJson'");
    expect(open).not.toContain('text-2xl font-bold text-slate-900');
    // Thẻ tóm tắt chi tiết/trang con không bịa số.
    for (const src of [med, fee, sup, open]) {
      const block = src.slice(src.indexOf('highlights={['), src.indexOf(']}\n      >'));
      expect(block).not.toMatch(/\d/);
    }
  });
});

describe('dot-3313 client BHYT thuốc premium, giữ id/testid/aria', () => {
  it('panel/toolbar/bảng đậm zebra/badge dạng bào chế-đơn vị-loại/pill đếm/empty-error icon', () => {
    expect(bhyt).toContain('const panelCls =');
    expect(bhyt).toContain('const toolbarCls =');
    expect(bhyt).toContain('backdrop-blur');
    expect(bhyt).toContain('from-[#073B5C] to-[#062F49]');
    expect(bhyt).toContain('even:bg-[#F4F9FC]/60');
    expect(bhyt).toContain('hover:bg-[#F4F9FC]/90');
    expect(bhyt).toContain('function ValueBadge');
    expect(bhyt).toContain('<ValueBadge value={r.jxmc} />');
    expect(bhyt).toContain('<ValueBadge value={r.dosageForm} />');
    expect(bhyt).toContain('<ValueBadge value={r.dw} />');
    expect(bhyt).toContain('<ValueBadge value={r.lx} tone="accent" />');
    expect(bhyt).toContain('const countPillCls =');
    expect(bhyt).toContain('function NoteIcon');
    expect(bhyt).toContain('border-l-4 border-l-amber-500');
    expect(bhyt).toContain('border-l-4 border-l-red-500');
    expect(bhyt).not.toContain('rounded-md border border-slate-200 bg-white p-4');
    expect(bhyt).not.toContain('className="text-[#0A4D73] underline"');
  });

  it('giữ nguyên id/testid/aria/chữ nghiệp vụ BHYT', () => {
    for (const token of [
      'id="medicine-bhyt-yb-panel"',
      'id="medicine-bhyt-xnh-panel"',
      'id="medicine-bhyt-name-panel"',
      'id="medicine-bhyt-coef-panel"',
      'data-testid="medicine-bhyt-yb-count"',
      'data-testid="medicine-bhyt-xnh-count"',
      'data-testid="medicine-bhyt-name-count"',
      'aria-label="Từ khóa thuốc BHYT"',
      'aria-label="Bảng Thuốc BHYT (cuộn ngang)"',
      'Tra cứu danh mục BHYT',
      'Thuốc BHYT nông thôn mới',
      'Hệ số giá bán lẻ (TradePricePlus)',
      'Chưa cấu hình hệ số TradePricePlus trong từ điển hệ thống.',
    ]) {
      expect(bhyt).toContain(token);
    }
  });
});

describe('dot-3313 client loại kháng sinh premium, giữ id/testid/aria', () => {
  it('master-detail thẻ/bảng đậm zebra/badge cấp-cấp quyền/pill đếm/form/dialog/empty-error icon', () => {
    expect(antibiotic).toContain('function LevelBadge');
    expect(antibiotic).toContain('<LevelBadge level={row.typelevel} />');
    expect(antibiotic).toContain('from-[#073B5C] to-[#062F49]');
    expect(antibiotic).toContain('even:bg-[#F4F9FC]/60');
    expect(antibiotic).toContain('const countPillCls =');
    expect(antibiotic).toContain('function StateIcon');
    expect(antibiotic).toContain('rounded-[20px] border border-[#E3F0F7] bg-white');
    expect(antibiotic).toContain('border-l-4 border-l-red-500');
    expect(antibiotic).toContain('backdrop-blur');
    expect(antibiotic).not.toContain('className="rounded-md border border-slate-200"');
    expect(antibiotic).not.toContain('rounded-md border border-slate-300 px-3 py-2');
  });

  it('giữ nguyên id/testid/aria/chữ nghiệp vụ kháng sinh', () => {
    for (const token of [
      'id="antibiotic-panel"',
      'id="antibiotic-form-panel"',
      'id="antibiotic-delete-panel"',
      'id="antibiotic-group-panel"',
      'id="antibiotic-detail-panel"',
      'data-testid="antibiotic-group-count"',
      'data-testid="antibiotic-detail-count"',
      'aria-label="Nhóm lớn loại kháng sinh cấp 1"',
      'Nhập phân loại kháng sinh',
      'Chưa có phân loại cấp 1.',
      'Vui lòng chọn nhóm lớn trước để xem phân loại chi tiết.',
      'Sau khi xóa, thuốc kháng sinh đã đặt phân loại này cần đặt lại.',
      'Đang tải…',
    ]) {
      expect(antibiotic).toContain(token);
    }
  });
});
