import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 68 — S2 UI mẫu 3 (trắng, một xanh #003087, không
 * gradient/màu mè), nền c98efe757. Residual còn lại sau vòng
 * 60–67 (nameLabel/gạch trần đã phủ ô bảng các component):
 * - Ô mã định danh dựng động chưa tắt tự sửa mobile: ManageBrowse
 *   render input theo BrowseField cho 5 trang tra cứu theo số
 *   nhập viện/mã khám (jzh/zyh) chỉ có autoComplete="off" — bàn
 *   phím mobile tự viết hoa/tự sửa/chấm chính tả mã; TinNhanClient
 *   lưới trường động cũng vậy với jzh (Số nhập viện) và ch (Số
 *   giường). Nay BrowseField/trường TinNhan có cờ code, ô code
 *   gắn autoCapitalize="none"/autoCorrect="off"/spellCheck={false}
 *   như ô mã trực tiếp vòng trước; ô tên/ngày giữ nguyên.
 * - UsersClient: userDisplayName qua text() giữ đệm khoảng trắng
 *   hai đầu (cột char) nên aria-label liên kết dòng ghép tên đệm;
 *   nhãn khoa trong option lọc và dòng tóm tắt "khoa …" cũng hiện
 *   tên khoa đệm nguyên văn (lib giữ đệm để sắp xếp). Nay trim khi
 *   hiển thị/ghép nhãn, rỗng vẫn "Chưa có tên"; ô Tài khoản giữ
 *   hiển thị gốc theo dot-1940, không đổi API/logic lọc.
 * Đã rà và không sửa: UserSelectorClient/UserDetailClient/
 * thong-tin-ca-nhan — lib user-selector/user-roles đã trim
 * tên/mã và chặn rỗng trước khi tới UI.
 * Assertion cũ cần parent cập nhật: test ghim thân userDisplayName
 * dạng `return name === '—' ? 'Chưa có tên' : name;`, option khoa
 * `{d.name} ({d.code})`, deptLabel `${found.name} (${found.code})`,
 * khai báo trường jzh/zyh trong 5 trang ManageBrowse và lưới
 * trường TinNhan không có cờ code, input động ManageBrowse/
 * TinNhan không có bộ ba autoCapitalize/autoCorrect/spellCheck.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const browse = read('src/components/ManageBrowse.tsx');
const tin = read('src/components/TinNhanClient.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');

describe('MRQC r68 S2 — ô mã động tắt tự sửa mobile, nhãn người dùng hết đệm', () => {
  it('ManageBrowse: BrowseField có cờ code, input code gắn bộ ba tắt tự sửa', () => {
    expect(browse).toContain('code?: boolean;');
    expect(browse).toContain('autoCapitalize={f.code ? \'none\' : undefined}');
    expect(browse).toContain('autoCorrect={f.code ? \'off\' : undefined}');
    expect(browse).toContain('spellCheck={f.code ? false : undefined}');
  });

  it('5 trang tra cứu theo số nhập viện/mã khám khai code: true', () => {
    expect(read('src/app/can-lam-sang/page.tsx')).toContain(
      "{ name: 'jzh', label: 'Số nhập viện / mã khám', placeholder: 'Ví dụ: 01000', code: true }",
    );
    for (const p of [
      'src/app/cay-benh-an/page.tsx',
      'src/app/chan-doan/page.tsx',
      'src/app/ho-so/xem-truoc/page.tsx',
      'src/app/y-lenh/page.tsx',
    ]) {
      expect(read(p)).toMatch(/name: 'zyh',\s*\n\s*label: 'Số nhập viện',\s*\n\s*code: true,/);
    }
  });

  it('TinNhan: jzh/ch là ô code, input động gắn bộ ba; ô tên giữ tự sửa', () => {
    expect(tin).toContain("{ name: 'jzh', label: 'Số nhập viện', code: true }");
    expect(tin).toContain("{ name: 'ch', label: 'Số giường', code: true }");
    expect(tin).toContain("{ name: 'xm', label: 'Họ tên bệnh nhân' }");
    expect(tin).toContain('autoCapitalize={f.code ? \'none\' : undefined}');
    expect(tin).toContain('autoCorrect={f.code ? \'off\' : undefined}');
    expect(tin).toContain('spellCheck={f.code ? false : undefined}');
  });

  it('UsersClient: tên trong aria-label trim, rỗng vẫn Chưa có tên', () => {
    expect(users).toContain("return name === '—' ? 'Chưa có tên' : name.trim();");
    expect(users).not.toContain("return name === '—' ? 'Chưa có tên' : name;");
  });

  it('UsersClient: nhãn khoa option/tóm tắt trim tên, mã giữ nguyên', () => {
    expect(users).toContain('{d.name.trim()} ({d.code})');
    expect(users).not.toContain('{d.name} ({d.code})');
    expect(users).toContain('`${found.name.trim()} (${found.code})`');
    expect(users).not.toContain('`${found.name} (${found.code})`');
  });
});
