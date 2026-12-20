import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { qxsInputValue } from '@/lib/code-match';

// dot-2101 partial-fix56: ChamDiem qxs guard client qua Number(v)
// trần nhận hex/scientific thành số lỗi giả (BFF zod int 0..20 chỉ
// thấy số nguyên cuối). qxsInputValue chỉ nguyên thập phân 0..20
// đúng gốc ScoreItemVo.qxs int? + trần BFF.
describe('dot-2101 mrqc qxsInputValue', () => {
  it('hex/scientific/binary/+dấu/lẻ dạng chữ -> null', () => {
    for (const bad of ['0x10', '1e1', '0b101', '0o17', '+5', '5.0', '5.', '.5', '-0', '1,5', 'Infinity', '']) {
      expect(qxsInputValue(bad)).toBeNull();
    }
  });

  it('bool/mảng/object/vắng/lẻ/âm/vượt 20 -> null, không thành điểm giả', () => {
    for (const bad of [true, false, [2], [], {}, null, undefined, 2.5, -1, 21, NaN, Infinity, '21', '-1', '2.5']) {
      expect(qxsInputValue(bad)).toBeNull();
    }
  });

  it('nguyên thập phân 0..20 giữ nguyên (đệm trắng/007 như intParamOf)', () => {
    expect(qxsInputValue('0')).toBe(0);
    expect(qxsInputValue('20')).toBe(20);
    expect(qxsInputValue(' 7 ')).toBe(7);
    expect(qxsInputValue('007')).toBe(7);
    expect(qxsInputValue(0)).toBe(0);
    expect(qxsInputValue(20)).toBe(20);
  });

  it('ChamDiemClient không còn Number() trần cho qxs', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/ChamDiemClient.tsx'), 'utf8');
    expect(src).not.toMatch(/qxs: Number\(|Number\.isInteger\(Number\(/);
    expect(src).toContain('qxsInputValue(qxs[String(r.__qxsKey)])');
  });
});
