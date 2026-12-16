import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: trường select cố định theo form gốc PDS (fyfs/shzt/zfxz/ybbz/jzlx/jybz/typelevel). */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 trường select PDS', () => {
  it('fyfs cấp phát khoa là select EnumFyfs 11/5/12/13 bắt buộc', () => {
    const t = read('src/app/cap-phat-khoa/page.tsx');
    expect(t).toContain("name: 'fyfs', label: 'Cách phát thuốc', type: 'select', required: true");
    for (const v of ['11', '5', '12', '13']) expect(t).toContain(`value: '${v}'`);
  });

  it('shzt duyệt chứng từ là select 1/2/3 bắt buộc', () => {
    const t = read('src/app/chung-tu-nhap-xuat/page.tsx');
    expect(t).toContain("name: 'shzt', label: 'Kết quả duyệt', type: 'select', required: true");
    for (const v of ['1', '2', '3']) expect(t).toContain(`value: '${v}'`);
  });

  it('SysMedicine zfxz/ybbz/jzlx/jybz là select enum gốc bắt buộc', () => {
    const t = read('src/app/danh-muc-he-thong/page.tsx');
    expect(t).toContain("name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true");
    for (const v of ['1', '4', '5', '6']) expect(t).toContain(`value: '${v}'`);
    expect(t).toContain("name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true");
    expect(t).toContain("name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true");
    expect(t).toContain("name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true");
  });

  it('typelevel kháng sinh là select cấp 1/2 bắt buộc', () => {
    const t = read('src/app/khang-sinh/page.tsx');
    expect(t).toContain("name: 'typelevel', label: 'Cấp phân loại', type: 'select', required: true");
    expect(t).toContain("{ value: '1', label: 'Phân loại cấp 1' }");
    expect(t).toContain("{ value: '2', label: 'Phân loại cấp 2' }");
  });
});
