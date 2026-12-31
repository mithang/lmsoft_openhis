import { describe, expect, it } from 'vitest';
import {
  BaseApiError,
  parseBaseEnvelope,
  SysNationFormSchema,
} from '@/lib/base-api';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 82 S4 web-base-web — surrogate lẻ phía response bốn
 * client: envelope-strip (vòng 71) ném TypeError cho chuỗi/
 * khóa surrogate lẻ trong Data gửi đi và quét văn bản
 * upstream json-body (vòng 74) chốt surrogate lẻ ở đường
 * postBase, nhưng quét dữ liệu dùng chung của bốn client
 * (baseapi/base-api/manage-api/catalog) không xét chuỗi:
 * JSON upstream dạng "\ud800" parse thành chuỗi surrogate
 * lẻ vẫn qua schema typed/passthrough ra trình duyệt, hiển
 * thị thành ký tự thay thế giả thay vì lỗi tường minh —
 * ba client còn lại nhận response qua ApiClient res.json
 * nên không có lớp quét văn bản nào đỡ. Nay chuỗi/khóa
 * surrogate lẻ mọi cấp là issue fail-closed trong quét
 * dùng chung; cặp surrogate thật (emoji), tiếng Việt có
 * dấu và []/0/null/false thật giữ nguyên.
 */

const nationForm = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  CreatorCode: null,
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: null,
  px: 0,
};
const nation = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  zt: null,
  createTime: '2026-01-01 00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};
const moduleRow = { id: 'm1', name: 'Danh mục', zt: '1', px: 0 };

describe('vòng 82 S4 surrogate lẻ fail-closed bốn client', () => {
  it('surrogate lẻ trong trường khai báo/trường lạ/mảng/khóa đều fail', () => {
    // Trường chuỗi khai báo của từng client.
    expect(
      NationSchema.safeParse({ ...nation, mzmc: 'Kinh\ud800' }).success,
    ).toBe(false);
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: '\udc00' }).success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'a\ud800b' })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, ypName: '\udfff' }],
        total: 1,
      }).success,
    ).toBe(false);

    // Lồng trong trường lạ/mảng passthrough và ở khóa.
    expect(
      NationSchema.safeParse({
        ...nation,
        extra: { note: ['thật', '\ud800'] },
      }).success,
    ).toBe(false);
    expect(
      NationSchema.safeParse({ ...nation, ['khoa\ud800']: 'x' }).success,
    ).toBe(false);
    expect(
      SysModuleRowSchema.safeParse({
        ...moduleRow,
        extra: { '\udc00': 0 },
      }).success,
    ).toBe(false);

    // Cổng envelope base-api cũng fail tường minh.
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: '\ud800' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
  });

  it('cặp surrogate thật/tiếng Việt/[]/0/null/false thật giữ nguyên', () => {
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: 'Kinh 😀',
      extra: { rows: [], zero: 0, flag: false, nothing: null },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mzmc).toBe('Kinh 😀');
      expect(parsed.data.extra).toEqual({
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
      });
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh mục 😀' })
        .success,
    ).toBe(true);
    expect(
      MedicinePageSchema.safeParse({ rows: [], total: 0 }).success,
    ).toBe(true);
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh' } },
        SysNationFormSchema,
      ),
    ).toEqual({ ...nationForm, mzmc: 'Kinh' });
  });
});
