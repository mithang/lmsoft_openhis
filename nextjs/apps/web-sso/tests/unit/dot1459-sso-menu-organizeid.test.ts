import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1459 — audit OrganizeId menu + SubmitRoleForm.
 *
 * Gốc .NET:
 * - SysModule/Form.cshtml: OrganizeId là hidden, không required; tạo mới
 *   trống. SysModuleBaseController.SubmitForm: tạo mới + không phải
 *   root/quản trị hệ thống thì ép OrganizeId = tổ chức phiên, root/quản
 *   trị giữ null. SysConfigDmnService lọc menu theo
 *   (OrganizeId == null || OrganizeId == orgId) ⇒ null = menu dùng chung.
 *   Backend sso-admin SubmitMenuForm sao đúng logic này.
 * - SysRole/Form.cshtml: select OrganizeId required (cây tổ chức, sửa thì
 *   disabled, '*' là vai trò dùng chung), NHƯNG SysRoleController.
 *   SubmitForm + sso-admin SubmitRoleForm đều gọi
 *   NewEntity/ModifiedEntity(OrganizeId phiên) ghi đè OrganizeId form
 *   (IEntity.NewEntity/ModifiedEntity gán this.OrganizeId = organizeId).
 *   ⇒ vai trò luôn lưu vào tổ chức phiên; giá trị form không quyết định
 *   nơi lưu. Next.js cũ prefill dòng đầu lưới vai trò + cho sửa tay +
 *   lưới rỗng thì chặn lưu bắt nhập GUID — hiểu nhầm chọn được tổ chức
 *   đích và có thể tưởng đã ghi sang tổ chức khác.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const role = () => read('src/app/quan-tri/vai-tro/RoleClient.tsx');
const menu = () => read('src/app/quan-tri/menu/MenuWriteClient.tsx');

describe('dot-1459 vai trò: tổ chức đích là tổ chức phiên, không lấy dòng đầu lưới', () => {
  it('không prefill OrganizeId từ dòng đầu lưới vai trò', () => {
    expect(role()).not.toContain('roles[0]');
    expect(role()).toContain("organizeId: role?.organizeId ?? ''");
  });

  it('không chặn lưu bắt nhập tay tổ chức khi lưới rỗng', () => {
    expect(role()).not.toContain('Vui lòng nhập Tổ chức');
  });

  it('payload SubmitRoleForm: sửa gửi org hiện tại, tạo mới null (backend ghi đè org phiên)', () => {
    expect(role()).toContain('OrganizeId: selected?.organizeId ?? null');
    expect(role()).not.toContain('OrganizeId: form.organizeId');
  });

  it('ô tổ chức chỉ đọc + note tiếng Việt nói rõ hệ thống tự gán theo phiên', () => {
    const text = role();
    const input = text.slice(text.indexOf('data-testid="role-organize"'));
    expect(input.slice(0, input.indexOf('/>'))).toContain('disabled');
    expect(input.slice(0, input.indexOf('/>'))).toContain('readOnly');
    expect(text).toContain('Vai trò luôn thuộc tổ chức của phiên đăng nhập');
  });
});

describe('dot-1459 menu: OrganizeId null là dùng chung, giữ nguyên + note', () => {
  it('payload giữ OrganizeId đã tải hoặc null, không bịa org', () => {
    expect(menu()).toContain('OrganizeId: form.organizeId || null');
    expect(menu()).toContain("organizeId: pick('organizeId', 'OrganizeId')");
  });

  it('note tiếng Việt giải thích null dùng chung / hệ thống tự gán', () => {
    const text = menu();
    expect(text).toContain('data-testid="menu-organize-note"');
    expect(text).toContain('dùng chung cho mọi tổ chức (OrganizeId trống)');
    expect(text).toContain('Không nhập tay mã tổ chức tại đây');
  });
});
