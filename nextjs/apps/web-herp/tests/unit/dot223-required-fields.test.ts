import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc Herp', () => {
  it('giấy phép/vật tư có cờ required gốc', () => {
    expect(read('src/app/nha-cung-cap/giay-phep/page.tsx')).toContain("name: 'licenceNo'");
    expect(read('src/app/vat-tu/page.tsx')).toContain("name: 'minUnit'");
    expect(read('src/app/vat-tu/phuong-thuc/page.tsx')).toContain("name: 'crkbz'");
  });
});
