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

describe('vòng 21 S3 tra cứu mẫu 3 + chỉ đọc (cập nhật vòng 36 S1)', () => {
  it('cả 3 component trắng/xám một xanh, câu tra cứu chỉ đọc có dấu', () => {
    for (const src of all) {
      expect(src).not.toContain('gradient');
      expect(src).toContain('#003087');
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
      expect(src).toContain('focus:ring-2 focus:ring-[#003087]');
      expect(src).toContain('focus-visible:outline-[#003087]');
    }
    expect(fee).toContain('data-testid="charge-category-search"');
    expect(diag).toContain('data-testid="chan-doan-search-input"');
  });

  it('đầu mục nhóm thu phí tiêu đề + chữ chỉ đọc đạt AA', () => {
    // Vòng 70 S2: tiêu đề trắng căn trái tường minh mẫu 3.
    expect(fee).toContain('<h2 className="min-w-0 bg-white text-left text-lg font-bold text-[#1f2a33]">Nhóm thu phí</h2>');
    expect(fee).toContain('<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center text-left text-sm font-medium text-[#425466]">Tra cứu chỉ đọc</span>');
    expect(contrast('425466', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1F2A33', 'FFFFFF')).toBeGreaterThanOrEqual(7);
  });
});

describe('vòng 21 S3 hierarchy bảng: chip mã, huy hiệu phạm vi, tên đậm', () => {
  it('mã nhóm/mã phiên âm/mã chẩn đoán/mã ICD-10 là mono chữ thường, rỗng giữ dấu gạch', () => {
    expect(fee.match(/font-mono text-\[13px\] font-semibold text-\[#1f2a33\]/g)?.length).toBeGreaterThanOrEqual(3);
    expect(diag.match(/font-mono text-\[13px\] font-bold text-\[#003087\]/g)?.length).toBeGreaterThanOrEqual(2);
    // Vòng 85 S3: ô trống dấu gạch kèm sr-only "Chưa có…" thay dấu gạch trần.
    expect(fee).toContain("fmt(r.dlCode) === '—' ? <><span aria-hidden=\"true\">—</span><span className=\"sr-only\">Chưa có mã nhóm</span></>");
    expect(diag).toContain("cell(row.ZDDM_ICD10) === '—' ? <><span aria-hidden=\"true\">—</span><span className=\"sr-only\">Chưa có mã ICD-10 gốc</span></>");
    expect(diag).toContain('data-testid="chan-doan-row"');
  });

  it('tên nhóm/tên chẩn đoán chữ thường, phạm vi ngoại/nội trú là chữ', () => {
    expect(fee).toContain('mzzybzLabel(r.mzzybz)');
    expect(fee).toContain('<span className="text-sm text-[#1f2a33]">{mzzybzLabel(r.mzzybz)}</span>');
    expect(contrast('1F2A33', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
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
      expect(src).toContain('tabular-nums');
    }
    expect(diag).toContain('border-l-4 border-l-[#003087]');
    expect(contrast('212B32', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('thông tin trang là chữ thường đủ 44px ở cả 3 component', () => {
    for (const src of all) {
      expect(src).toContain('inline-flex min-h-[44px] items-center');
      expect(src).toContain('tabular-nums');
    }
    expect(diag).toContain('data-testid="chan-doan-pageinfo"');
    expect(fee).toContain('data-testid="charge-category-pagination"');
    expect(browse).toContain('data-testid="server-pagination"');
  });

  it('hạng mục nhóm đã chọn khung trắng full chiều rộng, chưa chọn là hộp vạch trái có hướng dẫn', () => {
    expect(fee).toContain('data-testid="charge-items"');
    // Vòng 70 S2: panel/hộp gợi ý vạch trái một xanh, bo
    // nhỏ, trắng hết ngang căn trái, hết viền đứt mẫu cũ.
    expect(fee).toContain('mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white p-4 text-left shadow-none sm:p-5');
    expect(fee).toContain('rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium text-[#003087] shadow-none');
    expect(fee).not.toContain('border-dashed');
    expect(fee).toContain('Chọn “Xem hạng mục” ở 1 nhóm để xem các hạng mục thu phí thuộc nhóm đó.');
    expect(contrast('425466', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('liên kết Xem chi tiết là nút trắng viền xám 44px, giữ aria-label và href mã đã encode', () => {
    expect(browse).toContain('min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-medium text-[#003087]');
    expect(browse).toContain('aria-label={`Xem chi tiết ${caption} ${code}`}');
    expect(browse).toContain('href={`${detailHrefPrefix}${encodeURIComponent(code)}`}');
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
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
