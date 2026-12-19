/**
 * dot-441 khóa nhãn hiển thị mobile: màn Tài khoản không hiện nhãn kỹ thuật
 * UserId:/AppId: — dùng Mã người dùng:/Mã ứng dụng: (chỉ chữ hiển thị,
 * giá trị identity giữ nguyên).
 */
declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
};
declare const __dirname: string;

const fs = require('fs');

describe('dot-441 nhãn tài khoản mobile tiếng Việt', () => {
  it('màn Tài khoản dùng nhãn Mã người dùng/Mã ứng dụng', () => {
    const src = fs.readFileSync(`${__dirname}/../../../app/(tabs)/tai-khoan.tsx`, 'utf8');
    expect(src).toContain('Mã người dùng: {identity?.userId');
    expect(src).toContain('Mã ứng dụng: {identity?.appId');
    expect(src).not.toContain('>UserId:');
    expect(src).not.toContain('>AppId:');
  });
});
