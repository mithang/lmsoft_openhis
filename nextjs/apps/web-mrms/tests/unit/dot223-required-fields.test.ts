import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc MRMS', () => {
  it('ParityWriteForm chặn required; mapping JBMC/diagCode đúng DTO', () => {
    const t = read('src/components/MrmsParity.tsx');
    expect(t).toContain('required?: boolean');
    expect(t).toContain('JBMC: v.zdmc');
    expect(t).toContain('Code: v.diagCode');
  });
});
