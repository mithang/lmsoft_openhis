import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc MRQC', () => {
  it('tin QC/hạng mục có required gốc', () => {
    expect(read('src/components/TinNhanClient.tsx')).toContain("name: 'fknr', label: 'Nội dung phản hồi', required: true, type: 'textarea'");
    expect(read('src/components/HangMucClient.tsx')).toContain('required value={form.Bllmbmc}');
  });
});
