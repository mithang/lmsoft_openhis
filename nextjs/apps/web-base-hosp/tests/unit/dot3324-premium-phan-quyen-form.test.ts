import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3324 PREMIUM form Phân quyền vai trò (senior tự approve):
 * form trần -> 2 thẻ bước (chọn vai trò -> gán quyền), chú giải
 * trạng thái tích (đã gán/gán một phần/chưa gán), checkbox/dòng
 * rõ trạng thái, thanh hành động dính đáy với Hủy thay đổi thật
 * (khôi phục cây đã tải, không gọi API) + Lưu nổi bật + chỉ báo
 * thay đổi chưa lưu. CSS phạm vi .pq-* riêng route phan-quyen.
 * Giữ nguyên id/testid/aria/API/validate/fail-closed, tiếng
 * Việt có dấu, không nút giả, không sửa globals.css/Shell/vai-tro.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const client = read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx');
const css = read('src/app/to-chuc/phan-quyen/phan-quyen-premium.css');

describe('dot-3324 premium form phân quyền — trình bày', () => {
  it('2 thẻ bước + tóm tắt vai trò + chú giải trạng thái tích', () => {
    expect(client).toContain("import './phan-quyen-premium.css';");
    expect(client).toContain('className="pq-form"');
    expect(client).toContain('aria-labelledby="permission-step1-title"');
    expect(client).toContain('id="permission-step1-title"');
    expect(client).toContain('Chọn vai trò');
    expect(client).toContain('aria-labelledby="permission-step2-title"');
    expect(client).toContain('id="permission-step2-title"');
    expect(client).toContain('Gán quyền chức năng');
    expect(client).toContain('Vai trò đang phân quyền');
    expect(client).toContain('Chưa chọn vai trò');
    expect(client).toContain('aria-label="Chú giải trạng thái tích quyền"');
    expect(client).toContain('Đã gán quyền');
    expect(client).toContain('Nhóm gán một phần (chưa tích hết quyền con)');
    expect(client).toContain('Chưa gán quyền');
    expect(client).toContain('pq-swatch-on');
    expect(client).toContain('pq-swatch-partial');
    expect(client).toContain('pq-swatch-off');
  });

  it('thanh hành động dính đáy: Hủy thay đổi thật + Lưu nổi bật + chỉ báo chưa lưu', () => {
    expect(client).toContain('className="pq-actions"');
    expect(client).toContain('id="permission-cancel-btn"');
    expect(client).toContain('onClick={cancelChanges}');
    expect(client).toContain('Hủy thay đổi');
    expect(client).toContain('setChecked(initialChecked);');
    expect(client).toContain('Đã hủy các thay đổi chưa lưu, cây quyền trở về trạng thái đã tải.');
    expect(client).toContain('id="permission-save-btn"');
    expect(client).toContain('className="pq-btn-save"');
    expect(client).toContain('Có thay đổi chưa lưu');
    expect(client).toContain('Chưa có thay đổi');
    expect(css).toContain('.pq-actions {');
    expect(css).toContain('position: sticky');
    expect(css).toContain('.pq-btn-save {');
    expect(css).toContain('.pq-btn-cancel {');
  });

  it('CSS phạm vi .pq-* riêng route, checkbox/dòng rõ trạng thái, responsive + a11y', () => {
    expect(css).not.toMatch(/^main\s/m);
    expect(css).not.toMatch(/^body\s/m);
    expect(css).not.toContain('.tc5-');
    const open = (css.match(/\{/g) ?? []).length;
    const close = (css.match(/\}/g) ?? []).length;
    expect(open).toBe(close);
    expect(open).toBeGreaterThan(40);
    expect(css).toContain('.pq-card::before');
    expect(css).toContain('.pq-tree [data-permission-check]');
    expect(css).toContain('accent-color: #003087');
    expect(css).toContain('[data-permission-check]:checked');
    expect(css).toContain('[data-permission-check]:indeterminate');
    expect(css).toContain('@media (max-width: 639px)');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('@media print');
  });
});

describe('dot-3324 giữ nguyên hợp đồng phân quyền', () => {
  it('id/testid/aria/handler/validate nguyên vẹn', () => {
    for (const needle of [
      'id="permission-role-select"',
      'aria-invalid={roleError}',
      'id="permission-role-error"',
      'data-testid="permission-roles-count"',
      'data-testid="permission-tree-count"',
      'id="permission-tree-region"',
      'id="permission-tree-save-error"',
      'id="permission-tree-panel"',
      'id="permission-reload-btn"',
      'aria-controls="permission-tree-region"',
      'onClick={() => void submit()}',
      'disabled={saving || loadingRoles}',
      'Vui lòng chọn một bản ghi',
      'Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.',
      'Chưa tích quyền nào — lưu sẽ xóa hết quyền của vai trò này. Tiếp tục?',
    ]) {
      expect(client, needle).toContain(needle);
    }
  });

  it('API/contract lưu nguyên vẹn, hủy không gọi API', () => {
    expect(client).toContain("action: 'RoleAuthorize_GetPermissionTree'");
    expect(client).toContain("action: 'Role_GetFormJson'");
    expect(client).toContain("action: 'Role_SubmitForm'");
    expect(client).toContain('buildRoleSubmitPayload(loadState.values, loadState.nodes, checked, roleId)');
    expect(client).toContain("if (loadState.status !== 'loaded')");
    const cancelBody = client.slice(
      client.indexOf('function cancelChanges()'),
      client.indexOf('const treeAnnouncer'),
    );
    expect(cancelBody).not.toContain('fetch(');
    expect(cancelBody).toContain("loadState.status !== 'loaded' || !isDirty");
  });

  it('không emoji, tiếng Việt có dấu trong chữ mới', () => {
    for (const src of [client, css]) {
      expect(src).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    }
    expect(css).toContain('form Phân quyền vai trò');
    expect(client).toContain('Lưu sẽ thay toàn bộ quyền của vai trò');
  });
});
