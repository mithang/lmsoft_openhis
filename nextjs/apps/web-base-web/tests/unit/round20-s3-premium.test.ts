import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 20 slice S3 web-base-web — premium ocean cho bảng tra cứu
 * ứng dụng hệ thống (SystemAppsClient, trang quản trị /ung-dung).
 * Quy trình: Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push).
 *
 * Planning: rà mẫu HIS/EMR quản trị đã senior duyệt trong repo
 * (docs/round13-s3-workflow.md: hero/thẻ trắng viền ocean, vạch
 * gradient, trạng thái đọc thành chữ, đỏ chỉ cho lỗi). Bảng ứng
 * dụng còn phẳng: tìm kiếm không biểu tượng, đếm dạng chữ mờ,
 * trạng thái/loại là chữ thường, nút Xem không phân biệt dòng đang
 * mở, chi tiết là danh sách phẳng trên nền nhạt.
 * Review (senior tự phê duyệt): xanh nước biển #073B5C/#0A4D73/
 * #0A5C8C/#1283C3 + trắng sạch, nghiêm túc HIS; bọc bảng trong thẻ
 * trắng vạch gradient, huy hiệu trạng thái/loại/mã, nút dòng đang
 * xem thành gradient “Đang xem”, chi tiết thành lưới thẻ nhỏ,
 * trạng thái tải/lỗi thành thẻ có vạch nhấn. Không đổi API,
 * nghiệp vụ, dữ liệu thật, route hay data-testid; vùng bấm giữ
 * tối thiểu 44px, focus ring ocean giữ nguyên.
 */
const src = readFileSync('src/components/SystemAppsClient.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 20 S3 tra cứu ứng dụng mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('bảng trắng viền xám full chiều rộng, không gradient/thẻ nhiều màu', () => {
    expect(src).toContain('aria-label="Danh sách ứng dụng hệ thống, cuộn ngang để xem thêm cột"');
    expect(src).toContain('his-crud-table his-crud-scroll min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d8dde0] bg-white text-left'); // vòng 69 S2: bỏ max-w-full, bo nhỏ, căn trái
    expect(src).not.toContain('gradient');
    expect(src).toContain('Đang hoạt động');
  });

  it('ô tìm kiếm 44px viền xám + focus #003087', () => {
    expect(src).toContain('his-input min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base');
    expect(src).toContain('focus:ring-2 focus:ring-[#003087] focus-visible:outline-2');
    expect(src).toContain('data-testid="apps-search"');
    expect(src).toContain('data-testid="apps-clear-search"');
  });

  it('đếm kết quả là chữ thường + câu aria-live đầy đủ dấu', () => {
    expect(src).toContain('data-testid="apps-count"');
    expect(src).toContain('aria-live="polite"');
    expect(src).toContain('className="mb-2 w-full min-w-0 max-w-none bg-white text-left text-sm font-medium text-[#4c6272]"'); // vòng 69 S2: dòng đếm hết ngang căn trái
    expect(src).toContain('Tổng số: {filtered.length} / {apps.length} ứng dụng');
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 20 S3 hierarchy bảng + trạng thái bằng chữ', () => {
  it('tên/mã/loại là chữ thường mẫu 3, mã mono', () => {
    expect(src).toContain('min-w-0 break-words [overflow-wrap:anywhere]');
    expect(src).toContain('break-all font-mono text-[13px]');
    expect(src).toContain('authTypeLabel(r.authType)');
    expect(contrast('212B32', 'FFFFFF')).toBeGreaterThanOrEqual(7);
  });

  it('trạng thái đọc thành chữ Đang hoạt động', () => {
    expect(src).toContain("render: () => 'Đang hoạt động'");
    expect(src.match(/Đang hoạt động/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('nút Xem trắng viền xám, aria-expanded/controls giữ nguyên, vùng bấm 44px', () => {
    expect(src).toContain('aria-label={`Xem chi tiết ứng dụng ${r.appName || r.appId}`}');
    expect(src).toContain('rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32]');
    expect(src).toContain('aria-expanded={selectedId === r.appId}');
    expect(src).toContain("aria-controls={selectedId === r.appId ? 'app-detail-panel' : undefined}"); // vòng 40 S4: chỉ khi panel mở
    const buttons = src.match(/<button[\s\S]*?className="[^"]*"/g) ?? [];
    expect(buttons.length).toBeGreaterThanOrEqual(4);
    for (const b of buttons) {
      expect(b).toContain('min-h-[44px]');
      expect(b).toContain('focus-visible:ring-[#003087]');
    }
  });
});

describe('vòng 20 S3 chi tiết + trạng thái tải/lỗi', () => {
  it('chi tiết là khung trắng mẫu 3 (vòng 65 S2 bỏ nền xám cũ), danh sách định nghĩa nhãn/giá trị', () => {
    expect(src).toContain('data-testid="app-detail"');
    expect(src).toContain('aria-labelledby="app-detail-title"');
    expect(src).toContain('mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white p-4 text-left shadow-none sm:p-5'); // vòng 69 S2: căn trái tường minh
    expect(src).toContain('font-semibold text-[#4c6272]');
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('đang tải/lỗi thành thẻ có vạch nhấn, câu tiếng Việt có dấu, nút thử lại giữ nguyên', () => {
    expect(src).toContain('data-testid="apps-loading" role="status"');
    expect(src).toContain('Đang tải dữ liệu…');
    // Vòng 52 S1: vòng 51 S3 chuyển role="alert" vào thẻ p câu
    // chữ lỗi, nút thử lại ngoài vùng live assertive.
    expect(src).toContain('data-testid="apps-error"');
    expect(src).toContain('<p role="alert">{error}</p>');
    expect(src).not.toContain('data-testid="apps-error" role="alert"');
    expect(src).toContain('data-testid="apps-retry"');
    expect(src).toContain('Thử tải lại danh sách');
  });
});

describe('vòng 20 S3 không đổi nghiệp vụ/API + palette', () => {
  it('logic tải/lọc/chi tiết giữ nguyên, không POST mới', () => {
    expect(src).toContain("fetch('/api/applications')");
    expect(src).toContain('regAppRowsState(json.data)');
    expect(src).toContain('filterRegApps(apps ?? [], query)');
    expect(src).toContain('authTypeLabel(r.authType)');
    expect(src).toContain('setSelectedId((prev) => (prev === r.appId ? null : r.appId))'); // Vòng 66 S3 a11y: disclosure đóng/mở hai chiều.
    expect(src).not.toContain("method: 'POST'");
    expect(src).not.toContain('method:"POST"');
  });

  it('0 teal/amber/slate/emerald, 0 chữ Hán trong component', () => {
    expect(src).not.toMatch(/\b(teal|cyan|emerald|amber|slate|indigo|violet)-[0-9]/);
    expect(src).not.toMatch(/[一-鿿]/);
  });
});
