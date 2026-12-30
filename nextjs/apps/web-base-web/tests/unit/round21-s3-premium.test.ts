import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 21 slice S3 web-base-web — premium ocean cho họ màn tra cứu/
 * duyệt danh mục chỉ đọc: ChargeFeeBrowse (nhóm thu phí + hạng mục),
 * DiagnoseLookup (chẩn đoán), ServerPagedBrowse (thuốc/hạng mục thu
 * phí phân trang server). Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit branch,
 * không merge/push).
 *
 * Planning: rà mẫu HIS/EMR tra cứu đã senior duyệt trong repo
 * (vòng 20 S3 SystemAppsClient: thẻ trắng vạch gradient, chip mã,
 * huy hiệu trạng thái bằng chữ, đỏ chỉ cho lỗi). Họ tra cứu còn
 * phẳng: tiêu đề không vạch nhấn, ô tìm không biểu tượng, mã/phạm
 * vi là chữ thường, số đếm/phân trang chưa định dạng vi-VN, khung
 * hạng mục nhóm đã chọn không thành thẻ, liên kết Xem gạch chân mờ.
 * Review (senior tự phê duyệt): xanh nước biển #073B5C/#0A4D73/
 * #0A5C8C/#1283C3 + trắng sạch, nghiêm túc HIS; đầu mục/thẻ vạch
 * gradient, huy hiệu "Tra cứu chỉ đọc", chip mã, huy hiệu phạm vi,
 * số vi-VN, nút Xem viền ocean. Không đổi API, nghiệp vụ, dữ liệu
 * thật, route hay data-testid; đích chạm giữ tối thiểu 44px, focus
 * ring ocean giữ nguyên, tương phản AA.
 */
const fee = readFileSync('src/components/ChargeFeeBrowse.tsx', 'utf8');
const diag = readFileSync('src/components/DiagnoseLookup.tsx', 'utf8');
const browse = readFileSync('src/components/ServerPagedBrowse.tsx', 'utf8');
const all = [fee, diag, browse];

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 21 S3 thẻ tra cứu vạch gradient + chỉ đọc', () => {
  it('cả 3 component có vạch gradient ocean và câu tra cứu chỉ đọc có dấu', () => {
    for (const src of all) {
      expect(src).toContain('absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]');
      expect(src).toContain('Tra cứu chỉ đọc');
    }
    expect(fee).toContain('aria-label="Tìm kiếm nhóm thu phí"');
    expect(browse).toContain('kết quả phân trang phía máy chủ');
    expect(diag).toContain('theo mã chẩn đoán, mã ICD-10 hoặc một phần tên chẩn đoán');
  });

  it('ô tìm nhóm thu phí/chẩn đoán có biểu tượng kính lúp trang trí, đệm trái, 44px + focus ocean', () => {
    for (const src of [fee, diag]) {
      expect(src).toContain('pointer-events-none absolute inset-y-0 left-3 flex items-center');
      expect(src).toContain('aria-hidden="true" viewBox="0 0 24 24"');
      expect(src).toContain('min-h-[44px]');
      expect(src).toContain('pl-11');
      expect(src).toContain('focus:ring-[var(--his-ocean-accent)]');
      expect(src).toContain('focus-visible:outline-[var(--his-ocean-primary)]');
    }
    expect(fee).toContain('data-testid="charge-category-search"');
    expect(diag).toContain('data-testid="chan-doan-search-input"');
  });

  it('đầu mục nhóm thu phí có vạch nhấn + huy hiệu chỉ đọc đạt AA', () => {
    expect(fee).toContain('h-6 w-1.5 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]');
    expect(fee).toContain('bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold text-[var(--his-ocean-header)]');
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(7);
  });
});

describe('vòng 21 S3 hierarchy bảng: chip mã, huy hiệu phạm vi, tên đậm', () => {
  it('mã nhóm/mã phiên âm/mã chẩn đoán/mã ICD-10 là chip mono ocean, rỗng giữ dấu gạch', () => {
    const chip =
      'rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]';
    expect(fee.match(new RegExp(chip.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))?.length).toBeGreaterThanOrEqual(3);
    expect(diag.match(new RegExp(chip.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))?.length).toBeGreaterThanOrEqual(2);
    expect(fee).toContain("fmt(r.dlCode) === '—' ? '—'");
    expect(diag).toContain("cell(row.ZDDM_ICD10) === '—' ? '—'");
    expect(diag).toContain('data-testid="chan-doan-row"');
  });

  it('tên nhóm/tên chẩn đoán đậm xanh biển sâu, phạm vi ngoại/nội trú là huy hiệu chữ', () => {
    for (const src of [fee, diag]) {
      expect(src).toContain('font-semibold text-[var(--his-ocean-deep)] [overflow-wrap:anywhere]');
    }
    expect(fee).toContain(
      'rounded-full border border-[var(--his-ocean-border)] bg-white px-2.5 py-1 text-xs font-bold text-[var(--his-ocean-header)]',
    );
    expect(fee).toContain('mzzybzLabel(r.mzzybz)');
    expect(contrast('0A4D73', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('gợi ý vuốt ngang bảng trên điện thoại có ở cả 3 họ bảng', () => {
    for (const src of all) {
      expect(src).toContain('his-table-hint');
      expect(src).toContain('Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.');
    }
  });
});

describe('vòng 21 S3 đếm/phân trang vi-VN + khung nhóm đã chọn', () => {
  it('số đếm và phân trang định dạng vi-VN, huy hiệu vạch nhấn trái', () => {
    expect(fee).toContain("toLocaleString('vi-VN')} nhóm thu phí thật");
    expect(fee).toContain('data-testid="charge-category-count"');
    expect(diag).toContain("result.total.toLocaleString('vi-VN')");
    expect(diag).toContain('data-testid="chan-doan-total"');
    expect(browse).toContain('data-testid="server-paged-count"');
    for (const src of all) {
      expect(src).toContain('border-l-4 border-l-[var(--his-ocean-primary)]');
      expect(src).toContain('tabular-nums');
    }
    expect(contrast('073B5C', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('phân trang là huy hiệu viền ocean đủ 44px ở cả 3 component', () => {
    for (const src of all) {
      expect(src).toContain(
        'min-h-[44px] items-center rounded-[var(--his-radius-sm)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-2 text-sm font-semibold tabular-nums text-[var(--his-ocean-header)]',
      );
    }
    expect(diag).toContain('data-testid="chan-doan-pageinfo"');
    expect(fee).toContain('data-testid="charge-category-pagination"');
    expect(browse).toContain('data-testid="server-pagination"');
  });

  it('hạng mục nhóm đã chọn thành thẻ trắng vạch gradient, chưa chọn là khung đứt có hướng dẫn', () => {
    expect(fee).toContain('data-testid="charge-items"');
    expect(fee).toContain('rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]');
    expect(fee).toContain('border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)]');
    expect(fee).toContain('Chọn “Xem hạng mục” ở 1 nhóm để xem các hạng mục thu phí thuộc nhóm đó.');
    expect(contrast('0A4D73', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
  });

  it('liên kết Xem chi tiết là nút viền ocean 44px, giữ aria-label và href mã đã encode', () => {
    expect(browse).toContain('min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-primary)]');
    expect(browse).toContain('aria-label={`Xem chi tiết ${caption} ${code}`}');
    expect(browse).toContain('href={`${detailHrefPrefix}${encodeURIComponent(code)}`}');
    expect(contrast('0A5C8C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 21 S3 không đổi nghiệp vụ/API/route/testid + palette', () => {
  it('endpoint, logic tải/phân trang và testid gốc giữ nguyên, không POST mới', () => {
    expect(fee).toContain('/api/danh-muc/nhom-thu-phi-manage');
    expect(fee).toContain('apiPath="/api/danh-muc/hang-muc-thu-phi"');
    expect(fee).toContain('detailHrefPrefix="/danh-muc-thu-phi/"');
    expect(fee).toContain('data-testid="charge-fee-browse"');
    expect(diag).toContain('/api/danh-muc/chan-doan');
    expect(diag).toContain('data-testid="chan-doan-search-button"');
    expect(diag).toContain('data-testid="chan-doan-retry"');
    expect(browse).toContain('data-testid="server-paged-browse"');
    expect(browse).toContain('browsePageState(json.data, json.total)');
    for (const src of all) {
      expect(src).not.toContain("method: 'POST'");
      expect(src).not.toContain('method:"POST"');
    }
  });

  it('0 teal/amber/slate/emerald, 0 chữ Hán trong 3 component', () => {
    for (const src of all) {
      expect(src).not.toMatch(/\b(teal|cyan|emerald|amber|slate|indigo|violet)-[0-9]/);
      expect(src).not.toMatch(/[一-鿿]/);
    }
  });
});
