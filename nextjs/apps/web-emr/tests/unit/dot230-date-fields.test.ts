import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-230: trường ngày/giờ đúng type/default gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-230 trường ngày/giờ', () => {
  it('config ngày/giờ đã sửa', () => {
    expect(read("src/components/EmrNursingViews145.tsx")).toContain("<Field label=\"Gi\u1edd (sj)\" type=\"time\"");
  });
});
