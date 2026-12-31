import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 74 slice S3 web-base-web — a11y ClientsDataPanel +
 * DiagnoseLookup + LoginForm (tiếp mẫu vòng 73 OrgsClient/
 * SystemAppsClient, tránh hộp trạng thái Mau3States/Mau3Alert
 * của S2): forced-colors Highlight/GrayText, đích chạm 44px,
 * trả tiêu điểm giữ nguyên.
 *
 * Lỗi thật còn sót:
 *
 * 1. Chữ gợi ý (placeholder) của ô tìm từ điển (Clients), ô
 *    tìm chẩn đoán (Diagnose) và hai ô đăng nhập (Login) chỉ
 *    khai màu tác giả: ở forced-colors màu này bị cưỡng bức về
 *    màu chữ nhập thật nên gợi ý trông như dữ liệu đã nhập.
 *    Nay placeholder lấy GrayText hệ thống ở forced-colors
 *    (WCAG 1.4.1), như OrgsClient/SystemAppsClient vòng 73.
 *
 * 2. Vạch nhấn một xanh/đỏ (vạch trên thẻ, vạch trái hộp
 *    lỗi/tải/rỗng/tổng kết, vạch trái summary loại từ điển)
 *    chưa có Highlight ở forced-colors: màu tác giả bị cưỡng
 *    bức về cùng màu viền thường nên vạch phân biệt trạng
 *    thái biến mất. Nay mọi vạch nhấn của ba tệp lấy
 *    Highlight hệ thống.
 *
 * 3. Liên kết mở trang đăng nhập chung chỉ khai min-h 48px
 *    và min-w-0: đích chạm ngang không có sàn 44px tường
 *    minh như nút gửi/nút hiện mật khẩu cùng tệp. Nay
 *    min-w-[44px].
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const clients = read('src/components/ClientsDataPanel.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const login = read('src/components/LoginForm.tsx');

describe('vòng 74 S3 — placeholder GrayText ở forced-colors', () => {
  it('ClientsDataPanel: 1 ô tìm, placeholder GrayText', () => {
    expect(count(clients, 'forced-colors:placeholder:text-[GrayText]')).toBe(1);
    expect(clients).toContain('placeholder:text-[#4c6272]');
  });

  it('DiagnoseLookup: 1 ô tìm, placeholder GrayText', () => {
    expect(count(diagnose, 'forced-colors:placeholder:text-[GrayText]')).toBe(1);
    expect(diagnose).toContain('placeholder:text-[#4c6272]');
  });

  it('LoginForm: 2 ô nhập, cả hai placeholder GrayText', () => {
    expect(count(login, 'forced-colors:placeholder:text-[GrayText]')).toBe(2);
    expect(count(login, 'placeholder:text-[#5A6B76]')).toBe(2);
  });
});

describe('vòng 74 S3 — vạch nhấn có Highlight ở forced-colors', () => {
  it('ClientsDataPanel: vạch trên thẻ + 6 vạch trái (lỗi/tải/rỗng×3/summary)', () => {
    expect(count(clients, 'forced-colors:border-t-[Highlight]')).toBe(1);
    expect(count(clients, 'forced-colors:border-l-[Highlight]')).toBe(6);
  });

  it('DiagnoseLookup: vạch trên thẻ + 4 vạch trái (tổng/tải/lỗi/rỗng)', () => {
    expect(count(diagnose, 'forced-colors:border-t-[Highlight]')).toBe(1);
    expect(count(diagnose, 'forced-colors:border-l-[Highlight]')).toBe(4);
  });

  it('LoginForm: vạch trên thẻ đăng nhập có Highlight', () => {
    expect(count(login, 'forced-colors:border-t-[Highlight]')).toBe(1);
  });

  it('không còn vạch nhấn màu tác giả thiếu Highlight cùng dòng', () => {
    for (const src of [clients, diagnose, login]) {
      for (const line of src.split('\n')) {
        if (/border-[lt]-4/.test(line) && /border-[lt]-(?:\[#003087\]|red-700)/.test(line)) {
          expect(line).toMatch(/forced-colors:border-[lt]-\[Highlight\]/);
        }
      }
    }
  });
});

describe('vòng 74 S3 — đích chạm 44px, trả tiêu điểm (guard)', () => {
  it('LoginForm: liên kết SSO sàn 44px cả hai chiều', () => {
    const line = login.split('\n').find((l) => l.includes('Mở trang đăng nhập chung'));
    expect(line).toBeDefined();
    const idx = login.indexOf('Mở trang đăng nhập chung');
    const window = login.slice(Math.max(0, idx - 900), idx); // vòng 79 S3: className dài thêm lớp forced-colors
    expect(window).toContain('min-h-[48px] min-w-[44px]');
    expect(login).toContain('aria-disabled:forced-colors:text-[GrayText]');
  });

  it('ClientsDataPanel: nút Tải lại/Xóa 44px, aria-disabled GrayText, trả tiêu điểm', () => {
    expect(clients).toContain('aria-disabled:forced-colors:text-[GrayText]');
    expect(clients).toContain('reloadRef.current?.focus()');
    expect(clients).toContain('searchInputRef.current?.focus()');
    expect(count(clients, 'min-h-[44px] min-w-[44px]')).toBeGreaterThanOrEqual(2);
  });

  it('DiagnoseLookup: phân trang aria-disabled GrayText, trả tiêu điểm về ô tìm/tổng', () => {
    expect(diagnose).toContain('aria-disabled:forced-colors:!border-[GrayText]');
    expect(diagnose).toContain('aria-disabled:forced-colors:!text-[GrayText]');
    expect(diagnose).toContain('searchInputRef.current?.focus()');
    expect(diagnose).toContain('totalRef.current?.focus()');
  });
});
