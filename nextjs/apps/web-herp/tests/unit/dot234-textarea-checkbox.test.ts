import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-234: textarea/checkbox đúng form gốc .NET, payload giữ nguyên miền giá trị. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-234 textarea/checkbox', () => {
  it('config/panel đã sửa', () => {
    expect(read("src/app/kho-hang/page.tsx")).toContain("name: 'isDefSyn'");
    expect(read("src/app/vat-tu/page.tsx")).toContain("name: 'sffy'");
    expect(read("src/app/kho/ton-kho/page.tsx")).toContain("name: 'mxyx'");
    expect(read("src/components/HerpViews.tsx")).toContain("uncheckedValue");
  });
});
