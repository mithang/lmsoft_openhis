import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 97 slice S3 web-base-web — đóng residual vòng 96:
 * ứng dụng chưa đặt tên trùng trong ô chọn ứng dụng của
 * AppOrgAuthClient.
 *
 * Planning: parser parseApplicationOptions chỉ chặn trùng
 * id; Name rỗng thành '(chưa đặt tên)' vẫn qua, nên nhiều
 * ứng dụng chưa đặt tên cùng tồn tại hợp lệ (id GUID thô
 * không hiện). Nhưng ô chọn chỉ hiện tên + '(đã tắt)' nên
 * các mục chưa đặt tên giống hệt nhau, và appName dùng
 * trong tên truy cập ô tích cơ sở/nút Lưu/Ủy quyền tất
 * cả/Hủy tất cả cũng chỉ là '(chưa đặt tên)' — trình đọc
 * màn hình lẫn người nhìn đều không phân biệt được đang
 * ủy quyền cơ sở cho ứng dụng nào, dễ cấp quyền nhầm ứng
 * dụng (thao tác ghi thật).
 * Review: không bịa tên, không hiện id GUID — phân biệt
 * bằng vị trí dòng trong danh sách ứng dụng gốc như vòng
 * 94/95/96. Ứng dụng có tên giữ nguyên chữ hiện/nhãn cũ;
 * trùng tên thật là residual ghi nhận. Nhãn hiển thị dùng
 * chung một helper cho cả mục chọn lẫn appName để hai nơi
 * không lệch nhau.
 * Development: test đỏ trước, chỉ AppOrgAuthClient.
 * Testing: targeted vòng 97 + hồi quy a11y liên quan.
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn
 * hình thật (BLOCKED trong VM: không có NVDA/VoiceOver/
 * Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const client = read('src/components/AppOrgAuthClient.tsx');
const lib = read('src/lib/app-org-auth.ts');

describe('vòng 97 S3 — ứng dụng chưa đặt tên phân biệt được khi ủy quyền cơ sở', () => {
  it('parser cho phép nhiều ứng dụng tên rỗng (nền của khuyết)', () => {
    expect(lib).toContain(
      "out.push({ id, name: name ?? '(chưa đặt tên)', host, zt });",
    );
    expect(lib).toContain('if (seen.has(identityKey(id))) return null;');
  });

  it('mục chọn ứng dụng chưa đặt tên kèm vị trí dòng gốc', () => {
    expect(client).toContain('function appOptionLabel(app: AppOption, index: number): string {');
    expect(client).toContain(
      "return app.name === '(chưa đặt tên)'\n    ? `(chưa đặt tên) — dòng ${index + 1} trong danh sách ứng dụng`\n    : app.name;",
    );
    expect(client).toContain('{apps.map((a, index) => (');
    expect(client).toContain('{appOptionLabel(a, index)}');
    expect(client).not.toContain('{a.name}');
  });

  it('appName trong nhãn ô tích/nút hành động dùng cùng nhãn phân biệt', () => {
    expect(client).toContain(
      'const appIndex = apps?.findIndex((a) => a.id === appId) ?? -1;',
    );
    expect(client).toContain(
      'const appName =\n    appIndex >= 0 && apps ? appOptionLabel(apps[appIndex], appIndex) : \'\';',
    );
    expect(client).not.toContain(
      "const appName = apps?.find((a) => a.id === appId)?.name ?? '';",
    );
  });

  it('giữ nguyên giá trị/khóa theo id, hậu tố đã tắt và đích chạm 44px', () => {
    expect(client).toContain('<option key={a.id} value={a.id}>');
    expect(client).toContain("{a.zt === '0' ? ' (đã tắt)' : ''}");
    expect(client).toContain('data-testid="app-org-auth-app"');
    expect(client).toContain('min-h-[44px]');
  });
});
