import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-220: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-220 trường bắt buộc form Base', () => {
  it('khoa có mzzybz; thuốc có đủ trường bắt buộc gốc', () => {
    expect(read('src/app/du-lieu-co-ban/khoa/page.tsx')).toContain("name: 'mzzybz'");
    const t = read('src/app/danh-muc-thuoc/page.tsx');
    for (const f of ['dlCode', 'ypgg', 'jxmc', 'jldw', 'jl', 'ybbz', 'zfxz', 'zycldw', 'mzcldw']) {
      expect(t).toContain(`name: '${f}'`);
    }
  });

  it('hạng mục thu phí có mzzybz/ssdj/ybbz; cách dùng thuốc giữ yplx bắt buộc', () => {
    const fee = read('src/app/danh-muc-thu-phi/page.tsx');
    for (const f of ['mzzybz', 'ssdj', 'ybbz']) expect(fee).toContain(`name: '${f}'`);
    expect(read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx')).toContain("name: 'yplx'");
  });
});
