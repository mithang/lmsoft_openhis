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
 * Vòng 89 S4 web-base-web — mã chưa gán (Cn) và dùng riêng
 * (Co/private-use) còn sót mọi đường: giá trị/khóa đã chốt
 * điều khiển/Cf/vô hình/VS vòng 83–88, nhưng mã chưa gán
 * (U+0378, U+2065, U+FFF0 và default-ignorable chưa gán
 * U+E0002–U+E001F/U+E0080–U+E00FF/U+E01F0–U+E0FFF kề thẻ
 * tag/VS đã chốt) cùng private-use (U+E000–U+F8FF,
 * U+F0000–U+10FFFD) vẫn qua nguyên văn. Chúng không có
 * glyph chuẩn: hiển thị trống/ô vuông tùy font, nên
 * "Kinh\u0378"/"Kinh\ue000" nhìn như "Kinh" mà khác chuỗi
 * thật, so khớp/tìm kiếm lệch lặng thành bản ghi thiếu
 * giả, và cùng tên/mã đó đi qua Data gửi đi/body vào rồi
 * quay lại hiển thị giả; khóa chứa Cn/Co nhìn như trường
 * thật mà caller/.NET bind không khớp. Nay Cn/Co trong
 * giá trị và khóa là fail-closed ở cả response bốn
 * client, Data gửi đi và body vào; tiếng Việt có dấu,
 * emoji cặp surrogate thật, VS15/VS16, tab/xuống dòng/CR,
 * NBSP, ZWNJ/ZWJ, Password exact và []/0/null/false/''
 * thật giữ nguyên.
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

const badValues = [
  'Kinh\u0378',
  'Ki\u2065nh',
  'Kinh\ufff0',
  '\u0378',
  'Kinh\u{e0002}',
  'Ki\u{e0080}nh',
  'Kinh\u{e01f0}',
  'Kinh\ue000',
  'Ki\uf8ffnh',
  'Kinh\u{f0000}',
  '\u{10fffd}',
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

describe('vòng 89 S4 mã chưa gán/private-use fail-closed mọi đường', () => {
  it('giá trị Cn/Co fail bốn client + envelope, khóa Cn/Co fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(
        false,
      );
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(
        TypeError,
      );
      expect(
        NationSchema.safeParse({ ...nation, [`na${bad}me`]: 'x' }).success,
      ).toBe(false);
      expect(() => stripEnvelopeKeys({ [`na${bad}me`]: 'x' })).toThrow(
        TypeError,
      );
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh\ue000mục' })
        .success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh\u0378' })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x\u{e0002}y' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh\uf8ff' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() =>
      stripEnvelopeKeys({ list: [{ name: 'Kinh\u{f0000}' }] }),
    ).toThrow(TypeError);
  });

  it('giá trị/khóa Cn/Co ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(
          streamRequest(JSON.stringify({ entity: { name: bad } })),
          1024,
        ),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
      await expect(
        readJsonBody(
          streamRequest(JSON.stringify({ [`na${bad}me`]: 'x' })),
          1024,
        ),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai ☀\ufe0e ❤\ufe0f 👨‍👩‍👧 می‌خواهم';
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: good,
      extra: { rows: [], zero: 0, flag: false, nothing: null, empty: '' },
    });
    expect(parsed.success).toBe(true);
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh mục ☀\ufe0e' })
        .success,
    ).toBe(true);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh ❤\ufe0f' })
        .success,
    ).toBe(true);
    expect(MedicinePageSchema.safeParse({ rows: [], total: 0 }).success).toBe(
      true,
    );
    expect(
      stripEnvelopeKeys({
        Username: '000000',
        Password: 'mat-khau-gia',
        note: good,
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
        empty: '',
      }),
    ).toEqual({
      Username: '000000',
      Password: 'mat-khau-gia',
      note: good,
      rows: [],
      zero: 0,
      flag: false,
      nothing: null,
      empty: '',
    });
    await expect(
      readJsonBody(
        streamRequest(
          JSON.stringify({
            name: good,
            rows: [],
            zero: 0,
            flag: false,
            nothing: null,
            empty: '',
          }),
        ),
        1024,
      ),
    ).resolves.toEqual({
      ok: true,
      value: {
        name: good,
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
        empty: '',
      },
    });
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh' } },
        SysNationFormSchema,
      ),
    ).toEqual({ ...nationForm, mzmc: 'Kinh' });
  });
});
