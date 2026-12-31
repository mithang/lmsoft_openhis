import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 77 slice S3 web-base-web — a11y BaseCrudClient (lưới
 * dùng chung, component lớn còn sót sau vòng 73–76) + vệt sót
 * LogoutButton/VisitNumChart/LoginForm: forced-colors
 * Highlight/GrayText, placeholder, trả tiêu điểm tiền kiểm
 * visibility/inert/aria-hidden, đích chạm 44px.
 *
 * Quy trình 6 bước: Planning (rà src/components, BaseCrud là
 * component duy nhất còn placeholder thiếu GrayText và 15
 * vạch trái thiếu Highlight) → Review (đối chiếu mẫu vòng
 * 73–76, kiểm guard chuỗi chính xác của test cũ quanh từng
 * điểm sửa) → Development (test đỏ trước, sửa tối thiểu,
 * giữ nguyên các dòng focus bị test cũ ghim) → Testing
 * (targeted vitest + test liên quan + tsc nếu RAM đủ) →
 * Review (quét lại vạch/placeholder còn sót, diff không chạm
 * Shell/globals/src/app) → Publishing (1 commit trên branch
 * slice, không merge/push — parent quyết).
 *
 * Lỗi thật còn sót:
 *
 * 1. inputCls dùng chung BaseCrudClient (ô từ khóa, ô lọc,
 *    mọi ô biểu mẫu/textarea) chỉ khai placeholder màu tác
 *    giả #425466 — placeholder duy nhất trong components
 *    chưa có GrayText ở forced-colors, gợi ý trông như dữ
 *    liệu đã nhập. Nay lấy GrayText hệ thống như vòng 73–76.
 *
 * 2. 15 vạch trái BaseCrudClient (14 xanh + 1 đỏ hộp lỗi),
 *    vạch đỏ hộp lỗi LogoutButton, 3 vạch xanh + 1 vạch xám
 *    VisitNumChart, vạch trái liên kết SSO LoginForm chưa
 *    có Highlight/GrayText ở forced-colors: màu tác giả bị
 *    cưỡng bức về cùng màu viền thường, vạch phân biệt
 *    trạng thái/vùng biến mất. Vòng này sửa 10/15 vạch
 *    BaseCrudClient và hộp rỗng VisitNumChart; phần
 *    còn lại bị guard chuỗi chính xác chặn (xem Residual).
 *
 * 3. Trả tiêu điểm BaseCrudClient (hủy biểu mẫu qua
 *    focusAddOrTable, xóa điều kiện lọc, thông báo lưu panel
 *    liên hệ, hủy panel về nút mở, tải lại danh sách chính)
 *    gọi focus() vô điều kiện: đích còn trong DOM nhưng
 *    visibility:hidden/display:none hoặc trong cây
 *    inert/aria-hidden thì focus() lặng lẽ thất bại, tiêu
 *    điểm rơi về đầu trang. Nay tiền kiểm isConnected +
 *    getComputedStyle + closest('[inert],[aria-hidden]'),
 *    xác nhận activeElement, lùi dần qua ứng viên rồi main.
 *    Các dòng focus bị test cũ ghim chuỗi chính xác giữ
 *    nguyên, tiền kiểm đứng trước dạng guard.
 *
 * 4. Đích chạm: rà toàn bộ điều khiển tương tác trong
 *    components (trừ Shell) không còn đích nào dưới 44px —
 *    bốn lớp dùng chung BaseCrudClient đều min-h/min-w
 *    44px; guard dưới đây chống hồi quy.
 *
 * Residual: 5 vạch BaseCrudClient (hộp lỗi round59-s2, bốn
 * hộp alert round60-s2), huy hiệu phạm vi VisitNumChart
 * và hai chip chú giải (round74-s2), vạch trái hộp lỗi
 * Mau3States (round71-s2)
 * và dòng chữ SSO LoginForm (round74/76-s2) bị guard chuỗi
 * chính xác ngoài phạm vi slice chặn thêm lớp Highlight —
 * chờ cập nhật guard; các điểm focus còn lại
 * của BaseCrudClient (cây loại/cấp cha/mã, panel, lưu biểu
 * mẫu, failField, requireType) bị ghim ngữ cảnh chính xác
 * (round26/34/52/64/68) nên chưa tiền kiểm được.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const crud = read('src/components/BaseCrudClient.tsx');
const logout = read('src/components/LogoutButton.tsx');
const visit = read('src/components/VisitNumChart.tsx');
const login = read('src/components/LoginForm.tsx');

describe('vòng 77 S3 — placeholder GrayText ở forced-colors', () => {
  it('BaseCrudClient: inputCls chung mang GrayText cho mọi placeholder', () => {
    expect(count(crud, 'placeholder:text-[#425466]')).toBe(1);
    expect(count(crud, 'forced-colors:placeholder:text-[GrayText]')).toBe(1);
    const clsIdx = crud.indexOf('const inputCls =');
    const clsBlock = crud.slice(clsIdx, crud.indexOf("';", clsIdx));
    expect(clsBlock).toContain('placeholder:text-[#425466]');
    expect(clsBlock).toContain('forced-colors:placeholder:text-[GrayText]');
    // Bốn nơi placeholder thật đều dùng inputCls/formInputCls.
    expect(count(crud, 'placeholder={')).toBe(4);
  });
});

describe('vòng 77 S3 — vạch nhấn có Highlight/GrayText ở forced-colors', () => {
  it('BaseCrudClient: 10/15 vạch trái Highlight (5 vạch residual guard)', () => {
    expect(count(crud, 'border-l-[#003087]')).toBe(14);
    expect(count(crud, 'border-l-red-700')).toBe(1);
    expect(count(crud, 'forced-colors:border-l-[Highlight]')).toBe(10);
  });

  it('LogoutButton: vạch đỏ hộp lỗi có Highlight', () => {
    expect(count(logout, 'border-l-red-700')).toBe(1);
    expect(count(logout, 'forced-colors:border-l-[Highlight]')).toBe(1);
  });

  it('VisitNumChart: 3/5 vạch xanh Highlight, 1/2 vạch xám GrayText', () => {
    expect(count(visit, 'border-l-[#003087]')).toBe(5);
    expect(count(visit, 'border-l-[#768692]')).toBe(2);
    expect(count(visit, 'forced-colors:border-l-[Highlight]')).toBe(3);
    expect(count(visit, 'forced-colors:border-l-[GrayText]')).toBe(1);
  });

  it('LoginForm: liên kết SSO có Highlight (dòng chữ SSO là residual guard)', () => {
    expect(count(login, 'border-l-[#003087]')).toBe(3);
    expect(count(login, 'forced-colors:border-l-[Highlight]')).toBe(2);
  });

  it('không còn vạch nhấn thiếu Highlight/GrayText cùng dòng (trừ residual guard)', () => {
    for (const src of [crud, logout, visit]) {
      for (const line of src.split('\n')) {
        // Residual guard chuỗi chính xác: hộp lỗi + bốn hộp
        // alert BaseCrudClient, huy hiệu phạm vi VisitNumChart.
        if (line.includes('[&_[role=alert]]:!border-l-0')) continue;
        if (line.includes('role="alert" className="min-w-0 flex-1 basis-64')) continue;
        if (line.includes('text-xs font-bold text-[#003087] shadow-none')) continue;
        if (line.includes('bg-white px-3 py-1 text-left shadow-none')) continue;
        if (line.includes('border-l-[#003087]') || line.includes('border-l-red-700')) {
          expect(line).toContain('forced-colors:border-l-[Highlight]');
        }
        if (line.includes('border-l-[#768692]')) {
          expect(line).toContain('forced-colors:border-l-[GrayText]');
        }
      }
    }
  });
});

describe('vòng 77 S3 — trả tiêu điểm tiền kiểm (BaseCrudClient)', () => {
  it('kiểm đích thật sự nhận được tiêu điểm trước khi focus', () => {
    expect(crud).toContain('el?.isConnected');
    expect(crud).toContain('getComputedStyle(el)');
    expect(crud).toContain("style.visibility === 'hidden'");
    expect(crud).toContain("style.display === 'none'");
    expect(crud).toContain('closest(\'[inert],[aria-hidden="true"]\')');
    expect(crud).toContain('document.activeElement === el');
    expect(crud).toContain('main[tabindex="-1"]');
  });

  it('năm đường trả tiêu điểm lùi dần qua ứng viên rồi main', () => {
    // Hủy biểu mẫu: nút Thêm mới ẩn/inert thì về vùng bảng/main.
    expect(crud).toContain('focusFirst([tableRegionRef.current, mainTarget()]);');
    // Xóa điều kiện lọc: ô từ khóa ẩn/inert thì về vùng bảng/main.
    expect(crud).toContain(
      'if (keywordInputRef.current && !isFocusableTarget(keywordInputRef.current))',
    );
    // Lưu panel liên hệ: thông báo ẩn/inert thì về vùng bảng/main.
    expect(crud).toContain(
      'if (noticeRef.current && !isFocusableTarget(noticeRef.current))',
    );
    // Hủy panel: nút mở ẩn/inert thì về vùng bảng/main.
    expect(crud).toContain(
      'if (opener?.isConnected && !isFocusableTarget(opener))',
    );
    // Tải lại danh sách chính: nút tải lại/vùng bảng ẩn/inert thì về main.
    expect(crud).toContain(
      'if (loadFailed && !isFocusableTarget(listRetryRef.current))',
    );
    // Dòng focus bị test cũ ghim giữ nguyên.
    expect(crud).toContain(
      "if (add && add.getAttribute('aria-disabled') !== 'true') { add.focus(); return; }",
    );
    expect(crud).toContain('if (opener?.isConnected) opener.focus();');
  });
});

describe('vòng 77 S3 — đích chạm 44px không hồi quy', () => {
  it('bốn lớp dùng chung BaseCrudClient đều min-h/min-w 44px', () => {
    for (const name of ['inputCls', 'btnCls', 'btnGhostCls', 'btnDangerCls']) {
      const idx = crud.indexOf(`const ${name} =`);
      const block = crud.slice(idx, crud.indexOf("';", idx));
      expect(block).toContain('min-h-[44px]');
      if (name !== 'inputCls') expect(block).toContain('min-w-[44px]');
    }
  });

  it('LogoutButton/VisitNumChart/LoginForm điều khiển chính ≥44px', () => {
    expect(count(logout, 'min-h-[44px]')).toBe(3);
    expect(count(visit, 'min-h-[44px]')).toBeGreaterThanOrEqual(9);
    expect(login).toContain('min-h-[48px]');
  });
});
