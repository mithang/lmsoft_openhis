/**
 * dot-1397 khóa nhãn/trường kỹ thuật mobile: màn Tài khoản không hiện mã
 * nội bộ (userId/topOrganizeId/appId) hay địa chỉ máy chủ thô, giờ xác minh
 * định dạng vi-VN; "Menu" tiếng Anh -> "Danh mục chức năng".
 * (Thay thế kỳ vọng dot-441 vốn giữ Mã người dùng/Mã ứng dụng hiển thị.)
 */
declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
};
declare const __dirname: string;

const fs = require('fs');
const read = (rel: string) => fs.readFileSync(`${__dirname}/${rel}`, 'utf8');

describe('dot-1397 ẩn trường kỹ thuật + nhãn tiếng Việt mobile', () => {
  it('Tài khoản không render userId/topOrganizeId/appId/URL máy chủ', () => {
    const src = read('../../../app/(tabs)/tai-khoan.tsx');
    expect(src).not.toContain('identity?.userId');
    expect(src).not.toContain('identity?.topOrganizeId');
    expect(src).not.toContain('identity?.appId');
    expect(src).not.toContain('baseApiUrl()');
    expect(src).not.toContain('ssoUrl()');
    expect(src).not.toContain('Mã người dùng:');
    expect(src).not.toContain('Mã ứng dụng:');
    // Consumer thật vẫn còn: tài khoản + giờ xác minh đã định dạng.
    expect(src).toContain("formatTextValue(identity?.account, 'Chưa đăng nhập')");
    expect(src).toContain('formatVerifiedAt(identity?.verifiedAt)');
    expect(src).toContain("toLocaleString('vi-VN')");
  });

  it('probe/blocked dùng Danh mục chức năng, không còn Menu hiển thị', () => {
    for (const rel of ['../connection.ts', '../blocked.ts']) {
      const src = read(rel);
      expect(src).toContain('Danh mục chức năng theo vai trò');
      expect(src).not.toContain("'Menu theo vai trò'");
      expect(src).not.toContain("'Menu hệ thống");
    }
  });
});
