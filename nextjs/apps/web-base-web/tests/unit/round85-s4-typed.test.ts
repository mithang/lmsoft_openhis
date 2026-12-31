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
 * Vòng 85 S4 web-base-web — vô hình còn sót ở KHÓA: vòng 84
 * chốt vô hình Mn/Lo (U+034F, đệm Hangul/Khmer) và
 * noncharacter trong giá trị chuỗi response, nhưng chốt khóa
 * của bốn client, envelope-strip và json-body mới xét điều
 * khiển/Cf/ký tự chọn biến thể. Khóa "na\u034fme",
 * "na\ufdd0me", "na\u2028me" hay đệm Hangul/Khmer/Mongolian
 * nhìn như trường thật mà caller/.NET bind không khớp thành
 * trường thiếu giả, hai khóa nhìn giống hệt khác chuỗi thật
 * cùng tồn tại mơ hồ. Nay khóa chứa vô hình Mn/Lo trên, dấu
 * phân dòng/đoạn U+2028/U+2029 và noncharacter mọi cấp là
 * fail-closed ở cả response bốn client, Data gửi đi và body
 * vào; khóa map khoảng trắng trong, khóa tiếng Việt có dấu,
 * giá trị tab/xuống dòng/ZWJ/ZWNJ/biến thể emoji và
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

const badKeys = [
  'na\u034fme',
  'na\u115fme',
  'na\u1160me',
  'na\u17b4me',
  'na\u17b5me',
  'na\u180bme',
  'na\u180cme',
  'na\u180dme',
  'na\u180fme',
  'na\u2028me',
  'na\u2029me',
  'na\u3164me',
  'na\uffa0me',
  'na\ufdd0me',
  'na\ufdefme',
  'na\ufffeme',
  'na\uffffme',
  'na\u{1fffe}me',
  'na\u{10ffff}me',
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

describe('vòng 85 S4 vô hình còn sót ở khóa fail-closed', () => {
  it('khóa vô hình Mn-Lo/dấu phân dòng/noncharacter ở trường lạ/mảng fail bốn client', () => {
    for (const bad of badKeys) {
      expect(NationSchema.safeParse({ ...nation, [bad]: 'x' }).success).toBe(
        false,
      );
      expect(() => stripEnvelopeKeys({ [bad]: 'x' })).toThrow(TypeError);
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, 'na\u034fme': 'x' })
        .success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, 'na\ufdd0me': 'x' })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, 'na\u2028me': 'x' }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(
      NationSchema.safeParse({
        ...nation,
        extra: { note: [{ 'na\u3164me': 'x' }] },
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, 'na\u180bme': 'x' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() =>
      stripEnvelopeKeys({ entity: { list: [{ 'na\ufffeme': 1 }] } }),
    ).toThrow(TypeError);
  });

  it('khóa vô hình ở body vào invalid, khóa thật giữ nguyên', async () => {
    for (const bad of ['na\u034fme', 'na\ufdd0me', 'na\u2029me']) {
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

  it('khóa map khoảng trắng trong/tiếng Việt và []/0/null/false thật giữ nguyên', () => {
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: 'Kinh\tghi chú\ndòng hai\r\n👨‍👩‍👧 ❤️',
      extra: {
        'khóa map': 'می\u200cخواهم',
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
      },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.extra).toEqual({
        'khóa map': 'می\u200cخواهم',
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
