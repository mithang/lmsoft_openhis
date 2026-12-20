import { describe, expect, it } from 'vitest';
import { hasUserInfoPayload } from '@/lib/baseapi';
import { sameDrgPatientIdentity } from '@/lib/drg-group';
import type { CenterPatient } from '@/lib/manage-api';

describe('dot-1713 GetUserInfo payload trạng thái rỗng ngữ nghĩa', () => {
  it("'0.0'/true-string/NaN/chuỗi JSON rỗng không phải thông tin user", () => {
    // Cũ (verify dot-1696 §6): tất cả các giá trị này đều true.
    for (const raw of [
      '0.0',
      '-0.00',
      '.0',
      '0e5',
      'true',
      ' TRUE ',
      'NaN',
      'Infinity',
      '-Infinity',
      '[null]',
      '{"a":null}',
      '{"code":0,"msg":"ok"}',
      [0.0, '0.0'],
    ]) {
      expect(hasUserInfoPayload(raw), JSON.stringify(raw)).toBe(false);
    }
  });

  it('object chỉ khóa trạng thái envelope không tự là danh tính', () => {
    // Cũ: {code:0,msg:'ok'} true nhờ code/msg có nội dung.
    expect(hasUserInfoPayload({ code: 0, msg: 'ok' })).toBe(false);
    expect(
      hasUserInfoPayload({ code: 10000, msg: 'ok', data: null }),
    ).toBe(false);
    expect(hasUserInfoPayload({ success: 'true' })).toBe(false);
    expect(hasUserInfoPayload({ Message: 'ok' })).toBe(false);
  });

  it('payload user thật kèm trạng thái vẫn hiệu lực', () => {
    expect(hasUserInfoPayload({ userId: '000000' })).toBe(true);
    // Mã toàn số 0 nguyên không bị nhánh 0 thập phân nuốt.
    expect(hasUserInfoPayload('000000')).toBe(true);
    expect(hasUserInfoPayload({ zt: 1 })).toBe(true);
    expect(
      hasUserInfoPayload({
        code: 10000,
        msg: 'ok',
        data: { userId: '000000' },
      }),
    ).toBe(true);
    expect(hasUserInfoPayload({ msg: 'ok', userId: '000000' })).toBe(true);
    expect(hasUserInfoPayload('{"userId":"000000"}')).toBe(true);
  });
});

describe('dot-1713 DRG trùng zyh Sex/Ryrq khác dạng cùng nghĩa', () => {
  const base = {
    Age: '25',
    Sex: '1',
    DeptCode: 'KS01',
    Ryrq: '2024-10-16',
  } as CenterPatient;

  it("Sex '01'/'+1'/'1.0' và Ryrq datetime/slash cùng ngày là cùng hồ sơ", () => {
    // Cũ (verify dot-1696 §6): các cặp này mơ hồ, không nhóm được.
    for (const sex of ['01', '+1', '1.0', ' 001.00 ', 1]) {
      expect(
        sameDrgPatientIdentity(base, { ...base, Sex: sex } as CenterPatient),
        String(sex),
      ).toBe(true);
    }
    for (const ryrq of [
      '2024-10-16 08:30:00',
      '2024-10-16T08:30:00Z',
      '2024-10-16T08:30',
      '2024/10/16',
      '10/16/2024',
    ]) {
      expect(
        sameDrgPatientIdentity(base, { ...base, Ryrq: ryrq }),
        ryrq,
      ).toBe(true);
    }
  });

  it('khác thật/hỏng vẫn mơ hồ fail-closed', () => {
    expect(sameDrgPatientIdentity(base, { ...base, Sex: '02' })).toBe(false);
    expect(
      sameDrgPatientIdentity(base, { ...base, Sex: true } as unknown as CenterPatient),
    ).toBe(false);
    expect(
      sameDrgPatientIdentity(base, { ...base, Ryrq: '2024-10-17 00:00:00' }),
    ).toBe(false);
    // Giờ/ngày không tồn tại không được chuẩn hoá thành ngày thật.
    expect(
      sameDrgPatientIdentity(base, { ...base, Ryrq: '2024-10-16 25:99:00' }),
    ).toBe(false);
    expect(
      sameDrgPatientIdentity(
        { ...base, Ryrq: '2024-02-30' },
        { ...base, Ryrq: '2024-02-30 00:00:00' },
      ),
    ).toBe(false);
    // DeptCode là mã khoa: '01' khác '1', không bỏ số 0 đầu như Sex.
    expect(
      sameDrgPatientIdentity(
        { ...base, DeptCode: '01' },
        { ...base, DeptCode: '1' },
      ),
    ).toBe(false);
  });
});
