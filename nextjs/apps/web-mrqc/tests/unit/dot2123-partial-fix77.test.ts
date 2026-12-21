import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isScorePrecisionLost } from '@/lib/code-match';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2123 (partial-fix77): HangMucClient Score decimal
// (ZkxmEntityVo.cs) chỉ chặn trần 7.9e28 (dot-2094) rồi
// Number(form.Score) — chuỗi dưới trần quá chính xác mất chữ
// số qua double ghi điểm trừ sai lặng lẽ. Id/Px int? cùng
// entity: echo khoảng trắng qua validate trim rồi
// Number(' ')=0 + czlx update giả (mẫu dot-2121).
describe('dot-2123 mrqc HangMuc Score precision + Id/Px whitespace (partial-fix77)', () => {
  it('Score: giá trị thật giữ, mất chính xác double chặn', () => {
    for (const ok of ['0', '5', '2.5', '1.5000', '1e2', '+5', '.5', '5.', ' 5 ', '16800', '123456789.123456']) {
      expect(isScorePrecisionLost(ok), ok).toBe(false);
    }
    for (const bad of [
      '9007199254740993',
      '123456789.123456789',
      '0.12345678901234567890123',
      '79228162514264337593543950335',
      '0x10', 'Infinity', '',
    ]) {
      expect(isScorePrecisionLost(bad), bad).toBe(true);
    }
  });

  it('HangMucClient: guard Score + Id/Px/czlx trim trước Number', () => {
    const src = read('src/components/HangMucClient.tsx');
    expect(src).toContain('isScorePrecisionLost(form.Score)');
    expect(src).toContain('Id: form.Id.trim() ? Number(form.Id.trim()) : null');
    expect(src).toContain('Px: form.Px.trim() ? Number(form.Px.trim()) : null');
    expect(src).toContain("czlx: form.Id.trim() ? 'update' : 'insert'");
    expect(src).not.toContain('Id: form.Id ? Number(form.Id) : null');
    expect(src).not.toContain('Px: form.Px ? Number(form.Px) : null');
  });
});
