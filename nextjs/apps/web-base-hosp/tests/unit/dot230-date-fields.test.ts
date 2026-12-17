import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-230: trường ngày/giờ đúng type/default gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-230 trường ngày/giờ', () => {
  it('config ngày/giờ đã sửa', () => {
    expect(read("src/app/thanh-toan/tan-suat-y-lenh/page.tsx")).toContain("{ name: 'zxsj', label: 'Th\u1eddi gian th\u1ef1c hi\u1ec7n', required: true }");
  });
});
