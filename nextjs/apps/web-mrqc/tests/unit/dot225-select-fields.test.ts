import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: wtdj select 0-3 và zklx hạng mục 1/2 theo form gốc MRQC. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 select MRQC', () => {
  it('wtdj là select 0 Bình thường..3 Sự cố, mặc định 0', () => {
    const t = read('src/components/TinNhanClient.tsx');
    expect(t).toContain("wtdj: '0'");
    expect(t).toContain("{ value: '0', label: 'Bình thường' }");
    expect(t).toContain("{ value: '3', label: 'Sự cố' }");
  });
  it('zklx hạng mục là select 1 Loại bệnh án/2 Mẫu bệnh án bắt buộc', () => {
    const t = read('src/components/HangMucClient.tsx');
    expect(t).toContain('<option value="1">1 — Loại bệnh án</option>');
    expect(t).toContain('<option value="2">2 — Mẫu bệnh án</option>');
    expect(t).not.toContain('value={form.zklx} onChange={(e) => setForm({ ...form, zklx: e.target.value })} className={inputCls} />');
  });
});
