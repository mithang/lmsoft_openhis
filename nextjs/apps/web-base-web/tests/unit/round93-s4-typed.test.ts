import { describe, expect, it } from 'vitest';
import { BaseApiError, parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 93 S4 web-base-web — thành phần phụ thuộc còn sót:
 * vòng 92 chốt tóc emoji mồ côi nhưng gốc trước ZWJ chỉ cần
 * Emoji_Modifier_Base nên tóc sau tay/chân/tai/trẻ em/em bé/
 * người già/người tóc vàng ("👍‍🦰", "👂🏽‍🦱", "🧒‍🦰") vẫn qua
 * thành dãy emoji hỏng hai glyph; keycap thiếu VS16
 * ("1⃣", "#⃣", "*⃣") không phải dãy keycap emoji chuẩn;
 * dấu tổ hợp Latin trùng trong cùng cụm ("a\u0301\u0301",
 * "e\u0323\u0302\u0323") chồng hai lần một dấu, nhìn như
 * một dấu mà khác chuỗi thật; ZWJ trước đầu lâu/cầu vồng/
 * dấu chuyển giới chỉ hợp lệ trong cờ cướp biển/cầu vồng/
 * chuyển giới nên "🔥‍☠️", "👨‍🌈", "🏴‍🌈", "🏳️‍☠️" là vô
 * hình thừa. Nay các dạng trên fail-closed ở response
 * client, Data gửi đi và body vào; tiếng Việt NFC lẫn NFD
 * chồng dấu khác nhau, emoji thật (người/đàn ông/đàn bà +
 * tóc kể cả modifier, keycap đủ VS16, cờ cầu vồng/cướp
 * biển/chuyển giới, gia đình, modifier sau gốc emoji, cờ
 * cặp RI, VS15/16), ZWNJ Ba Tư, ZWJ giữa chữ/virama Indic,
 * tab/xuống dòng/CR, NBSP, Password exact và
 * []/0/null/false/'' thật giữ nguyên.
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

const badValues = [
  '👍\u200d\u{1f9b0}',
  '👂\u{1f3fd}\u200d\u{1f9b1}',
  '🧒\u200d\u{1f9b0}',
  '👶\u200d\u{1f9b3}',
  '🧓\u200d\u{1f9b3}',
  '👱\u200d\u{1f9b0}',
  '🦶\u200d\u{1f9b2}',
  'Kinh 1\u20e3',
  '#\u20e3',
  '*\u20e3',
  'a\u0301\u0301',
  'Tie\u0302\u0301\u0301ng',
  'e\u0323\u0302\u0323',
  'o\u031b\u0300\u0300',
  '🔥\u200d☠\ufe0f',
  '👨\u200d🌈',
  '🔥\u200d🌈',
  '🏴\u200d🌈',
  '🏳\ufe0f\u200d☠\ufe0f',
  '👨\u200d⚧\ufe0f',
  '🏴\u200d⚧\ufe0f',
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

describe('vòng 93 S4 tóc sai gốc người, keycap thiếu VS16, dấu trùng và ZWJ cờ sai fail-closed mọi đường', () => {
  it('giá trị hỏng fail client + envelope, khóa hỏng fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(TypeError);
    }
    for (const badKey of [
      'na👍\u200d\u{1f9b0}me',
      'name1\u20e3',
      'na\u0301\u0301me',
      'na🔥\u200d🌈me',
    ]) {
      expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    }
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: '👍\u200d\u{1f9b0}' }).success).toBe(
      false,
    );
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x1\u20e3y' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'a\u0301\u0301' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() => stripEnvelopeKeys({ list: [{ name: '👨\u200d🌈' }] })).toThrow(TypeError);
  });

  it('giá trị/khóa hỏng ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ entity: { name: bad } })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'name1\u20e3': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'na\u0301\u0301me': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai ☀\ufe0e ❤\ufe0f 👨‍👩‍👧 ' +
      '🏳\ufe0f\u200d🌈 🏴\u200d☠\ufe0f 🏳\ufe0f\u200d⚧\ufe0f ' +
      '🧑\u200d\u{1f9b0} 👨\u200d\u{1f9b3} 👩\u{1f3fd}\u200d\u{1f9b1} ' +
      'می\u200cخواهم gia\u200dđình क्\u200dष 👍\u{1f3fd} ' +
      '\u{1f1fb}\u{1f1f3} 1\ufe0f\u20e3 #\ufe0f\u20e3 ' +
      'Tie\u0302\u0301ng Vie\u0323\u0302t o\u031b\u0323 5\u0304 ☠ 🌈 ⚧';
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: good,
      extra: { rows: [], zero: 0, flag: false, nothing: null, empty: '' },
    });
    expect(parsed.success).toBe(true);
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh 🏳\ufe0f\u200d🌈' }).success).toBe(
      true,
    );
    expect(MedicinePageSchema.safeParse({ rows: [], total: 0 }).success).toBe(true);
    expect(
      stripEnvelopeKeys({
        Username: '000000',
        Password: 'mat-khau-ma-hoa',
        note: good,
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
        empty: '',
      }),
    ).toEqual({
      Username: '000000',
      Password: 'mat-khau-ma-hoa',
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
