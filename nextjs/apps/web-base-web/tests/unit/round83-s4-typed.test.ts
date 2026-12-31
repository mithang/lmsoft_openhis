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
 * Vòng 83 S4 web-base-web — ký tự điều khiển/bidi/vô hình
 * phía response bốn client: envelope-strip (vòng 71–73) ném
 * TypeError cho khóa đệm trắng/rỗng/điều khiển/Cf trong Data
 * gửi đi và json-body chốt cùng dạng khóa ở body vào, nhưng
 * quét dùng chung của bốn client (baseapi/base-api/
 * manage-api/catalog) mới xét surrogate lẻ (vòng 82) nên
 * JSON upstream "\u0000"/"\u202e" trong trường chuỗi khai
 * báo/trường lạ và khóa " name "/""/"na\u200bme" vẫn qua
 * schema typed/passthrough ra trình duyệt: NUL/ESC/C1 hiển
 * thị thành ký tự giả hoặc cắt chuỗi ở tầng dưới, bidi
 * override/isolate đảo chiều hiển thị giả mạo tên/mã, khóa
 * đệm trắng/vô hình nhìn như trường thật mà caller đọc
 * không khớp thành trường thiếu giả. Nay chuỗi chứa điều
 * khiển C0 (trừ tab/xuống dòng thật)/DEL/C1/bidi override-
 * isolate/zero-width space/word joiner/BOM và khóa rỗng/
 * đệm trắng/điều khiển/Cf mọi cấp là issue fail-closed;
 * tab/xuống dòng trong ghi chú, ZWJ của emoji ghép, tiếng
 * Việt có dấu, khóa map khoảng trắng trong và
 * []/0/null/false thật giữ nguyên.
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

describe('vòng 83 S4 điều khiển/bidi/vô hình fail-closed bốn client', () => {
  it('chuỗi điều khiển/bidi/vô hình ở trường khai báo/trường lạ/mảng đều fail', () => {
    for (const bad of [
      'Kinh\u0000x',
      'Kinh\u001bx',
      'Kinh\u007fx',
      'Kinh\u0085x',
      'Kinh\u202ex',
      'Kinh\u2066x',
      'Kinh\u200bx',
      'Kinh\u2060x',
      'Kinh\ufeffx',
    ]) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(
        false,
      );
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Mục\u0007' })
        .success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'a\u202eb' })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, ypName: 'Thuốc\u0000' }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(
      NationSchema.safeParse({
        ...nation,
        extra: { note: ['thật', 'x\u2069y'] },
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: '\u0000' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
  });

  it('khóa rỗng/đệm trắng/điều khiển/Cf mọi cấp đều fail', () => {
    for (const badKey of ['', ' name ', 'na\u0000me', 'na\u200bme', 'na\u0085me']) {
      expect(
        NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success,
      ).toBe(false);
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, extra: { ' id ': 0 } })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, 'yp\ufeffName': 'x' }],
        total: 1,
      }).success,
    ).toBe(false);
  });

  it('tab/xuống dòng/ZWJ emoji/tiếng Việt/khóa map/[]/0/null/false thật giữ nguyên', () => {
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: 'Kinh\tghi chú\ndòng hai\r\n👨‍👩‍👧',
      extra: {
        'khóa map': 'giá trị',
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
      },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mzmc).toBe('Kinh\tghi chú\ndòng hai\r\n👨‍👩‍👧');
      expect(parsed.data.extra).toEqual({
        'khóa map': 'giá trị',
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
