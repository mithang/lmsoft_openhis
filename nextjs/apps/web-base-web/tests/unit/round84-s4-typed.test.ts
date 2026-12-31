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
 * Vòng 84 S4 web-base-web — ký tự vô hình còn sót phía
 * response bốn client: vòng 83 mới chốt một phần tập vô
 * hình trong giá trị chuỗi (C0/C1, bidi override/isolate,
 * U+200B/U+2060/U+FEFF) trong khi khóa đã chốt toàn bộ Cf
 * và tập ẩn danh tính (isHiddenIdentityCodePoint) đã gồm
 * gạch mềm U+00AD, dấu bidi U+061C/U+200E/U+200F, toán tử
 * vô hình U+2061–U+2064, định dạng bỏ dùng U+206A–U+206F,
 * chú thích liên dòng U+FFF9–U+FFFB, ký tự thẻ
 * U+E0001/U+E0020–U+E007F, nối tổ hợp U+034F, đệm Hangul/
 * Khmer U+115F/U+1160/U+17B4/U+17B5/U+3164/U+FFA0 và
 * noncharacter U+FDD0–U+FDEF/U+FFFE/U+FFFF/cuối mặt
 * phẳng. JSON upstream mang các ký tự đó trong trường
 * chuỗi khai báo/trường lạ vẫn qua schema typed/passthrough
 * ra trình duyệt: hai tên/mã nhìn giống hệt mà khác chuỗi
 * thật, so khớp/tìm kiếm lệch lặng thành bản ghi thiếu giả.
 * Nay giá trị chuỗi chứa Cf (trừ ZWNJ/ZWJ thật), vô hình
 * Mn/Lo trên và noncharacter mọi cấp là issue fail-closed;
 * tab/xuống dòng ghi chú, ZWJ emoji ghép, ZWNJ tên Ba Tư,
 * biến thể trình bày emoji U+FE0F, tiếng Việt có dấu và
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

describe('vòng 84 S4 vô hình còn sót fail-closed bốn client', () => {
  it('Cf còn sót/vô hình Mn-Lo/noncharacter ở trường khai báo/trường lạ/mảng đều fail', () => {
    for (const bad of [
      'Kinh\u00adx',
      'Kinh\u061cx',
      'Kinh\u200ex',
      'Kinh\u200fx',
      'Kinh\u2061x',
      'Kinh\u2064x',
      'Kinh\u206ax',
      'Kinh\ufff9x',
      'Kinh\ufffbx',
      'Kinh\u{e0001}x',
      'Kinh\u{e0020}x',
      'Kinh\u{e007f}x',
      'Kinh\u034fx',
      'Kinh\u115fx',
      'Kinh\u1160x',
      'Kinh\u17b4x',
      'Kinh\u17b5x',
      'Kinh\u3164x',
      'Kinh\uffa0x',
      'Kinh\ufdd0x',
      'Kinh\ufdefx',
      'Kinh\ufffex',
      'Kinh\uffffx',
      'Kinh\u{1fffe}x',
      'Kinh\u{10ffff}x',
    ]) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(
        false,
      );
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Mục\u00ad' })
        .success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'a\u2061b' })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, ypName: 'Thuốc\ufdd0' }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(
      NationSchema.safeParse({
        ...nation,
        extra: { note: ['thật', 'x\u{e0041}y'] },
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: '\u00ad' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
  });

  it('tab/xuống dòng/ZWJ/ZWNJ/biến thể emoji/tiếng Việt/[]/0/null/false thật giữ nguyên', () => {
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: 'Kinh\tghi chú\ndòng hai\r\n👨‍👩‍👧 ❤️',
      extra: {
        note: 'می\u200cخواهم',
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
      },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mzmc).toBe('Kinh\tghi chú\ndòng hai\r\n👨‍👩‍👧 ❤️');
      expect(parsed.data.extra).toEqual({
        note: 'می\u200cخواهم',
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
