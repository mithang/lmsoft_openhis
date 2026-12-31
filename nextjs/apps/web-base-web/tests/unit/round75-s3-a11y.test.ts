import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 75 slice S3 web-base-web — a11y ChargeFeeBrowse +
 * ServerPagedBrowse (cặp duyệt thu phí, ServerPagedBrowse lồng
 * trong panel hạng mục của ChargeFeeBrowse; tiếp mẫu vòng 73
 * OrgsClient/SystemAppsClient và vòng 74 ClientsDataPanel/
 * DiagnoseLookup/LoginForm, tránh hộp trạng thái Mau3States/
 * Mau3Alert của S2): forced-colors Highlight/GrayText,
 * placeholder, trả tiêu điểm, aria khớp chữ nhìn thấy,
 * đích chạm 44px.
 *
 * Lỗi thật còn sót:
 *
 * 1. Chữ gợi ý (placeholder) ô tìm nhóm thu phí (Charge) và
 *    ô điều kiện tìm (Server) chỉ khai màu tác giả #425466:
 *    ở forced-colors màu này bị cưỡng bức về màu chữ nhập
 *    thật nên gợi ý trông như dữ liệu đã nhập. Nay placeholder
 *    lấy GrayText hệ thống ở forced-colors (WCAG 1.4.1), như
 *    các tệp vòng 73/74. Ô chọn (select) của Server không có
 *    placeholder mà vẫn mang lớp placeholder:text chết —
 *    gỡ để lớp gợi ý chỉ nằm đúng ô nhập có gợi ý thật.
 *
 * 2. Vạch trái nhấn một xanh #003087 (biểu mẫu tìm + panel
 *    hạng mục + hộp gợi ý chọn nhóm ở Charge, biểu mẫu điều
 *    kiện ở Server) chưa có Highlight ở forced-colors: màu
 *    tác giả bị cưỡng bức về cùng màu viền thường nên vạch
 *    phân biệt vùng tìm/panel biến mất. Nay cả bốn vạch lấy
 *    Highlight hệ thống.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const charge = read('src/components/ChargeFeeBrowse.tsx');
const server = read('src/components/ServerPagedBrowse.tsx');

describe('vòng 75 S3 — placeholder GrayText ở forced-colors', () => {
  it('ChargeFeeBrowse: 1 ô tìm nhóm, placeholder GrayText', () => {
    expect(count(charge, 'forced-colors:placeholder:text-[GrayText]')).toBe(1);
    expect(count(charge, 'placeholder:text-[#425466]')).toBe(1);
    const idx = charge.indexOf('data-testid="charge-category-search"');
    const window = charge.slice(idx, idx + 600);
    expect(window).toContain('placeholder="Ví dụ: 04, Phí xét nghiệm…"');
    expect(window).toContain('forced-colors:placeholder:text-[GrayText]');
  });

  it('ServerPagedBrowse: chỉ ô nhập có placeholder GrayText, select hết lớp chết', () => {
    expect(count(server, 'forced-colors:placeholder:text-[GrayText]')).toBe(1);
    expect(count(server, 'placeholder:text-[#425466]')).toBe(1);
    const inputIdx = server.indexOf('placeholder={f.placeholder}');
    expect(inputIdx).toBeGreaterThan(-1);
    expect(server.slice(inputIdx, inputIdx + 600)).toContain(
      'forced-colors:placeholder:text-[GrayText]',
    );
    const selectIdx = server.indexOf('<select');
    const selectBlock = server.slice(selectIdx, server.indexOf('</select>', selectIdx));
    expect(selectBlock).not.toContain('placeholder:');
  });
});

describe('vòng 75 S3 — vạch nhấn có Highlight ở forced-colors', () => {
  it('ChargeFeeBrowse: biểu mẫu tìm + panel hạng mục + hộp gợi ý đủ 3 vạch', () => {
    expect(count(charge, 'forced-colors:border-l-[Highlight]')).toBe(3);
  });

  it('ServerPagedBrowse: biểu mẫu điều kiện 1 vạch', () => {
    expect(count(server, 'forced-colors:border-l-[Highlight]')).toBe(1);
  });

  it('không còn vạch nhấn màu tác giả thiếu Highlight cùng dòng', () => {
    for (const src of [charge, server]) {
      for (const line of src.split('\n')) {
        if (/border-[lt]-4/.test(line) && /border-[lt]-(?:\[#003087\]|red-700)/.test(line)) {
          expect(line).toMatch(/forced-colors:border-[lt]-\[Highlight\]/);
        }
      }
    }
  });
});

describe('vòng 75 S3 — trả tiêu điểm, aria khớp chữ hiện, đích chạm 44px (guard)', () => {
  it('ChargeFeeBrowse: xóa từ khóa trả tiêu điểm về ô tìm, đóng panel không cướp tiêu điểm', () => {
    expect(charge).toContain('pendingResultFocusRef.current = false;');
    expect(charge).toContain('searchInputRef.current?.focus()');
    // Chỉ mở panel mới đưa tiêu điểm tới tiêu đề; đóng panel
    // (selected về null) tiêu điểm ở nguyên nút dòng.
    expect(charge).toContain('if (selected) panelHeadingRef.current?.focus();');
    expect(charge).toContain('aria-pressed={active}');
    expect(charge).toContain('aria-controls={active ? panelId : undefined}');
    // Tên truy cập mở đầu đúng chữ nhìn thấy ở cả hai trạng thái.
    expect(charge).toContain("${active ? 'Đang xem' : 'Xem'} hạng mục của nhóm");
    expect(charge).toContain("{active ? 'Đang xem' : 'Xem hạng mục'}");
    expect(charge).toContain('aria-label="Xóa từ khóa tìm kiếm nhóm thu phí"');
    expect(count(charge, 'min-h-[44px] min-w-[44px]')).toBeGreaterThanOrEqual(2);
  });

  it('ServerPagedBrowse: tìm/phân trang/xóa điều kiện đưa tiêu điểm về dòng đếm', () => {
    expect(server).toContain('(countRef.current ?? resultRef.current)?.focus()');
    expect(count(server, 'pendingResultFocusRef.current = true;')).toBeGreaterThanOrEqual(3);
    // Tên truy cập mở đầu đúng chữ nhìn thấy: nút tìm, liên
    // kết Xem, nút xóa điều kiện.
    expect(server).toContain('aria-label={`${searchLabel} — ${caption}`}');
    expect(server).toContain('aria-label={`Xem chi tiết ${caption} ${code}`}');
    expect(server).toContain('aria-label={`Xóa điều kiện tìm và tải lại — ${caption}`}');
    expect(count(server, 'min-h-[44px] min-w-[44px]')).toBeGreaterThanOrEqual(4);
    // Nút phân trang biên aria-disabled vẫn lấy GrayText.
    expect(count(server, 'aria-disabled:forced-colors:!text-[GrayText]')).toBe(2);
    expect(count(charge, 'aria-disabled:forced-colors:!text-[GrayText]')).toBe(2);
  });
});
