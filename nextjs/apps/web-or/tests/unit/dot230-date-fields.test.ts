import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-230: trường ngày/giờ đúng type/default gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-230 trường ngày/giờ', () => {
  it('config ngày/giờ đã sửa', () => {
    expect(read("src/app/lich-mo/Client.tsx")).toContain("{name:'ksrq',label:'T\u1eeb ng\u00e0y',type:'date'}");
    expect(read("src/components/OrParity.tsx")).toContain("'date' | 'datetime-local'");
  });
});
