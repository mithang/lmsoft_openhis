import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc CIS', () => {
  it('zxrq bắt buộc; placeholder sinh hiệu/vào khu có trường bắt buộc gốc', () => {
    const t = read('src/lib/cis-write.ts');
    expect(t).toContain("name: 'zxrq', label: 'Ngày thực hiện (zxrq)', type: 'datetime', required: true");
    expect(t).toContain('bedCode');
    expect(t).toContain('\"rq\"');
  });
});
