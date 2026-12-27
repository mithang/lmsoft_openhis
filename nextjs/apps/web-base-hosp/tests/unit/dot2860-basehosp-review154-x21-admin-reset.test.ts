import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2860 (review154 slice5 X-21, base V2.2 37a10feb0):
 * residual đo được sau khi họ focus form ghi đóng 7/7 bề mặt
 * (dot-2849) là bề mặt ghi MỚI AdminResetPasswordClient
 * (dot-2854 review153, sau dot-2849 nên chưa vào mẫu số nào):
 * - aria-invalid triage: đếm lại 42 file tsx có
 *   input/select/textarea, 18 có aria-invalid, 23 phân loại
 *   chỉ tìm kiếm/lọc/chọn (dot-2628/2632), 1 chưa triage là
 *   AdminReset — form ghi thật, 2 ô bắt buộc (*) nhưng không
 *   aria-required/aria-invalid/describedby/lỗi inline.
 * - 4/4 nút khóa vì prerequisite (Sinh !target, Hiện/Ẩn +
 *   Xóa !tempPassword, Đặt lại !target||!tempPassword):
 *   bàn phím/screen-reader không tới được, không biết lý do
 *   (đúng họ dot-2805); Xóa còn tự-disable sau khi bấm nên
 *   focus rơi BODY.
 * - Nút Đặt lại disabled={busy} suốt chu kỳ bất đồng bộ,
 *   focus rơi BODY không được trả (họ dot-2849 còn sót ở bề
 *   mặt mới này); panel chưa id/tabIndex/aria-busy.
 * - Sinh/xóa mật khẩu tạm đổi value ô readonly im lặng,
 *   screen-reader không được báo (WCAG 4.1.3); nút Hiện/Ẩn
 *   nhãn trần không ngữ cảnh.
 * Nghiên cứu app tương tự: GOV.UK/NHS error summary + inline
 * error gắn ô, WAI-ARIA APG focus management + status
 * announcer thường trực; tiền lệ portal dot-2617/2805/2849.
 * Senior UI/UX tự approve (quy trình 6 bước): mở khóa 4 nút
 * (chỉ disabled khi busy), bấm khi thiếu prerequisite thì
 * lỗi inline + aria-invalid/describedby + focus ô sai đầu
 * tiên, POST/confirm vẫn fail-closed; pending focus armed
 * theo busy chỉ trả khi BODY; announcer thường trực báo
 * sinh/xóa nhưng KHÔNG đọc mật khẩu tạm. Không đổi
 * nhãn/flow/nghiệp vụ/API/payload. Mẫu số con: triage
 * 18/42 + 23 phân loại + 1 chưa triage -> 19/42 + 23 phân
 * loại, 0 chưa triage; nút khóa prerequisite 4/4 -> 0/4;
 * focus chu kỳ bề mặt mới 0/1 -> 1/1; announcer sinh/xóa
 * 0/2 -> 2/2. Registry live vẫn 0/136 + Shell aside
 * (parent) + screen-reader thật thuộc web-checker — X-21
 * giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const ui = () => read('src/app/to-chuc/nguoi-dung/AdminResetPasswordClient.tsx');

// 23 file chỉ tìm kiếm/lọc/chọn đã phân loại dot-2628/2632 —
// không validate gắn ô nên không gắn aria-invalid giả.
const CLASSIFIED = [
  'src/app/page.tsx',
  'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
  'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
  'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
  'src/app/to-chuc/OrganizeLookup.tsx',
  'src/app/to-chuc/du-an/ProjectMxClient.tsx',
  'src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx',
  'src/app/to-chuc/nguoi-dung/UsersClient.tsx',
  'src/app/to-chuc/nhan-vien/StaffClient.tsx',
  'src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx',
  'src/app/to-chuc/to-hop/CombinationClient.tsx',
  'src/app/to-chuc/vai-tro/PermissionTree.tsx',
  'src/components/CatalogClient.tsx',
  'src/components/ChargeItemSearch.tsx',
  'src/components/DiagnoseLookup.tsx',
  'src/components/ItemsDataByType.tsx',
  'src/components/MaterialSearch.tsx',
  'src/components/MedicineSearch.tsx',
  'src/components/OrgsClient.tsx',
  'src/components/SupplierSearch.tsx',
  'src/components/SysDictionary.tsx',
  'src/components/SystemAppsClient.tsx',
  'src/components/WardBedClient.tsx',
];

function walkTsx(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walkTsx(p));
    else if (e.name.endsWith('.tsx')) out.push(relative(appRoot, p));
  }
  return out;
}

describe('dot-2860 X-21 aria-invalid triage đóng trọn: 0 chưa triage', () => {
  it('file form không aria-invalid đúng bằng 23 file phân loại, AdminReset đã có', () => {
    const formFiles = walkTsx(join(appRoot, 'src')).filter((p) =>
      /<(input|select|textarea)[\s>]/.test(read(p)),
    );
    const without = formFiles.filter((p) => !read(p).includes('aria-invalid'));
    expect(without.sort()).toEqual([...CLASSIFIED].sort());
    expect(read('src/app/to-chuc/nguoi-dung/AdminResetPasswordClient.tsx')).toContain(
      'aria-invalid',
    );
  });

  it('2 ô bắt buộc: aria-required + aria-invalid/describedby có điều kiện + lỗi inline', () => {
    const src = ui();
    for (const needle of [
      'aria-required="true"',
      "aria-invalid={fieldError?.name === 'target' ? true : undefined}",
      "aria-describedby={fieldError?.name === 'target' ? 'admin-reset-target-error' : undefined}",
      'id="admin-reset-target-error"',
      "aria-invalid={fieldError?.name === 'tempPassword' ? true : undefined}",
      "aria-describedby={fieldError?.name === 'tempPassword' ? 'admin-reset-temp-password-error' : undefined}",
      'id="admin-reset-temp-password-error"',
      "failField('target', 'Vui lòng chọn tài khoản đích.')",
      "failField('tempPassword', 'Vui lòng sinh mật khẩu tạm trước khi đặt lại.')",
      "clearFieldError('target')",
      "clearFieldError('tempPassword')",
    ]) {
      expect(src).toContain(needle);
    }
  });
});

describe('dot-2860 X-21 AdminReset: mở khóa prerequisite, fail-closed', () => {
  it('4 nút không còn disabled vì prerequisite, chỉ disabled khi busy', () => {
    const src = ui();
    expect(src).not.toContain('disabled={!target || busy}');
    expect(src).not.toContain('disabled={!tempPassword}');
    expect(src).not.toContain('disabled={!tempPassword || busy}');
    expect(src).not.toContain('disabled={!target || !tempPassword || busy}');
    // Sinh + Xóa + Đặt lại chỉ khóa khi đang đặt lại; Hiện/Ẩn
    // không khóa (bấm khi rỗng báo lỗi inline, không tự-disable).
    expect(src.split('disabled={busy}').length - 1).toBe(3);
  });

  it('validate trước confirm/POST: thiếu đích/mật khẩu tạm không gửi', () => {
    const src = ui();
    const submitIdx = src.indexOf('async function submit()');
    const validateIdx = src.indexOf("failField('target', 'Vui lòng chọn tài khoản đích.')", submitIdx);
    const confirmIdx = src.indexOf('window.confirm', submitIdx);
    const fetchIdx = src.indexOf("fetch('/api/base'", submitIdx);
    expect(validateIdx).toBeGreaterThan(submitIdx);
    expect(validateIdx).toBeLessThan(confirmIdx);
    expect(confirmIdx).toBeLessThan(fetchIdx);
    expect(src).toContain("action: 'User_SubmitRevisePassword'");
  });
});

describe('dot-2860 X-21 AdminReset: focus chu kỳ + announcer', () => {
  it('pending armed theo busy, chỉ trả khi BODY, gốc->kề->panel', () => {
    const src = ui();
    expect(src).toContain(
      'const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)',
    );
    expect(src).toContain('const pendingFocusArmedRef = useRef(false)');
    const start = src.indexOf('// dot-2860');
    expect(start).toBeGreaterThan(-1);
    const fx = src.slice(start, src.indexOf('}, [busy]);', start));
    expect(fx).toContain('pendingFocusArmedRef.current = true');
    expect(fx).toContain('document.activeElement === document.body');
    expect(fx).toContain('!origin.disabled');
    expect(fx).toContain('!fallback.disabled');
    const confirmIdx = src.indexOf('window.confirm');
    const pendingIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'admin-reset-submit-btn', fallbackId: 'admin-reset-generate-btn', panelId: 'admin-reset-panel' }",
    );
    expect(pendingIdx).toBeGreaterThan(confirmIdx);
    expect(pendingIdx).toBeLessThan(src.indexOf('setBusy(true);', confirmIdx));
    for (const needle of [
      'id="admin-reset-panel"',
      'tabIndex={-1}',
      'aria-busy={busy}',
      'id="admin-reset-submit-btn"',
      'id="admin-reset-generate-btn"',
      'aria-controls="admin-reset-panel"',
      'aria-controls="admin-reset-temp-password"',
    ]) {
      expect(src).toContain(needle);
    }
  });

  it('announcer thường trực báo sinh/xóa, không đọc mật khẩu; Hiện/Ẩn có ngữ cảnh', () => {
    const src = ui();
    expect(src).toContain('role="status" aria-live="polite" className="sr-only"');
    expect(src).toContain('Đã sinh mật khẩu tạm');
    expect(src).toContain('Đã xóa mật khẩu tạm khỏi màn hình.');
    // Sinh/xóa lặp lại cùng nội dung vẫn đọc lại: xóa announcer
    // trước, đặt lại ở khung kế.
    expect(src).toContain('requestAnimationFrame(() => setAnnouncer(message))');
    // Announcer không bao giờ chứa giá trị mật khẩu tạm.
    expect(src).not.toMatch(/setAnnouncer\([^)]*tempPassword/);
    expect(src).toContain("aria-label={showTemp ? 'Ẩn mật khẩu tạm' : 'Hiện mật khẩu tạm'}");
    expect(src).toContain('aria-pressed={showTemp}');
  });

  it('docs registry/a11y ghi dot-2860, live vẫn 0/136, không tự promote', () => {
    const registry = read('docs/x21-live-coverage.md');
    expect(registry).toContain('dot-2860 (review154 slice5');
    expect(registry).toContain('0/136');
    const matrix = read('docs/a11y-responsive-matrix.md');
    expect(matrix).toContain('dot-2860 (review154 slice5');
    expect(matrix).toContain('không tự promote');
  });
});
