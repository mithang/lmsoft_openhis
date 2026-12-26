import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2840 (review151 X-21, slice4): họ residual lớn nhất còn lại
 * sau dot-2828 (components) + r150 labels vai-tro (không lặp):
 * nút Lưu/Xóa/Ủy quyền/Tải lại ở 4 bề mặt form ghi còn lại bị
 * disabled={busy/saving} hoặc unmount cùng panel/nhánh lỗi nên
 * focus rơi BODY suốt chu kỳ bất đồng bộ, xong không ai trả
 * (WCAG 2.4.3/4.1.2/4.1.3) — 14 instance:
 * - ModuleButtonClient: Sửa (nạp form), Lưu form, Xóa dòng, Lưu
 *   ủy quyền, Ủy quyền tất cả, Hủy tất cả — 6. Lưu thành công
 *   returnFocus cũ chạy khi nút mở còn disabled={busy} nên trượt.
 * - ApplicationOrganizeAuth: Lưu, Ủy quyền tất cả, Hủy tất cả,
 *   Tải lại — 4 (thành công còn reloadTick khóa nút tiếp).
 * - DeptWardClient: Lưu liên kết, Tải lại khu bệnh — 2.
 * - AntibioticTypeClient: Lưu, Xóa — 2 (focusInPanel cũ luôn
 *   false vì nút Lưu disabled đã đẩy focus về BODY).
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG focus management vùng
 * kết quả bất đồng bộ + GOV.UK/NHS persistent status, tiền lệ
 * portal dot-2752/2811/2823/2828 (pending {gốc, kề, panel} +
 * armed gate theo chu kỳ thật, chỉ trả khi focus đã rơi BODY,
 * gốc enabled -> kề enabled -> panel luôn mounted tabIndex -1,
 * aria-controls tới panel đích, aria-busy theo chu kỳ). Senior
 * UI/UX tự approve (quy trình 6 bước): pending chỉ ghi khi chu
 * kỳ thật bắt đầu (sau validate/confirm — lỗi validate giữ
 * focus ô sai, hủy confirm không cướp focus); Sửa ModuleButton
 * thành công focus ô Tên của form mới mở, lỗi trả nút Sửa;
 * không đổi nhãn/flow/nghiệp vụ/API/payload/announcer. X-21 giữ
 * PARTIAL, không tự promote ma trận (chưa live-check sau sửa).
 * Mẫu số con: họ form ghi còn lại 0/7 bề mặt -> 4/7 bề mặt
 * (0/18 -> 14/18 instance; residual ChangePassword/NoticeSend/
 * StaffSignature 3 bề mặt/4 instance + Shell aside parent +
 * registry live 0/136).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const moduleButton = () => read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
const appOrg = () => read('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx');
const deptWard = () => read('src/app/to-chuc/khoa-phong/DeptWardClient.tsx');
const antibiotic = () => read('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');

function expectPendingEffect(src: string, deps: string) {
  expect(src).toContain(
    'const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)',
  );
  expect(src).toContain('const pendingFocusArmedRef = useRef(false)');
  const start = src.indexOf('// dot-2840');
  expect(start).toBeGreaterThan(-1);
  const fx = src.slice(start, src.indexOf(deps, start));
  expect(fx).toContain('pendingFocusArmedRef.current = true');
  expect(fx).toContain('document.activeElement === document.body');
  expect(fx).toContain('!origin.disabled');
  expect(fx).toContain('!fallback.disabled');
}

describe('dot-2840 X-21 ModuleButton: Sửa/Lưu/Xóa/ủy quyền trả focus', () => {
  it('pending armed theo busy, chỉ trả khi BODY, chuỗi gốc->kề->panel', () => {
    expectPendingEffect(moduleButton(), '}, [busy]);');
  });

  it('pending 6 instance ghi sau validate/confirm; nút id/aria-controls, panel aria-busy', () => {
    const src = moduleButton();
    // Sửa: thành công focus ô Tên form, lỗi trả nút Sửa (fallback).
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'module-button-name', fallbackId: openerId ?? 'module-button-create-btn', panelId: 'module-button-panel' }",
    );
    // Lưu form: thành công panel unmount -> fallback nút mở.
    const validateIdx = src.indexOf('const invalid = validateButtonForm(form.values);');
    const pendingSaveIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'module-button-form-save-btn', fallbackId: formOpenerRef.current ?? 'module-button-create-btn', panelId: 'module-button-panel' }",
    );
    expect(validateIdx).toBeGreaterThan(-1);
    expect(pendingSaveIdx).toBeGreaterThan(validateIdx);
    expect(pendingSaveIdx).toBeLessThan(src.indexOf('setBusy(true);', validateIdx));
    // Xóa dòng: pending sau confirm, gốc id theo dòng.
    const confirmIdx = src.indexOf('if (!window.confirm(`Xóa nút chức năng');
    const pendingDeleteIdx = src.indexOf(
      "pendingFocusRef.current = { id: openerId, fallbackId: 'module-button-create-btn', panelId: 'module-button-panel' }",
    );
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(pendingDeleteIdx).toBeGreaterThan(confirmIdx);
    // Ủy quyền: Lưu/tất cả/hủy tất cả, kề nút Đóng panel.
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'module-button-auth-save-btn', fallbackId: 'module-button-auth-close-btn', panelId: 'module-button-auth-panel' }",
    );
    expect(src).toContain(
      "id: all ? 'module-button-auth-all-btn' : 'module-button-auth-cancel-all-btn', fallbackId: 'module-button-auth-close-btn', panelId: 'module-button-auth-panel'",
    );
    for (const id of [
      'module-button-panel',
      'module-button-form-save-btn',
      'module-button-auth-save-btn',
      'module-button-auth-all-btn',
      'module-button-auth-cancel-all-btn',
      'module-button-auth-close-btn',
    ]) {
      expect(src).toContain(`id="${id}"`);
    }
    expect(src).toContain('id={`module-button-delete-btn-${rowIdx}`}');
    expect(src).toContain('aria-controls="module-button-panel"');
    expect(src).toContain('aria-busy={busy}');
  });
});

describe('dot-2840 X-21 ApplicationOrganizeAuth: Lưu/tất cả/Tải lại trả focus', () => {
  it('pending armed theo saving/loading, hoãn tiêu khi reloadTick còn khóa nút', () => {
    const src = appOrg();
    expectPendingEffect(src, '}, [saving, loadingApps, loadingOrgs]);');
    // Thành công setReloadTick khóa nút tiếp: rAF thấy gốc còn
    // disabled thì giữ pending chờ chu kỳ tải xong, không tiêu sớm.
    expect(src).toContain('if (origin?.disabled) return;');
  });

  it('pending 4 instance sau validate/confirm; nút id/aria-controls, region aria-busy', () => {
    const src = appOrg();
    const payloadIdx = src.indexOf('const payload = buildUpdateAuthOrganizePayload');
    const pendingSaveIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'auth-org-save-btn', fallbackId: 'auth-org-reload-btn', panelId: 'auth-org-region' }",
    );
    expect(payloadIdx).toBeGreaterThan(-1);
    expect(pendingSaveIdx).toBeGreaterThan(payloadIdx);
    expect(src).toContain(
      "id: all ? 'auth-org-auth-all-btn' : 'auth-org-cancel-all-btn', fallbackId: 'auth-org-reload-btn', panelId: 'auth-org-region'",
    );
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'auth-org-reload-btn', fallbackId: 'auth-org-save-btn', panelId: 'auth-org-region' }",
    );
    for (const id of [
      'auth-org-save-btn',
      'auth-org-auth-all-btn',
      'auth-org-cancel-all-btn',
      'auth-org-reload-btn',
    ]) {
      expect(src).toContain(`id="${id}"`);
    }
    expect(src).toContain('aria-controls="auth-org-region"');
    expect(src).toContain('aria-busy={saving || loadingApps || loadingOrgs}');
  });
});

describe('dot-2840 X-21 DeptWard: Lưu/Tải lại khu bệnh trả focus', () => {
  it('pending armed theo saving/ward loading, chỉ trả khi BODY', () => {
    expectPendingEffect(deptWard(), '}, [saving, ward.kind]);');
  });

  it('pending Lưu sau confirm + Tải lại; nút id/aria-controls, region aria-busy', () => {
    const src = deptWard();
    const confirmIdx = src.indexOf('needsClearConfirm(ward.initial, selected, ward.options)');
    const pendingSaveIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'dept-ward-save-btn', fallbackId: 'dept-ward-dept', panelId: 'dept-ward-panel-region' }",
    );
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(pendingSaveIdx).toBeGreaterThan(confirmIdx);
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'dept-ward-retry-btn', fallbackId: 'dept-ward-save-btn', panelId: 'dept-ward-panel-region' }",
    );
    expect(src).toContain('id="dept-ward-save-btn"');
    expect(src).toContain('id="dept-ward-retry-btn"');
    expect(src).toContain('aria-controls="dept-ward-panel-region"');
    expect(src).toContain("aria-busy={saving || ward.kind === 'loading'}");
  });
});

describe('dot-2840 X-21 Antibiotic: Lưu/Xóa trả focus', () => {
  it('pending armed theo saving/deletingId, chỉ trả khi BODY', () => {
    expectPendingEffect(antibiotic(), '}, [saving, deletingId]);');
  });

  it('pending Lưu sau validate + Xóa; nút id/aria-controls, panel aria-busy', () => {
    const src = antibiotic();
    const payloadIdx = src.indexOf('payload = buildAntibioticSubmitPayload({');
    const pendingSaveIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'antibiotic-form-save-btn', fallbackId: panelOpenerRef.current ?? 'antibiotic-create-1-btn', panelId: 'antibiotic-panel' }",
    );
    expect(payloadIdx).toBeGreaterThan(-1);
    expect(pendingSaveIdx).toBeGreaterThan(payloadIdx);
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'antibiotic-delete-confirm-btn', fallbackId: panelOpenerRef.current ?? 'antibiotic-create-1-btn', panelId: 'antibiotic-panel' }",
    );
    expect(src).toContain('id="antibiotic-panel"');
    expect(src).toContain('id="antibiotic-form-save-btn"');
    expect(src).toContain('id="antibiotic-delete-confirm-btn"');
    expect(src).toContain('aria-controls="antibiotic-panel"');
    expect(src).toContain('aria-busy={saving || !!deletingId}');
  });
});
