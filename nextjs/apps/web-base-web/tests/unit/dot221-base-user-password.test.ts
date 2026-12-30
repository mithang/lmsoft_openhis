import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-221: tạo người dùng phải có mật khẩu ban đầu như form gốc .NET
 * (User/Form.cshtml required; sửa hiện ****** disabled). Backend
 * User_SubmitForm đọc logOnEntity.UserPassword, sửa bỏ qua mật khẩu. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-221 mật khẩu ban đầu tạo người dùng Base', () => {
  it('trang người dùng khai UserPassword password/required/createOnly/submitAs', () => {
    const t = read('src/app/quan-tri/nguoi-dung/page.tsx');
    expect(t).toContain("name: 'UserPassword'");
    expect(t).toContain("type: 'password'");
    expect(t).toContain('createOnly: true');
    expect(t).toContain("submitAs: 'logOnEntity.UserPassword'");
  });

  it('client gửi lồng ngoài entity, sửa không gửi, không hiện cột mật khẩu', () => {
    const c = read('src/components/BaseCrudClient.tsx');
    expect(c).toContain('if (f.createOnly && editingId) continue;');
    expect(c).toContain('...nested,');
    expect(c).toContain("!f.createOnly && f.type !== 'password'");
    // Vòng 34 S3: ô mật khẩu readOnly + aria-disabled (tới được bằng Tab), vẫn mặt nạ/không gửi.
    expect(c).toContain('value="******" readOnly aria-disabled="true"');
    // dot-1995: thêm nhánh email autoComplete, password vẫn new-password.
    expect(c).toContain("autoComplete={f.type === 'password' ? 'new-password' : f.type === 'email' ? 'email' : undefined}");
  });
});
