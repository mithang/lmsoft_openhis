import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 100 S2 web-base-web — UI mẫu 3 trong src/app +
 * src/components: thanh trên #003087, menu ngang không
 * sidebar, trắng trong nghiêm túc, một xanh duy nhất, nội
 * dung full màn hình không gom giữa, không gradient/nhiều
 * màu, tiếng Việt có dấu đầy đủ. Quy trình: Planning →
 * Review → Development → Testing → Review → Publishing
 * (chỉ commit branch, không merge/push; Publishing thuộc
 * parent).
 *
 * Planning/Review (quét nền f344af86e, src/app +
 * src/components ngoài Shell/globals): bảng màu một xanh
 * #003087 (đỏ chỉ lỗi/khóa/phá hủy), không gradient, không
 * chữ dưới 14px, không max-w gom giữa, nút chính một họ
 * font-semibold (vòng 99) đã sạch. Khuyết thật còn sót ở
 * dấu * trường bắt buộc: mọi biểu mẫu có trường bắt buộc
 * trong cổng đều đánh dấu bằng sao xanh đậm font-bold
 * text-[#003087] (BaseCrudClient nhãn trường + dòng giải
 * thích "Trường có dấu * là bắt buộc.", BaseDot160Tools
 * mã hạng mục/cột xuất) — riêng biểu mẫu đổi mật khẩu hai
 * sao "Mật khẩu mới *"/"Xác nhận mật khẩu mới *" không
 * class, thừa hưởng mực tối của nhãn nên chìm hẳn, và biểu
 * mẫu không có dòng nào giải thích dấu * nghĩa là bắt
 * buộc (gợi ý chỉ nói độ dài/ký tự mật khẩu). Người dùng
 * chuyển từ biểu mẫu CRUD sang đổi mật khẩu mất điểm xanh
 * duy nhất chỉ trường bắt buộc đúng chỗ cần phân biệt với
 * ô Tài khoản chỉ đọc ngay trên.
 * Senior tự duyệt: hai sao đổi mật khẩu về đúng họ sao
 * bắt buộc toàn cổng (font-bold text-[#003087], giữ
 * aria-hidden và khoảng trắng trước sao như nhãn trường
 * BaseCrudClient) và thêm dòng giải thích sao như biểu
 * mẫu CRUD, mực phụ #42525E của chính tệp (gợi ý cùng
 * biểu mẫu), đặt đầu biểu mẫu trước ô Tài khoản. Giữ
 * nguyên nhãn tiếng Việt có dấu, required/aria-required,
 * aria-describedby, id/htmlFor và mọi logic gửi/đổi mật
 * khẩu. Residual ghi rõ: biểu mẫu đăng nhập hai trường
 * đều bắt buộc nên không đánh sao (không có trường tùy
 * chọn để phân biệt, ngoài phạm vi này). Chưa kiểm trình
 * duyệt trong slice — web-checker xác nhận sau hợp nhất.
 */
function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'api' ? [] : tsxFiles(path);
    return name.endsWith('.tsx') ? [path] : [];
  });
}

const root = process.cwd();
const changePassword = readFileSync(
  join(root, 'src/app/doi-mat-khau/ChangePasswordClient.tsx'),
  'utf8',
);

// Mọi sao bắt buộc hiển thị trong cổng: span aria-hidden
// chứa đúng "*" hoặc " *".
const requiredStars = [
  ...tsxFiles(join(root, 'src/app')),
  ...tsxFiles(join(root, 'src/components')),
].flatMap((path) => {
  const src = readFileSync(path, 'utf8');
  return [...src.matchAll(/<span aria-hidden="true"([^>]*)> ?\*<\/span>/g)].map(
    (m) => ({ path: path.slice(root.length + 1), attrs: m[1] }),
  );
});

describe('vòng 100 S2 — dấu * bắt buộc đổi mật khẩu một họ sao xanh đậm mẫu 3', () => {
  it('quét đủ họ sao bắt buộc và không sao nào thiếu lớp xanh đậm', () => {
    expect(requiredStars.length).toBeGreaterThanOrEqual(7);
    for (const star of requiredStars) {
      expect(star.attrs, star.path).toContain(
        'className="font-bold text-[#003087]"',
      );
    }
  });

  it('hai nhãn mật khẩu mới/xác nhận mang sao xanh đậm, giữ aria-hidden', () => {
    expect(changePassword).toContain(
      'Mật khẩu mới<span aria-hidden="true" className="font-bold text-[#003087]"> *</span>',
    );
    expect(changePassword).toContain(
      'Xác nhận mật khẩu mới<span aria-hidden="true" className="font-bold text-[#003087]"> *</span>',
    );
    expect(changePassword).not.toContain('<span aria-hidden="true"> *</span>');
  });

  it('biểu mẫu có dòng giải thích sao như biểu mẫu CRUD, trước ô Tài khoản', () => {
    const legend =
      'Trường có dấu <span aria-hidden="true" className="font-bold text-[#003087]">*</span> là bắt buộc.';
    expect(changePassword).toContain(legend);
    expect(changePassword).toContain(
      '<p className="text-sm text-[#42525E]">',
    );
    expect(changePassword.indexOf(legend)).toBeLessThan(
      changePassword.indexOf('htmlFor="change-password-account"'),
    );
  });

  it('giữ nguyên required/aria-required và gợi ý tiếng Việt có dấu', () => {
    expect(changePassword.match(/aria-required="true"/g)).toHaveLength(2);
    expect(changePassword).toContain('Mật khẩu mới 6-16 ký tự');
    expect(changePassword).toContain('aria-label="Biểu mẫu đổi mật khẩu cá nhân"');
  });
});
