import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-230: trường ngày/giờ đúng type/default gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-230 trường ngày/giờ', () => {
  it('config ngày/giờ đã sửa', () => {
    // dot-1990: dot-1927 label zxsj đúng formTitle gốc 'Thời gian thực hiện'.
    expect(read("src/app/duyet-gia/page.tsx")).toContain("name: 'zxsj', label: 'Th\u1eddi gian th\u1ef1c hi\u1ec7n', type: 'date', required: true, defaultValue: tomorrow");
  });
});
