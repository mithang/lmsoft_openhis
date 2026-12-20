declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
};
declare const __dirname: string;

const fs = require('fs');

// dot-2061 (verify57): 'Đang làm mới...' -> 'Đang làm mới…' (residual verify55/56).
describe('dot-2061 partial fix22 mobile ellipsis', () => {
  it('hàng đợi dùng …', () => {
    const src = fs.readFileSync(`${__dirname}/../../../app/(tabs)/hang-doi.tsx`, 'utf8');
    expect(src).toContain('Đang làm mới…');
    expect(src).not.toContain('Đang làm mới...');
  });
});
