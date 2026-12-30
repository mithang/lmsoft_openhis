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

describe('vòng 20 S3 thẻ tra cứu premium ocean', () => {
  it('bảng nằm trong thẻ trắng vạch gradient, có nhãn phạm vi chỉ đọc', () => {
    expect(src).toContain('aria-label="Tra cứu ứng dụng hệ thống"');
    expect(src).toContain('rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]');
    expect(src).toContain('absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]');
    expect(src).toContain('Tra cứu chỉ đọc');
    expect(src).toContain('Ứng dụng đang hoạt động');
    expect(src).toContain('Kiểm tra mã, loại cấp quyền và tên miền trước khi quản trị ở mục bên dưới.');
  });

  it('ô tìm kiếm có biểu tượng nét trang trí, đệm trái tránh đè chữ, giữ 44px + focus ocean', () => {
    expect(src).toContain('pointer-events-none absolute left-3 top-1/2');
    expect(src).toContain('his-input min-h-[44px]');
    expect(src).toContain('pl-11 pr-3 text-base');
    expect(src).toContain('focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2');
    expect(src).toContain('data-testid="apps-search"');
    expect(src).toContain('data-testid="apps-clear-search"');
  });

  it('đếm kết quả là huy hiệu gradient chữ trắng + câu aria-live đầy đủ dấu', () => {
    expect(src).toContain('data-testid="apps-count"');
    expect(src).toContain('aria-live="polite"');
    expect(src).toContain('bg-[image:var(--his-gradient-primary)] px-3 py-1 text-xs font-extrabold text-white');
    expect(src).toContain('Tổng số: {filtered.length} / {apps.length} ứng dụng');
    expect(contrast('FFFFFF', '0A5C8C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A4D73')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 20 S3 hierarchy bảng + trạng thái bằng chữ', () => {
  it('tên ứng dụng đậm ocean sâu, mã là chip, loại là huy hiệu viền ocean', () => {
    expect(src).toContain('font-semibold text-[var(--his-ocean-deep)] [overflow-wrap:anywhere]');
    expect(src).toContain('rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 font-mono');
    expect(src).toContain('rounded-full border border-[var(--his-ocean-border)] bg-white px-2.5 py-1 text-xs font-bold text-[var(--his-ocean-header)]');
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(7);
  });

  it('trạng thái là huy hiệu chấm + chữ Đang hoạt động đạt AA', () => {
    expect(src).toContain('bg-[var(--his-success-bg)] px-2.5 py-1 text-xs font-bold text-[var(--his-success)]');
    expect(src.match(/Đang hoạt động/g)?.length).toBeGreaterThanOrEqual(3);
    expect(contrast('047857', 'ECFDF5')).toBeGreaterThanOrEqual(4.5);
  });

  it('dòng đang mở: nút gradient chữ Đang xem, aria-expanded/controls giữ nguyên, vùng bấm 44px', () => {
    expect(src).toContain("selectedId === r.appId ? 'Đang xem' : 'Xem'");
    expect(src).toContain('aria-expanded:border-transparent aria-expanded:bg-[image:var(--his-gradient-primary)] aria-expanded:text-white');
    expect(src).toContain('aria-expanded={selectedId === r.appId}');
    expect(src).toContain('aria-controls="app-detail-panel"');
    const buttons = src.match(/<button[\s\S]*?className="[^"]*"/g) ?? [];
    expect(buttons.length).toBeGreaterThanOrEqual(4);
    for (const b of buttons) {
      expect(b).toContain('min-h-[44px]');
      expect(b).toContain('focus-visible:ring-[var(--his-ocean-primary)]');
    }
  });
});

describe('vòng 20 S3 chi tiết + trạng thái tải/lỗi', () => {
  it('chi tiết là thẻ trắng vạch gradient, lưới thẻ trường nhãn chữ hoa nhỏ', () => {
    expect(src).toContain('data-testid="app-detail"');
    expect(src).toContain('Chi tiết ứng dụng');
    expect(src).toContain('rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3');
    expect(src.match(/rounded-xl border border-\[var\(--his-ocean-border\)\] bg-\[var\(--his-ocean-bg\)\] p-3/g)).toHaveLength(6);
    expect(src).toContain('text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--his-ocean-header)]');
    expect(contrast('0A4D73', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
  });

  it('đang tải/lỗi thành thẻ có vạch nhấn, câu tiếng Việt có dấu, nút thử lại giữ nguyên', () => {
    expect(src).toContain('data-testid="apps-loading" role="status"');
    expect(src).toContain('Đang đọc danh sách ứng dụng đang hoạt động từ hệ thống gốc.');
    expect(src).toContain('data-testid="apps-error" role="alert"');
    expect(src).toContain('Chưa tải được danh sách ứng dụng');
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
    expect(src).toContain('setSelectedId(r.appId)');
    expect(src).not.toContain("method: 'POST'");
    expect(src).not.toContain('method:"POST"');
  });

  it('0 teal/amber/slate/emerald, 0 chữ Hán trong component', () => {
    expect(src).not.toMatch(/\b(teal|cyan|emerald|amber|slate|indigo|violet)-[0-9]/);
    expect(src).not.toMatch(/[一-鿿]/);
  });
});
