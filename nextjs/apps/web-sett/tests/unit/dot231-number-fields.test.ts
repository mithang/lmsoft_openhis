import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-231: trường số/tiền đúng type number/min/step theo entity gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-231 trường số/tiền', () => {
  it('config số/tiền đã sửa', () => {
    expect(read("src/components/SettParityPanel.tsx")).toContain("step={f.type === 'number' ? (f.step ?? 'any') : undefined}");
    expect(read("src/app/tai-khoan-benh-nhan/page.tsx")).toContain("{ name: 'zfje', label: 'Số tiền nạp', type: 'number', step: 'any'");
    expect(read("src/app/bao-hiem/page.tsx")).toContain("{ name: 'bxbl', label: 'Tỷ lệ (bxbl)', type: 'number', step: 'any'");
  });
});
