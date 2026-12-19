/**
 * dot-441 khóa nhãn hiển thị mobile (UserId:/AppId: không hiện thô).
 * dot-1397 thay thế: ẩn hẳn mã nội bộ khỏi màn Tài khoản.
 */
declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
};
declare const __dirname: string;

const fs = require('fs');

describe('dot-441 nhãn tài khoản mobile tiếng Việt', () => {
  it('màn Tài khoản không hiện nhãn/mã kỹ thuật thô (dot-1397)', () => {
    const src = fs.readFileSync(`${__dirname}/../../../app/(tabs)/tai-khoan.tsx`, 'utf8');
    expect(src).not.toContain('Mã người dùng:');
    expect(src).not.toContain('Mã ứng dụng:');
    expect(src).not.toContain('identity?.userId');
    expect(src).not.toContain('identity?.appId');
    expect(src).not.toContain('>UserId:');
    expect(src).not.toContain('>AppId:');
  });
});
