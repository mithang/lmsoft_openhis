declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
};
declare const __dirname: string;

const fs = require('fs');

// dot-2065 (verify60 residual): endpoint trang chủ mobile '...' -> '…'.
describe('dot-2065 partial fix26 mobile endpoint ellipsis', () => {
  it('endpoint BlockedBanner dùng …', () => {
    const src = fs.readFileSync(`${__dirname}/../../../app/(tabs)/index.tsx`, 'utf8');
    expect(src).toContain('api/sysuser/GetSysUserPage…"');
    expect(src).not.toContain('api/sysuser/GetSysUserPage..."');
  });
});
