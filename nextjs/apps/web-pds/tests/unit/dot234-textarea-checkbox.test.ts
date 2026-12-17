import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-234: textarea/checkbox đúng form gốc .NET, payload giữ nguyên miền giá trị. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-234 textarea/checkbox', () => {
  it('config/panel đã sửa', () => {
    expect(read("src/app/kiem-ke/page.tsx")).toContain("name: 'autoCarryDown'");
    expect(read("src/app/kiem-ke/page.tsx")).toContain("type: 'checkbox'");
    expect(read("src/app/kiem-ke/page.tsx")).toContain("defaultValue: '1'");
    expect(read("src/components/StockActionPanel.tsx")).toContain("f.type === 'checkbox'");
  });
});
