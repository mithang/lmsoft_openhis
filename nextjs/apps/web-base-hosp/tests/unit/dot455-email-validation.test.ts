import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-455: validate định dạng Email ở Base (Organize/Staff).
 * Gốc .NET: Email là text tự do, không bắt buộc, SubmitForm không kiểm
 * định dạng; regex email duy nhất của hệ gốc là checkEamil (cho MsEmail,
 * đoạn gọi ở client đã comment). Vì vậy bản ghi cũ có thể chứa email sai
 * định dạng — chỉ chặn khi giá trị khác rỗng VÀ đã thay đổi so với giá
 * trị nạp lúc mở form, để sửa trường khác không bị khóa bởi email cũ. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const client = read('src/components/BaseCrudClient.tsx');

describe('dot-455 email format validation', () => {
  it('regex đúng checkEamil gốc và phân loại đúng mẫu', () => {
    const m = client.match(/const EMAIL_RE = \/(.+)\//);
    expect(m).not.toBeNull();
    const re = new RegExp(m![1]);
    expect(client).toContain(String.raw`const EMAIL_RE = /^\w+([-+.]\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$/;`);
    for (const ok of ['a@b.com', 'nguyen.van+a@benh-vien.vn', 'a_b@sub.domain.co']) {
      expect(re.test(ok), ok).toBe(true);
    }
    for (const bad of ['khong-phai-email', 'a@b', 'a b@c.com', '@b.com', 'a@.com', 'a@b.']) {
      expect(re.test(bad), bad).toBe(false);
    }
  });

  it('chỉ chặn email mới/thay đổi khác rỗng, lỗi tiếng Việt, không khóa bản ghi cũ', () => {
    // Snapshot giá trị nạp lúc mở form (thêm mới + sửa).
    expect(client).toContain('const [initialForm, setInitialForm]');
    expect(client.match(/setInitialForm\(init\)/g)).toHaveLength(2);
    // Rỗng được phép; giá trị cũ chưa sửa (kể cả sai định dạng) không bị chặn.
    expect(client).toContain(
      "f.type === 'email' && v !== '' && v !== (initialForm[f.name] ?? '').trim() && !EMAIL_RE.test(v)",
    );
    expect(client).toContain('chưa đúng định dạng email');
    // Payload hợp lệ giữ nguyên đường cũ: vẫn gán entity[f.name] = value.
    expect(client).toContain('entity[f.submitAsEntity ?? f.name] = value;'); // dot-1994: dot-1726 submitAsEntity
  });

  it('các form có Email khai type email, không bắt buộc', () => {
    expect(read('src/app/to-chuc/page.tsx')).toContain("{ name: 'Email', label: 'Email', type: 'email' }");
    expect(read('src/app/to-chuc/nhan-vien/page.tsx')).toContain("{ name: 'Email', label: 'Email', type: 'email' }");
    // dot-2417: chon-co-so bo CRUD Organize trung, Email chi o to-chuc.
    expect(read('src/app/chon-co-so/page.tsx')).not.toContain('BaseCrudClient');
  });
});
