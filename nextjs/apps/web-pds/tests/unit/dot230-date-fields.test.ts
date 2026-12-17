import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-230: trường ngày/giờ đúng type/default gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-230 trường ngày/giờ', () => {
  it('config ngày/giờ đã sửa', () => {
    expect(read("src/app/duyet-gia/page.tsx")).toContain("name: 'zxsj', label: 'Th\u1eddi gian hi\u1ec7u l\u1ef1c (zxsj)', type: 'date', required: true, defaultValue: tomorrow");
  });
});
