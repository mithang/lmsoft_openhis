import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc OR', () => {
  it('đơn mổ/sắp xếp/sau mổ có trường bắt buộc gốc', () => {
    expect(read('src/app/lich-mo/dang-ky/Client.tsx')).toContain("name:'isgl'");
    expect(read('src/app/sap-xep/Client.tsx')).toContain("name:'ysgh'");
    expect(read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx')).toContain("name:'isjun'");
  });
});
