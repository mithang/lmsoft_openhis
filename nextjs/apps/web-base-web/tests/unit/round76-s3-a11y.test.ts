import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 76 slice S3 web-base-web — a11y AppOrgAuthClient +
 * BaseDot160Tools (form ủy quyền cơ sở + form/bảng công cụ
 * dot-160; tiếp mẫu vòng 73 OrgsClient/SystemAppsClient,
 * vòng 74 ClientsDataPanel/DiagnoseLookup/LoginForm, vòng 75
 * ChargeFeeBrowse/ServerPagedBrowse, tránh hộp trạng thái
 * Mau3States/Mau3Alert của S2 và Shell.tsx/globals.css):
 * forced-colors Highlight/GrayText, trả tiêu điểm khi nút tự
 * gỡ.
 *
 * Quy trình 6 bước: Planning (rà src/components, chọn hai
 * component form/bảng vòng 73–75 chưa làm) → Review (đối
 * chiếu mẫu GrayText/Highlight vòng 73–75, kiểm tra test cũ
 * khớp chuỗi class) → Development (test đỏ trước, sửa tối
 * thiểu) → Testing (targeted vitest + test liên quan + tsc
 * nếu RAM đủ) → Review (quét lại vạch nhấn/placeholder còn
 * sót, diff không chạm Shell/globals) → Publishing (1 commit
 * trên branch slice, không merge/push — parent quyết).
 *
 * Lỗi thật còn sót:
 *
 * 1. Chữ gợi ý (placeholder) ô tìm cơ sở (AppOrgAuth) và ba
 *    ô nhập dùng chung inputCls (BaseDot160: mã/tên hạng mục,
 *    lọc nhân viên) chỉ khai màu tác giả #4c6272: ở
 *    forced-colors màu này bị cưỡng bức về màu chữ nhập thật
 *    nên gợi ý trông như dữ liệu đã nhập. Nay placeholder lấy
 *    GrayText hệ thống ở forced-colors (WCAG 1.4.1), như các
 *    tệp vòng 73–75.
 *
 * 2. Vạch nhấn một xanh/đỏ (AppOrgAuth: 2 hộp lỗi, hộp tải,
 *    hộp rỗng, hộp cũ, thông báo, tải cơ sở, rỗng cơ sở, mục
 *    danh sách; BaseDot160: hộp lỗi/thông báo Status, vạch
 *    trên 2 section, form điều kiện, dòng trạng thái, hộp
 *    gợi ý, panel lọc) chưa có Highlight ở forced-colors:
 *    màu tác giả bị cưỡng bức về cùng màu viền thường nên
 *    vạch phân biệt trạng thái/vùng biến mất. Nay mọi vạch
 *    trái lấy Highlight, hai vạch trên section BaseDot160
 *    lấy Highlight ở border-t.
 *
 * 3. Nút thử tải lại/tải lại trạng thái tự gỡ khỏi DOM khi
 *    bấm, tiêu điểm chờ (pendingFocus vòng 27) chỉ gọi
 *    focus() vô điều kiện lên ref đầu tiên còn tồn tại: đích
 *    còn trong DOM nhưng visibility:hidden/display:none hoặc
 *    nằm trong cây inert/aria-hidden (cùng họ residual
 *    OrgsClient vòng 73) thì focus() lặng lẽ thất bại, tiêu
 *    điểm rơi về đầu trang thay vì lùi về đích kế tiếp/main.
 *    Nay kiểm isConnected + getComputedStyle +
 *    closest('[inert],[aria-hidden="true"]') và xác nhận
 *    document.activeElement sau focus, lùi dần qua danh sách
 *    ứng viên rồi main[tabindex="-1"].
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const appOrg = read('src/components/AppOrgAuthClient.tsx');
const dot160 = read('src/components/BaseDot160Tools.tsx');

describe('vòng 76 S3 — placeholder GrayText ở forced-colors', () => {
  it('AppOrgAuthClient: 1 ô tìm cơ sở, placeholder GrayText', () => {
    expect(count(appOrg, 'placeholder="')).toBe(1);
    expect(count(appOrg, 'forced-colors:placeholder:text-[GrayText]')).toBe(1);
    expect(count(appOrg, 'placeholder:text-[#4c6272]')).toBe(1);
    const idx = appOrg.indexOf('placeholder="Ví dụ: bệnh viện"');
    expect(idx).toBeGreaterThan(-1);
    expect(appOrg.slice(idx, idx + 600)).toContain(
      'forced-colors:placeholder:text-[GrayText]',
    );
  });

  it('BaseDot160Tools: inputCls chung mang GrayText cho cả 3 placeholder', () => {
    expect(count(dot160, 'placeholder="')).toBe(3);
    expect(count(dot160, 'forced-colors:placeholder:text-[GrayText]')).toBe(1);
    expect(count(dot160, 'placeholder:text-[#4c6272]')).toBe(1);
    const clsIdx = dot160.indexOf('const inputCls =');
    const clsBlock = dot160.slice(clsIdx, dot160.indexOf("';", clsIdx));
    expect(clsBlock).toContain('placeholder:text-[#4c6272]');
    expect(clsBlock).toContain('forced-colors:placeholder:text-[GrayText]');
    for (const ph of ['placeholder="Mã hạng mục phí"', 'placeholder="Tên hạng mục phí"', 'placeholder="Lọc theo mã / tên"']) {
      expect(dot160).toContain(ph);
    }
  });
});

describe('vòng 76 S3 — vạch nhấn có Highlight ở forced-colors', () => {
  it('AppOrgAuthClient: đủ 9 vạch trái Highlight (7 xanh + 2 đỏ)', () => {
    expect(count(appOrg, 'border-l-[#003087]')).toBe(7);
    expect(count(appOrg, 'border-l-red-700')).toBe(2);
    expect(count(appOrg, 'forced-colors:border-l-[Highlight]')).toBe(9);
  });

  it('BaseDot160Tools: đủ 9 vạch trái + 2 vạch trên Highlight', () => {
    expect(count(dot160, 'border-l-[#003087]')).toBe(8);
    expect(count(dot160, 'border-l-red-700')).toBe(1);
    expect(count(dot160, 'border-t-[#003087]')).toBe(2);
    expect(count(dot160, 'forced-colors:border-l-[Highlight]')).toBe(9);
    expect(count(dot160, 'forced-colors:border-t-[Highlight]')).toBe(2);
  });

  it('không còn vạch nhấn màu tác giả thiếu Highlight cùng dòng', () => {
    for (const src of [appOrg, dot160]) {
      for (const line of src.split('\n')) {
        if (line.includes('border-l-[#003087]') || line.includes('border-l-red-700')) {
          expect(line).toContain('forced-colors:border-l-[Highlight]');
        }
        if (line.includes('border-t-[#003087]')) {
          expect(line).toContain('forced-colors:border-t-[Highlight]');
        }
      }
    }
  });
});

describe('vòng 76 S3 — trả tiêu điểm khi nút tự gỡ (AppOrgAuthClient)', () => {
  it('kiểm đích thật sự nhận được tiêu điểm trước khi focus', () => {
    expect(appOrg).toContain('el?.isConnected');
    expect(appOrg).toContain('getComputedStyle(el)');
    expect(appOrg).toContain("style.visibility === 'hidden'");
    expect(appOrg).toContain("style.display === 'none'");
    expect(appOrg).toContain('closest(\'[inert],[aria-hidden="true"]\')');
    expect(appOrg).toContain('document.activeElement === el');
  });

  it('ba ý định chờ lùi dần qua ứng viên rồi main, không rơi về đầu trang', () => {
    expect(appOrg).toContain(
      'focusFirst([noticeRef.current, errorRef.current, mainTarget()]);',
    );
    expect(appOrg).toContain(
      'focusFirst([countRef.current, errorRef.current, mainTarget()]);',
    );
    expect(appOrg).toContain('main[tabindex="-1"]');
    // Nút tự gỡ vẫn đặt ý định chờ trước khi gỡ (vòng 27 giữ nguyên).
    expect(count(appOrg, "pendingFocusRef.current = 'apps-result';")).toBe(1);
    expect(count(appOrg, "pendingFocusRef.current = 'orgs-result';")).toBe(2);
  });
});
