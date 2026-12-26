import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2849 (review152 X-21, slice4b): residual cuối của họ form
 * ghi còn lại sau dot-2840 (4/7 bề mặt, 14/18 instance) — nút
 * ghi bị disabled={busy/saving} hoặc unmount cùng nhánh
 * lỗi/thành công nên focus rơi BODY suốt chu kỳ bất đồng bộ,
 * xong không ai trả (WCAG 2.4.3/4.1.2/4.1.3) — 3 bề mặt/4
 * instance:
 * - ChangePasswordClient: nút Xác nhận sửa disabled={busy}
 *   (kể cả gửi bằng Enter ở ô xác nhận, ô cũng disabled) — 1.
 * - NoticeSendForm: nút Gửi tin nhắn disabled={busy}, hai ô
 *   nhập cũng disabled — 1.
 * - StaffSignaturePreview: Lưu ảnh chữ ký disabled={saving}
 *   và unmount khi thành công (clearSelection), Tải lại
 *   unmount khi chuyển sang loading — 2.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG focus management vùng
 * kết quả bất đồng bộ + GOV.UK/NHS persistent status, tiền lệ
 * portal dot-2752/2811/2823/2828/2840 (pending {gốc, kề,
 * panel} + armed gate theo chu kỳ thật, chỉ trả khi focus đã
 * rơi BODY, gốc enabled -> kề enabled -> panel luôn mounted
 * tabIndex -1, nút id + aria-controls tới panel, panel
 * aria-busy theo chu kỳ). Senior UI/UX tự approve (quy trình
 * 6 bước): pending chỉ ghi khi chu kỳ thật bắt đầu (sau
 * validate/confirm — lỗi validate giữ focus ô sai, hủy
 * confirm không cướp focus); bfcache NoticeSendForm và đổi
 * nhân viên/cơ sở StaffSignaturePreview xóa pending để không
 * trả focus cho phiên/người khác; Bỏ ảnh đã chọn (unmount
 * đồng bộ) và kiểm tra tệp (ô file disabled={checking}) cũng
 * trả focus ngoài mẫu số 18, không thổi phồng mẫu số. Không
 * đổi nhãn/flow/nghiệp vụ/API/payload/announcer. X-21 giữ
 * PARTIAL, không tự promote ma trận (chưa live-check sau sửa).
 * Mẫu số con: họ form ghi còn lại 4/7 -> 7/7 bề mặt (14/18 ->
 * 18/18 instance; residual Shell aside parent + registry live
 * 0/136 + screen-reader thật thuộc web-checker).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const changePassword = () => read('src/app/to-chuc/nguoi-dung/ChangePasswordClient.tsx');
const noticeSend = () => read('src/components/NoticeSendForm.tsx');
const staffSignature = () => read('src/app/to-chuc/nhan-vien/StaffSignaturePreview.tsx');

function expectPendingEffect(src: string, deps: string) {
  expect(src).toContain(
    'const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)',
  );
  expect(src).toContain('const pendingFocusArmedRef = useRef(false)');
  const start = src.indexOf('// dot-2849');
  expect(start).toBeGreaterThan(-1);
  const fx = src.slice(start, src.indexOf(deps, start));
  expect(fx).toContain('pendingFocusArmedRef.current = true');
  expect(fx).toContain('document.activeElement === document.body');
  expect(fx).toContain('!origin.disabled');
  expect(fx).toContain('!fallback.disabled');
}

describe('dot-2849 X-21 ChangePassword: Xác nhận sửa trả focus', () => {
  it('pending armed theo busy, chỉ trả khi BODY, chuỗi gốc->kề->panel', () => {
    expectPendingEffect(changePassword(), '}, [busy]);');
  });

  it('pending ghi sau validate+confirm, trước busy; nút id/aria-controls, panel aria-busy', () => {
    const src = changePassword();
    const confirmIdx = src.indexOf("if (!window.confirm('Đổi mật khẩu");
    const pendingIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'change-password-submit-btn', fallbackId: 'change-password-newpwd', panelId: 'change-password-panel' }",
    );
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(pendingIdx).toBeGreaterThan(confirmIdx);
    expect(pendingIdx).toBeLessThan(src.indexOf('setBusy(true);', confirmIdx));
    expect(src).toContain('id="change-password-panel"');
    expect(src).toContain('id="change-password-submit-btn"');
    expect(src).toContain('aria-controls="change-password-panel"');
    expect(src).toContain('aria-busy={busy}');
    expect(src).toContain('tabIndex={-1}');
  });
});

describe('dot-2849 X-21 NoticeSendForm: Gửi tin nhắn trả focus', () => {
  it('pending armed theo busy, chỉ trả khi BODY, chuỗi gốc->kề->panel', () => {
    expectPendingEffect(noticeSend(), '}, [busy]);');
  });

  it('pending ghi sau validate, trước busy; bfcache xóa pending; nút id/aria-controls, panel aria-busy', () => {
    const src = noticeSend();
    const validateIdx = src.indexOf('const invalid = noticeSendFieldError(user, message);');
    const pendingIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'notice-send-btn', fallbackId: 'notice-recipients', panelId: 'notice-send-panel' }",
    );
    expect(validateIdx).toBeGreaterThan(-1);
    expect(pendingIdx).toBeGreaterThan(validateIdx);
    expect(pendingIdx).toBeLessThan(src.indexOf('setBusy(true);', validateIdx));
    // bfcache khôi phục phiên khác: không trả focus của chu kỳ cũ.
    const pageShowIdx = src.indexOf('const onPageShow');
    const clearIdx = src.indexOf('pendingFocusRef.current = null;', pageShowIdx);
    expect(pageShowIdx).toBeGreaterThan(-1);
    expect(clearIdx).toBeGreaterThan(pageShowIdx);
    expect(clearIdx).toBeLessThan(src.indexOf("window.addEventListener('pageshow'", pageShowIdx));
    expect(src).toContain('id="notice-send-panel"');
    expect(src).toContain('id="notice-send-btn"');
    expect(src).toContain('aria-controls="notice-send-panel"');
    expect(src).toContain('aria-busy={busy}');
    expect(src).toContain('tabIndex={-1}');
  });
});

describe('dot-2849 X-21 StaffSignaturePreview: Lưu ảnh/Tải lại trả focus', () => {
  it('pending armed theo saving/checking/loading, chỉ trả khi BODY, chuỗi gốc->kề->panel', () => {
    expectPendingEffect(staffSignature(), '}, [saving, checking, state.kind]);');
  });

  it('pending Lưu + Tải lại (+kiểm tra tệp ngoài mẫu số); đổi nhân viên xóa pending; nút id/aria-controls, panel aria-busy', () => {
    const src = staffSignature();
    // Lưu: pending trước setSaving(true), gốc nút Lưu, kề ô file
    // (thành công nút Lưu unmount cùng lựa chọn local).
    const pendingSaveIdx = src.indexOf(
      'pendingFocusRef.current = { id: saveBtnId, fallbackId: inputId, panelId };',
    );
    expect(pendingSaveIdx).toBeGreaterThan(-1);
    expect(pendingSaveIdx).toBeLessThan(src.indexOf('setSaving(true);'));
    // Tải lại: pending trước load() làm nút unmount sang loading.
    expect(src).toContain(
      'pendingFocusRef.current = { id: retryBtnId, fallbackId: inputId, panelId };',
    );
    // Kiểm tra tệp: ô file disabled={checking} (ngoài mẫu số 18).
    expect(src).toContain(
      'pendingFocusRef.current = { id: inputId, fallbackId: panelId, panelId };',
    );
    // Đổi nhân viên/cơ sở: xóa pending của người trước.
    const staffChangeIdx = src.indexOf('selectionTokenRef.current += 1;');
    const clearIdx = src.indexOf('pendingFocusRef.current = null;', staffChangeIdx);
    expect(staffChangeIdx).toBeGreaterThan(-1);
    expect(clearIdx).toBeGreaterThan(staffChangeIdx);
    // Panel luôn mounted tabIndex -1 + aria-busy; nút id/aria-controls.
    expect(src).toContain('id={panelId}');
    expect(src).toContain('tabIndex={-1}');
    expect(src).toContain("aria-busy={saving || checking || state.kind === 'loading'}");
    expect(src).toContain('id={saveBtnId}');
    expect(src).toContain('id={retryBtnId}');
    expect(src).toContain('aria-controls={panelId}');
    // Bỏ ảnh đã chọn unmount đồng bộ: trả focus ô file nếu rơi BODY.
    expect(src).toContain('id={clearBtnId}');
    const clearBtnIdx = src.indexOf('data-testid="staff-picture-upload-clear"');
    const clearFocusIdx = src.indexOf('document.getElementById(inputId)?.focus()', clearBtnIdx);
    expect(clearBtnIdx).toBeGreaterThan(-1);
    expect(clearFocusIdx).toBeGreaterThan(clearBtnIdx);
  });
});
