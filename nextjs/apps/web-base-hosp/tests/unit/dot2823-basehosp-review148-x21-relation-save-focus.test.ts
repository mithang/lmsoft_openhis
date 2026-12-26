import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2823 (review148 X-21, slice5): residual họ focus chu kỳ
 * lưu/tải-lại bất đồng bộ sau dot-2811 (5 bề mặt chọn/tra cứu)
 * trên 4 bề mặt quan hệ/phân quyền chưa phủ — nút kích hoạt bị
 * disabled={saving} hoặc unmount cùng nhánh lỗi/loading nên focus
 * rơi BODY suốt chu kỳ, chu kỳ xong không ai trả (WCAG
 * 2.4.3/4.1.2/4.1.3), nút không id/aria-controls, panel không
 * aria-busy:
 * - UserRelationsClient 3 mục (staff/pharmacy/role) +
 *   StaffRelationsClient 3 mục: nút Lưu disabled={saving} (kèm
 *   nạp lại sau lưu), nút Tải lại trong nhánh lỗi unmount khi
 *   bấm (state loading) — 12 instance.
 * - PermissionTreeClient: nút Lưu phân quyền
 *   disabled={saving||loadingRoles} (thành công còn chu kỳ nạp
 *   lại cây), nút Tải lại cây quyền unmount khi bấm — 2 instance.
 * - RoleUsersPanel: Xác nhận trong dialog saving -> thành công
 *   dialog đóng trả focus về nút Chọn người dùng đang
 *   disabled={saving} suốt nạp lại nên focus() trượt về BODY;
 *   nút Tải lại unmount khi bấm — 2 instance.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG focus management vùng
 * kết quả bất đồng bộ + GOV.UK/NHS persistent status, tiền lệ
 * portal dot-2731/2740/2746/2752/2758/2811 (pending {gốc, kề,
 * panel} + armed gate theo chu kỳ busy thật, chỉ trả khi focus
 * đã rơi BODY, gốc enabled -> kề enabled -> panel luôn mounted
 * tabIndex -1, aria-controls tới panel đích, aria-busy theo chu
 * kỳ). Senior UI/UX tự approve (quy trình 6 bước): pending chỉ
 * ghi sau confirm xóa-hết (hủy confirm không cướp focus);
 * RoleUsers pending không tiêu khi dialog còn mở (lỗi lưu dialog
 * ở lại, người dùng tự đóng thì dialog tự trả focus, pending
 * tiêu lặng vì focus không ở BODY); không đổi nhãn/flow/nghiệp
 * vụ/API/payload/announcer/lỗi inline dot-2805. X-21 giữ
 * PARTIAL, không tự promote ma trận (chưa live-check sau sửa).
 * Mẫu số con: bề mặt trọn focus-return chu kỳ lưu/tải-lại
 * 0/4 -> 4/4 (16/16 instance).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const userRel = () => read('src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx');
const staffRel = () => read('src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx');
const perm = () => read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx');
const roleUsers = () => read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');

describe.each([
  ['UserRelations', userRel, 'user-relation'],
  ['StaffRelations', staffRel, 'staff-relation'],
] as const)('dot-2823 X-21 %s: Lưu/Tải lại trả focus', (_name, load, prefix) => {
  it('pending {gốc,kề,panel} + armed theo saving||loading, chỉ trả khi BODY', () => {
    const src = load();
    expect(src).toContain(
      'const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)',
    );
    expect(src).toContain('const pendingFocusArmedRef = useRef(false)');
    const start = src.indexOf('// dot-2823');
    expect(start).toBeGreaterThan(-1);
    const fx = src.slice(start, src.indexOf('}, [saving, state.kind]);', start));
    expect(fx).toContain("const busy = saving || state.kind === 'loading'");
    expect(fx).toContain('pendingFocusArmedRef.current = true');
    expect(fx).toContain('document.activeElement === document.body');
    expect(fx).toContain('!origin.disabled');
    expect(fx).toContain('!fallback.disabled');
  });

  it('pending ghi sau confirm khi lưu, ghi khi Tải lại; nút id/aria-controls, panel aria-busy', () => {
    const src = load();
    const confirmIdx = src.indexOf('needsClearConfirm(state.initial, selected)');
    const pendingSaveIdx = src.indexOf(
      `pendingFocusRef.current = { id: \`${prefix}-\${kind}-save-btn\``,
    );
    const setSavingIdx = src.indexOf('setSaving(true);', confirmIdx);
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(pendingSaveIdx).toBeGreaterThan(confirmIdx);
    expect(pendingSaveIdx).toBeLessThan(setSavingIdx);
    expect(src).toContain(
      `pendingFocusRef.current = { id: \`${prefix}-\${kind}-reload-btn\``,
    );
    expect(src).toContain(`id={\`${prefix}-\${kind}-save-btn\`}`);
    expect(src).toContain(`id={\`${prefix}-\${kind}-reload-btn\`}`);
    expect(src).toContain(`aria-controls={\`${prefix}-\${kind}-panel\`}`);
    expect(src).toContain("aria-busy={saving || state.kind === 'loading'}");
  });
});

describe('dot-2823 X-21 PermissionTreeClient: Lưu/Tải lại trả focus', () => {
  it('pending armed theo saving||loading cây, chỉ trả khi BODY, chuỗi gốc->kề->region', () => {
    const src = perm();
    expect(src).toContain('const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)');
    const start = src.indexOf('// dot-2823');
    expect(start).toBeGreaterThan(-1);
    const fx = src.slice(start, src.indexOf('}, [saving, loadState.status]);', start));
    expect(fx).toContain("const busy = saving || loadState.status === 'loading'");
    expect(fx).toContain('pendingFocusArmedRef.current = true');
    expect(fx).toContain('document.activeElement === document.body');
    expect(fx).toContain('!origin.disabled');
    expect(fx).toContain('!fallback.disabled');
  });

  it('pending ghi sau confirm khi lưu + khi Tải lại; nút id/aria-controls, region aria-busy', () => {
    const src = perm();
    const confirmIdx = src.indexOf('checked.length === 0');
    const pendingSaveIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'permission-save-btn'",
    );
    const setSavingIdx = src.indexOf('setSaving(true);', confirmIdx);
    expect(pendingSaveIdx).toBeGreaterThan(confirmIdx);
    expect(pendingSaveIdx).toBeLessThan(setSavingIdx);
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'permission-reload-btn'",
    );
    expect(src).toContain('id="permission-save-btn"');
    expect(src).toContain('id="permission-reload-btn"');
    expect(src).toContain('aria-controls="permission-tree-region"');
    expect(src).toContain("aria-busy={saving || loadState.status === 'loading'}");
  });
});

describe('dot-2823 X-21 RoleUsersPanel: xác nhận dialog/Tải lại trả focus', () => {
  it('pending armed theo saving||loading, không tiêu khi dialog mở, chỉ trả khi BODY', () => {
    const src = roleUsers();
    expect(src).toContain('const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)');
    const start = src.indexOf('// dot-2823');
    expect(start).toBeGreaterThan(-1);
    const fx = src.slice(start, src.indexOf('}, [saving, state.kind, dialogOpen]);', start));
    expect(fx).toContain("const busy = saving || state.kind === 'loading'");
    expect(fx).toContain('if (dialogOpen) return;');
    expect(fx).toContain('pendingFocusArmedRef.current = true');
    expect(fx).toContain('document.activeElement === document.body');
    expect(fx).toContain('!origin.disabled');
    expect(fx).toContain('!fallback.disabled');
  });

  it('pending ghi sau confirm khi xác nhận + khi Tải lại; nút id/aria-controls, panel aria-busy', () => {
    const src = roleUsers();
    const confirmIdx = src.indexOf('needsClearRoleUsersConfirm(state.initial, checkedKeys)');
    const pendingSaveIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'role-users-open-selector-btn'",
    );
    const setSavingIdx = src.indexOf('setSaving(true);', confirmIdx);
    expect(pendingSaveIdx).toBeGreaterThan(confirmIdx);
    expect(pendingSaveIdx).toBeLessThan(setSavingIdx);
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'role-users-reload-btn'",
    );
    expect(src).toContain('id="role-users-open-selector-btn"');
    expect(src).toContain('id="role-users-reload-btn"');
    expect(src).toContain('aria-controls="role-users-panel"');
    expect(src).toContain("aria-busy={saving || state.kind === 'loading'}");
  });
});
