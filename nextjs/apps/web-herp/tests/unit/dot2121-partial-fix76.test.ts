import { describe, expect, it } from 'vitest';
import { herpRowActionHasGarbageParam, isHerpPromptDecimalText } from '@/lib/herp-actions';

// dot-2121 (partial-fix76): prompt decimal YSTGS/YSBGS
// (PurchaseYY131.cs) + FPHSZJE (PurchaseYY132/133.cs) và PSL
// decimal (PurchaseYY131.cs/PurchaseDeliveryVO.cs) qua numberParams
// chỉ chặn hex/scientific (dot-2094) — chuỗi cực dài/cực chính xác
// qua finite rồi Number() mất chính xác double/vượt
// decimal.MaxValue ghi số lượng/tiền sai lặng lẽ.
describe('dot-2121 herp decimal precision/max (partial-fix76)', () => {
  it('prompt decimal: giá trị thật giữ, vượt decimal-max/mất chính xác chặn', () => {
    for (const ok of ['5', '5.5', '+5', '.5', '5.', '-5', ' 5 ', '16800', '123456789.123456']) {
      expect(isHerpPromptDecimalText(ok), ok).toBe(true);
    }
    for (const bad of [
      '100000000000000000000000000000', // 1e29 > decimal.MaxValue
      '79228162514264337593543950335', // decimal.MaxValue, double không giữ đúng
      '12345678901234567890', // mất chính xác double
      '0.12345678901234567890123',
      '1e2', '0x10', 'Infinity', '',
    ]) {
      expect(isHerpPromptDecimalText(bad), bad).toBe(false);
    }
  });

  it('PSL numberParams: lẻ/âm thật qua, chuỗi cực dài/mất chính xác chặn', () => {
    const psl = {
      nestedParams: { key: 'vo', params: { PSL: 'PSL' }, numberParams: ['PSL'] },
    };
    for (const ok of ['5.5', '-5.5', 0, 5.5, '16800']) {
      expect(herpRowActionHasGarbageParam(psl, { PSL: ok }, {}), String(ok)).toBe(false);
    }
    for (const bad of [
      '100000000000000000000000000000',
      '12345678901234567890',
      '0.12345678901234567890123',
    ]) {
      expect(herpRowActionHasGarbageParam(psl, { PSL: bad }, {}), bad).toBe(true);
    }
  });
});
