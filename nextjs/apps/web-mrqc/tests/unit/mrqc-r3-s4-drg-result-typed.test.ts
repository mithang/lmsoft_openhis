import { describe, expect, it } from 'vitest';
import { DrgGroupResultSchema } from '@/lib/manage-api';

/**
 * mrqc vòng 3 S4 — siết typed fail-closed họ DrgGroupResult
 * (DRGGrouper DrgGroupByMedRecord/List, DrgGroupResult.cs).
 * Trước: Index/status/mdc/adrg/drg chuỗi trần (rỗng/trắng qua thành
 * kết quả nhóm giả), `record: z.unknown().nullable()` nhận mọi
 * non-null (chuỗi/số/mảng/object chứa bí mật), passthrough cho
 * field bí mật lạ (apiKey/authorization/...) qua schema.
 * Sau: mã/status không trắng, record đúng shape DrgMedicalRecord
 * (int non-nullable, string/list nullable), field bí mật non-null
 * (kể cả ''/0/false) fail tường minh; []/0/null/false thật của
 * field nghiệp vụ giữ nguyên, bí mật null/thiếu không chặn.
 */
const valid = {
  Index: '01000',
  status: '无法入组',
  messages: ['0.001 未知名称'],
  mdc: '0000',
  adrg: '00',
  drg: '0000',
  record: null,
};

describe('DrgGroupResultSchema fail-closed (mrqc r3 s4)', () => {
  it('payload probe thật + []/0/null/false nghiệp vụ giữ nguyên', () => {
    const parsed = DrgGroupResultSchema.parse({
      ...valid,
      messages: [],
      extraCount: 0,
      extraFlag: false,
      extraNote: null,
      extraList: [],
      apiKey: null,
    });
    expect(parsed.Index).toBe('01000');
    expect(parsed.messages).toEqual([]);
    expect(parsed.record).toBeNull();
    expect(parsed).toMatchObject({ extraCount: 0, extraFlag: false, extraNote: null, extraList: [] });
  });

  it('record đúng shape DrgMedicalRecord qua, giữ 0/[]/null thật', () => {
    const parsed = DrgGroupResultSchema.parse({
      ...valid,
      record: {
        Index: '01000',
        gender: null,
        age: 0,
        ageDay: 0,
        weight: 0,
        dept: 'KS01',
        inHospitalTime: 0,
        leavingType: null,
        zdList: [],
        ssList: null,
        remark: '',
      },
    });
    expect(parsed.record).toMatchObject({ age: 0, zdList: [], ssList: null, gender: null });
  });

  it.each(['Index', 'status', 'mdc', 'adrg', 'drg'] as const)(
    '%s rỗng/trắng fail (không thành công giả)',
    (field) => {
      expect(DrgGroupResultSchema.safeParse({ ...valid, [field]: '' }).success).toBe(false);
      expect(DrgGroupResultSchema.safeParse({ ...valid, [field]: '   ' }).success).toBe(false);
    },
  );

  it('record sai kiểu fail: chuỗi/số/mảng/bool, int lẻ/chuỗi/null, list chứa số', () => {
    for (const record of ['x', 1, [], true, { age: 1.5 }, { age: '25' }, { age: null }, { zdList: [1] }]) {
      expect(DrgGroupResultSchema.safeParse({ ...valid, record }).success).toBe(false);
    }
  });

  it('field bí mật non-null chặn ở tầng ngoài lẫn trong record (kể cả 0/false/rỗng)', () => {
    for (const extra of [
      { apiKey: 'k' },
      { Authorization: 'Bearer x' },
      { client_secret: '' },
      { accessToken: 0 },
      { password: false },
      { privateKey: [] },
    ]) {
      expect(DrgGroupResultSchema.safeParse({ ...valid, ...extra }).success).toBe(false);
    }
    expect(
      DrgGroupResultSchema.safeParse({
        ...valid,
        record: {
          Index: '01000', gender: '1', age: 25, ageDay: 0, weight: 0, dept: 'KS01',
          inHospitalTime: 1, leavingType: '1', zdList: [], ssList: [], remark: '',
          sessionId: 's',
        },
      }).success,
    ).toBe(false);
  });
});
