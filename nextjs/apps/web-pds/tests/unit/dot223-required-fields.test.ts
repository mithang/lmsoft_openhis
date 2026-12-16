import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc PDS', () => {
  it('placeholder chứng từ dùng mx không mxList; SysMedicine đủ trường gốc', () => {
    expect(read('src/app/nhap-kho/page.tsx')).not.toContain('mxList');
    const t = read('src/app/danh-muc-he-thong/page.tsx');
    for (const f of ['jxmc','jldw','jl','lsj','zycldw','mzcldw','jzlx','jybz']) expect(t).toContain(`name: '${f}'`);
  });
});
