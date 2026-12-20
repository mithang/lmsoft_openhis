import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2094 (verify89): HangMuc Px int?/Score decimal gốc
// (ZkxmEntityVo) trần int32/7.9e28 như BFF dot-1804 — client chặn
// kèm nhãn thay vì 400 chung. ChamDiem qxs int 0..20 đã đúng spec
// (type=number, hex không vào được, 1e1=10 bằng thật) giữ nguyên.
describe('dot-2094 partial fix49 MRQC HangMuc trần số', () => {
  it('HangMucClient chặn Px vượt int32 + Score vượt decimal', () => {
    const src = read('src/components/HangMucClient.tsx');
    expect(src).toContain('Number(form.Px) > 2147483647');
    expect(src).toContain('Number(form.Score) > 7.9e28');
  });
  it('ChamDiemClient qxs nguyên 0..20 giữ nguyên', () => {
    const src = read('src/components/ChamDiemClient.tsx');
    expect(src).toContain('!Number.isInteger(Number(v)) || Number(v) < 0 || Number(v) > 20');
  });
});
