import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { statusBadgeTone } from '../../src/components/PremiumDataTable';

/**
 * dot-3300 — premium bảng dữ liệu/list dùng chung, cơ sở V2.2
 * 3f6d25f24. Người dùng chê giao diện còn đơn giản: nâng header
 * bảng, zebra/hover, badge trạng thái, toolbar tìm kiếm/lọc,
 * pagination, empty/loading cho list pages dùng chung (thuốc,
 * hạng mục thu phí, vật tư, nhà cung cấp, từ điển) + lớp CSS bảng
 * toàn portal. Chỉ trình bày: không đổi nghiệp vụ/API/handler,
 * giữ testid/aria-label/chữ trạng thái cũ, tiếng Việt có dấu.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const css = read('src/app/globals.css');
const marker = 'dot-3300 (PREMIUM bảng dữ liệu/list dùng chung';
const layer = css.slice(css.indexOf(marker));
const premium = read('src/components/PremiumDataTable.tsx');
const lists = {
  medicine: read('src/components/MedicineSearch.tsx'),
  charge: read('src/components/ChargeItemSearch.tsx'),
  material: read('src/components/MaterialSearch.tsx'),
  supplier: read('src/components/SupplierSearch.tsx'),
  dictionary: read('src/components/SysDictionary.tsx'),
};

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

describe('dot-3300 PremiumDataTable primitive', () => {
  it('statusBadgeTone suy tông từ nguyên văn trạng thái, giá trị lạ trung tính', () => {
    expect(statusBadgeTone('Đang dùng (1)')).toBe('success');
    expect(statusBadgeTone('Đang hoạt động')).toBe('success');
    expect(statusBadgeTone('Có')).toBe('success');
    expect(statusBadgeTone('Ngừng dùng (0)')).toBe('warning');
    expect(statusBadgeTone('Không')).toBe('warning');
    expect(statusBadgeTone('Đã khóa')).toBe('danger');
    expect(statusBadgeTone('Ngoại trú')).toBe('info');
    expect(statusBadgeTone('Nội trú')).toBe('info');
    expect(statusBadgeTone('Chung')).toBe('info');
    expect(statusBadgeTone('—')).toBe('neutral');
    expect(statusBadgeTone('')).toBe('neutral');
    expect(statusBadgeTone('Giá trị gốc chưa rõ')).toBe('neutral');
  });

  it('badge có chấm + chữ, chip mã, chỉ báo trang ẩn khỏi cây trợ năng', () => {
    expect(premium).toContain('his-badge his-badge-${resolved}');
    expect(premium).toContain('className="his-badge-dot"');
    expect(premium).toContain('className="his-code-chip"');
    expect(premium).toContain('aria-hidden="true" className="his-pagination-summary"');
    expect(premium).toContain('Trang {page} / {totalPages}');
    // Empty/loading tái dùng DataStates premium, giữ testid nơi gọi.
    expect(premium).toContain("from './DataStates'");
    expect(premium).toContain('<GridLoadingState label={label} />');
    expect(premium).toContain('<GridEmptyState title={title} description={description} />');
    expect(premium).toContain('Thử xóa từ khóa hoặc đổi điều kiện lọc rồi tìm lại.');
  });
});

describe('dot-3300 lớp CSS bảng toàn portal', () => {
  it('khung bảng thẻ, đầu bảng chữ hoa dính, zebra/hover/focus/đã chọn', () => {
    expect(layer).toContain("main .overflow-x-auto:has(> table)");
    expect(layer).toContain('border-radius: var(--his-radius-lg)');
    expect(layer).toContain('box-shadow: var(--his-shadow-md)');
    expect(layer).toContain('main thead th[class]');
    expect(layer).toContain('text-transform: uppercase');
    expect(layer).toContain('letter-spacing: 0.04em');
    expect(layer).toContain('main tbody tr:nth-child(even)');
    expect(layer).toContain('main tbody tr:hover');
    expect(layer).toContain('main tbody tr:focus-within');
    expect(layer).toContain("input[type='checkbox']:checked");
    expect(layer).toContain('font-variant-numeric: tabular-nums');
  });

  it('toolbar tìm kiếm/lọc thẻ + nhãn chữ hoa + focus ring, nhãn đếm pill', () => {
    expect(layer).toContain("main form[role='search']");
    expect(layer).toContain('border-top: 3px solid var(--his-teal-700)');
    expect(layer).toContain("main form[role='search'] label > span");
    expect(layer).toContain('box-shadow: var(--his-focus-ring)');
    expect(layer).toContain('.his-table-count');
    expect(layer).toContain("[data-testid='tu-dien-total']");
    expect(layer).toContain('border-radius: var(--his-radius-pill)');
  });

  it('badge 5 tông + chip mã + pagination thẻ/nút pill/trang hiện tại', () => {
    for (const tone of ['success', 'warning', 'danger', 'info', 'neutral']) {
      expect(layer, tone).toContain(`.his-badge-${tone}`);
    }
    expect(layer).toContain('.his-badge-dot');
    expect(layer).toContain('.his-code-chip');
    expect(layer).toContain("main nav[aria-label^='Phân trang']:not(.bh-pagination)");
    expect(layer).toContain('min-height: 44px');
    expect(layer).toContain("[aria-current='page']");
    expect(layer).toContain('background: var(--his-gradient-primary)');
    expect(layer).toContain('.his-pagination-summary');
  });

  it('mobile/forced-colors/reduced-motion/print giữ guard, không tràn ngang', () => {
    expect(layer).toContain('@media (max-width: 639px)');
    expect(layer).toContain('@media (forced-colors: active)');
    expect(layer).toContain('background: Canvas');
    expect(layer).toContain('@media (prefers-reduced-motion: reduce)');
    const print = layer.slice(layer.lastIndexOf('@media print'));
    expect(print).toContain('background: #ffffff !important');
    expect(print).toContain('color: #000000 !important');
    expect(print).toContain('box-shadow: none !important');
    expect(layer.replaceAll('@media (min-width:', '@media (')).not.toContain('min-width:'); // media query hợp lệ, cấm thuộc tính gây tràn
    expect(layer).not.toMatch(/(^|[^-])width:\s*(100vw|[5-9]\d\dpx|\d{4,}px)/m);
  });

  it('tương phản AA ≥4.5 cho badge/count/chỉ báo trang (tính từ hex)', () => {
    // Mẫu 3: badge thành công/cảnh báo trắng chữ xanh biển đậm/
    // slate (không emerald/amber), nguy hiểm giữ đỏ.
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0f172a', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#003087', '#f4f9fc')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#334155', '#f1f5f9')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#0d2f45')).toBeGreaterThanOrEqual(4.5);
    expect(layer.toLowerCase()).not.toMatch(
      /#(?:fffbeb|fef3c7|fde68a|92400e|78350f|f59e0b|b45309|ecfdf5|a7f3d0|065f46|047857|059669)\b/,
    );
    expect(layer).toContain('background: var(--his-navy-800)');
  });
});

describe('dot-3300 áp dụng vào 5 list dùng chung', () => {
  it('mọi list dùng primitive, nhãn đếm pill, chỉ báo trang trong nav phân trang', () => {
    for (const [name, src] of Object.entries(lists)) {
      expect(src, name).toContain("from './PremiumDataTable'");
      if (name === 'charge') {
        // Mẫu 3 S5: nhãn đếm chữ đậm + aria-live thay pill.
        expect(src, name).toContain('data-testid="charge-item-search-count"');
      } else if (name !== 'dictionary') {
        expect(src, name).toContain('his-table-count');
      }
      expect(src, name).toContain('<PaginationSummary page={page} totalPages={totalPages} />');
      expect(src, name).toContain('<TableLoadingState');
      expect(src, name).toContain('<TableEmptyState');
      expect(src, name).toContain('<CodeChip');
    }
    // Badge trạng thái ở nơi có cột trạng thái/phạm vi thật.
    expect(lists.supplier).toContain('<StatusBadge label="Đang hoạt động" />');
    expect(lists.charge).toContain('<StatusBadge label={mzzybzLabelClient(row.mzzybz)} />');
    expect(lists.material).toContain('<StatusBadge label={mzzybzLabelClient(row.mzzybz)} />');
    expect(lists.dictionary).toContain("<StatusBadge label={cellText(row.zt, 'zt')} />");
    for (const src of [lists.medicine, lists.material, lists.supplier]) {
      expect(src).toContain('his-table-card rounded-2xl');
    }
    // Mẫu 3 S5: thẻ bảng hạng mục thu phí trắng full ngang.
    expect(lists.charge).toContain('w-full');
    expect(lists.charge).toContain('bg-white');
  });

  it('giữ nguyên testid/aria-label/chữ empty-loading cũ', () => {
    expect(lists.medicine).toContain('data-testid="medicine-search-loading" label="Đang tải dữ liệu…"');
    expect(lists.medicine).toContain('data-testid="medicine-search-empty"');
    expect(lists.medicine).toContain('Không tìm thấy thuốc nào với từ khóa đã nhập.');
    expect(lists.charge).toContain('data-testid="charge-item-search-empty"');
    expect(lists.charge).toContain('Không tìm thấy hạng mục thu phí nào với điều kiện đã nhập.');
    expect(lists.material).toContain('data-testid="material-search-empty"');
    expect(lists.material).toContain('Không tìm thấy vật tư nào khớp điều kiện lọc hiện tại.');
    expect(lists.supplier).toContain('data-testid="supplier-search-empty"');
    expect(lists.supplier).toContain('Không tìm thấy nhà cung cấp nào với từ khóa đã nhập.');
    expect(lists.dictionary).toContain('data-testid="tu-dien-loading" label="Đang tải từ điển…"');
    expect(lists.dictionary).toContain('Không có loại nào khớp.');
    for (const label of [
      'aria-label="Phân trang thuốc"',
      'aria-label="Phân trang hạng mục thu phí"',
      'aria-label="Phân trang vật tư"',
      'aria-label="Phân trang nhà cung cấp thuốc"',
      'aria-label="Phân trang từ điển"',
    ]) {
      expect(Object.values(lists).join('\n'), label).toContain(label);
    }
  });

  it('không đổi handler/API: tìm kiếm, chuyển trang, chi tiết giữ nguyên', () => {
    expect(lists.medicine).toContain('onClick={() => gotoPage(page - 1)}');
    expect(lists.medicine).toContain('onClick={() => gotoPage(page + 1)}');
    expect(lists.charge).toContain('onClick={() => gotoPage(page + 1)}');
    expect(lists.material).toContain('onClick={() => gotoPage(page - 1)}');
    expect(lists.supplier).toContain('onClick={() => gotoPage(page + 1)}');
    expect(lists.dictionary).toContain('setPage((p) => Math.max(1, p - 1))');
    expect(lists.dictionary).toContain('setPage((p) => Math.min(totalPages, p + 1))');
    for (const src of Object.values(lists)) {
      expect(src).toContain('Trang trước');
      expect(src).toContain('Trang sau');
    }
  });
});
