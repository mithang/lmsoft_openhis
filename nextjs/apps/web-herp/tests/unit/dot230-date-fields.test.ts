import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-230: trường ngày/giờ đúng type/default gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-230 trường ngày/giờ', () => {
  it('config ngày/giờ đã sửa', () => {
    // dot-1440: jzsj select CarryLsjzDate thay nhập tay datetime.
    expect(read("src/app/kho/ket-chuyen/page.tsx")).toContain("optionsAction: 'CarryLsjzDate'");
    expect(read("src/app/kho/ket-chuyen/page.tsx")).not.toContain("placeholder: 'yyyy-MM-dd HH:mm:ss'");
  });
});
