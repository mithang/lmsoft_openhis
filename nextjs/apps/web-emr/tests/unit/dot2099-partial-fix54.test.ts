import { describe, expect, it } from 'vitest';
import {
  BASY_BASIC_FIELD_KINDS, BASY_OP_FIELD_KINDS,
  entityFieldKindError, templateDutyListJson,
} from '@/lib/emr-ui-helpers';

/** dot-2099 partial-fix54: decimal EMR chưa trần decimal-max/precision; ctrlLevel hex/lẻ/tràn thành mức quyền giả. */
describe('dot-2099 EMR decimal + ctrlLevel guard', () => {
  it('decimal vượt decimal.MaxValue / mất chính xác double bị chặn, giá trị thường giữ', () => {
    expect(entityFieldKindError({ NL: '1e29' }, BASY_BASIC_FIELD_KINDS)?.kind).toBe('decimal');
    expect(entityFieldKindError({ ZFY: '79228162514264337593543950335' }, BASY_BASIC_FIELD_KINDS)?.kind).toBe('decimal');
    expect(entityFieldKindError({ NL: '123456789.123456789' }, BASY_BASIC_FIELD_KINDS)?.kind).toBe('decimal');
    expect(entityFieldKindError({ SQZBSJT: '1e29' }, BASY_OP_FIELD_KINDS)?.kind).toBe('decimal');
    expect(entityFieldKindError({ NL: '2.5' }, BASY_BASIC_FIELD_KINDS)).toBeNull();
    expect(entityFieldKindError({ NL: '1e2' }, BASY_BASIC_FIELD_KINDS)).toBeNull();
    expect(entityFieldKindError({ NL: '1.5000' }, BASY_BASIC_FIELD_KINDS)).toBeNull();
    expect(entityFieldKindError({ NL: '-5' }, BASY_BASIC_FIELD_KINDS)).toBeNull();
    expect(entityFieldKindError({ NL: '7.9e28' }, BASY_BASIC_FIELD_KINDS)).toBeNull();
  });
  it('ctrlLevel chỉ nguyên int32 thập phân; hex/khoa học/lẻ/tràn -> 0 bị lọc', () => {
    const json = templateDutyListJson([
      { gxId: 'a', dutyCode: 'd1', ctrlLevel: '0x2', zt: '1' },
      { gxId: 'b', dutyCode: 'd2', ctrlLevel: '1e1', zt: '1' },
      { gxId: 'c', dutyCode: 'd3', ctrlLevel: 2.5, zt: '1' },
      { gxId: 'd', dutyCode: 'd4', ctrlLevel: '2147483648', zt: '1' },
      { gxId: 'e', dutyCode: 'd5', ctrlLevel: '2', zt: '1' },
      { gxId: 'f', dutyCode: 'd6', ctrlLevel: 1, zt: '0' },
    ]);
    expect(JSON.parse(json)).toEqual([
      { gxId: 'e', dutyCode: 'd5', dutyName: '', ctrlLevel: 2, zt: '1' },
      { gxId: 'f', dutyCode: 'd6', dutyName: '', ctrlLevel: 1, zt: '0' },
    ]);
  });
});
