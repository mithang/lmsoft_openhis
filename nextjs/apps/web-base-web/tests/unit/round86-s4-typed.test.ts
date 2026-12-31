import { describe, expect, it } from 'vitest';
import {
  BaseApiError,
  parseBaseEnvelope,
  SysNationFormSchema,
} from '@/lib/base-api';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 86 S4 web-base-web — khoảng trắng lạ còn sót ở KHÓA:
 * vòng 85 chốt vô hình Mn/Lo, dấu phân dòng/đoạn và
 * noncharacter trong khóa, nhưng chốt khóa của bốn client,
 * envelope-strip và json-body mới xét đệm trắng ở hai đầu
 * (trim) nên khoảng trắng Unicode lạ ở GIỮA khóa vẫn qua:
 * "na\u00a0me" (NBSP), "na\u2003me" (em space),
 * "na\u3000me" (ideographic space) hay "na\u2800me" (braille
 * blank, trống hình) nhìn như khóa map khoảng trắng thường
 * mà caller/.NET bind không khớp thành trường thiếu giả,
 * hai khóa nhìn giống hệt khác chuỗi thật cùng tồn tại mơ
 * hồ. Nay khóa chứa Zs khác space thường U+0020 hoặc braille
 * blank U+2800 mọi cấp là fail-closed ở cả response bốn
 * client, Data gửi đi và body vào; khóa map space thường ở
 * giữa, khóa tiếng Việt có dấu, giá trị NBSP/tab/xuống
 * dòng/ZWJ/biến thể emoji và []/0/null/false thật giữ
 * nguyên.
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

const badKeys = [
  'na\u00a0me',
  'na\u1680me',
  'na\u2000me',
  'na\u2001me',
  'na\u2002me',
  'na\u2003me',
  'na\u2004me',
  'na\u2005me',
  'na\u2006me',
  'na\u2007me',
  'na\u2008me',
  'na\u2009me',
  'na\u200ame',
  'na\u202fme',
  'na\u205fme',
  'na\u3000me',
  'na\u2800me',
];

function streamRequest(text: string) {
  return {
    headers: new Headers(),
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(text));
        controller.close();
      },
    }),
  };
}

describe('vòng 86 S4 khoảng trắng lạ ở khóa fail-closed', () => {
  it('khóa Zs lạ/braille blank ở trường lạ/mảng fail bốn client', () => {
    for (const bad of badKeys) {
      expect(NationSchema.safeParse({ ...nation, [bad]: 'x' }).success).toBe(
        false,
      );
      expect(() => stripEnvelopeKeys({ [bad]: 'x' })).toThrow(TypeError);
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, 'na\u00a0me': 'x' })
        .success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, 'na\u3000me': 'x' })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, 'na\u2003me': 'x' }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(
      NationSchema.safeParse({
        ...nation,
        extra: { note: [{ 'na\u2800me': 'x' }] },
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, 'na\u202fme': 'x' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() =>
      stripEnvelopeKeys({ entity: { list: [{ 'na\u1680me': 1 }] } }),
    ).toThrow(TypeError);
  });

  it('khóa khoảng trắng lạ ở body vào invalid, khóa thật giữ nguyên', async () => {
    for (const bad of ['na\u00a0me', 'na\u3000me', 'na\u2800me']) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ [bad]: 'x' })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(
        streamRequest(
          JSON.stringify({
            'khóa map': [],
            'dân tộc': 'Kinh',
            zero: 0,
            flag: false,
            nothing: null,
          }),
        ),
        1024,
      ),
    ).resolves.toEqual({
      ok: true,
      value: {
        'khóa map': [],
        'dân tộc': 'Kinh',
        zero: 0,
        flag: false,
        nothing: null,
      },
    });
  });

  it('khóa map space thường/tiếng Việt và []/0/null/false thật giữ nguyên', () => {
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: 'Kinh\u00a0ghi chú\tdòng hai\n👨‍👩‍👧 ❤️',
      extra: {
        'khóa map': 'Kinh',
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
      },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.extra).toEqual({
        'khóa map': 'Kinh',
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
      stripEnvelopeKeys({
        'khóa map': [],
        zero: 0,
        flag: false,
        nothing: null,
      }),
    ).toEqual({ 'khóa map': [], zero: 0, flag: false, nothing: null });
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh' } },
        SysNationFormSchema,
      ),
    ).toEqual({ ...nationForm, mzmc: 'Kinh' });
  });
});
