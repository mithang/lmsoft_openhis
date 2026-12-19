import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-1413 — bổ sung EnName cho MenuWrite theo gốc .NET SSO
 * (residual parity gap dot-1401).
 * Gốc: HIS.SSO/Areas/SysManage/Views/SysModule/Form.cshtml có input
 * id/name="EnName", nhãn "menu tiếng Anh:", KHÔNG class required
 * (Name/Target mới required); preload GetFormJson -> formSerialize(data);
 * AcceptClick gửi formSerialize() (gồm EnName) tới SubmitForm.
 * Backend nhận thật: SysModuleEntity.EnName [StringLength(50)] nullable,
 * SysModuleVO.EnName, MenuAddRequest : SysModuleVO,
 * SsoAdminController.GetMenuFormJson trả SysModuleEntity,
 * SubmitMenuForm nhận MenuSubmitQuery.module : SysModuleVO.
 * Trước dot này Next không preload/gửi EnName -> sửa menu gửi
 * EnName=null, nguy cơ xóa tên tiếng Anh đã có.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const menu = readFileSync(
  join(appRoot, 'src/app/quan-tri/menu/MenuWriteClient.tsx'), 'utf8',
);

describe('dot1413 MenuWrite EnName theo gốc SysModule/Form', () => {
  it('form state có enName, mặc định trống (menu mới)', () => {
    expect(menu).toContain('name: string; enName: string;');
    expect(menu).toContain("name: '', enName: '',");
  });

  it('preload GetMenuFormJson nạp enName cả camelCase lẫn PascalCase', () => {
    expect(menu).toContain("'GetMenuFormJson', { keyValue: loadId.trim() }");
    expect(menu).toContain("enName: pick('enName', 'EnName')");
  });

  it('payload SubmitMenuForm gửi EnName trong module (trống -> null như các trường tùy chọn khác)', () => {
    const payload = menu.slice(menu.indexOf("'SubmitMenuForm'"));
    expect(payload).toContain('EnName: form.enName || null');
    // EnName nằm trong module, cạnh Name như thứ tự gốc Name -> EnName
    expect(payload.indexOf('Name: form.name')).toBeLessThan(payload.indexOf('EnName: form.enName'));
    expect(payload.indexOf('EnName: form.enName')).toBeLessThan(payload.indexOf('Code: form.code'));
  });

  it('field hiển thị: nhãn gốc "Menu tiếng Anh", không required, maxLength 50 theo entity', () => {
    expect(menu).toContain('Menu tiếng Anh (EnName)');
    // dot-1442: [^>]* cắt cụt tại '>' của '=>' trong onChange nên assert
    // set('enName', ...) tự hỏng dù production đúng; khớp tới '/>' đóng input.
    const field = menu.match(/<input data-testid="menu-enname"[\s\S]*?\/>/)?.[0] ?? '';
    expect(field).not.toBe('');
    expect(field).toContain('maxLength={50}');
    expect(field).toContain('value={form.enName}');
    expect(field).toContain("set('enName', e.target.value)");
    expect(field).not.toContain('required');
  });

  it('không chặn lưu khi EnName trống (chỉ Name/Target bắt buộc như gốc)', () => {
    expect(menu).not.toContain('form.enName.trim()');
    expect(menu).toContain("if (!form.name.trim())");
    expect(menu).toContain("if (!form.target.trim())");
  });
});
