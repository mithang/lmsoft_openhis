import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-226: mode gán/gỡ vai trò — trống=gán nên không được required. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-226 Sett mode vai-tro', () => {
  it('mode là select trống=Gán/remove=Gỡ, không required', () => {
    const t = read('src/app/vai-tro/page.tsx');
    expect(t).toContain("name: 'mode', label: 'Chế độ', type: 'select'");
    expect(t).toContain("{ value: '', label: 'Gán vai trò' }");
    expect(t).toContain("{ value: 'remove', label: 'Gỡ vai trò' }");
    expect(t).not.toContain("name: 'mode', label: 'Chế độ (trống=gán, remove=gỡ)' , required: true");
  });
});
