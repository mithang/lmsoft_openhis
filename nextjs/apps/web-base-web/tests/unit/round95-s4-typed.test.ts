import { describe, expect, it } from 'vitest';
import { BaseApiError, parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 95 S4 web-base-web — thành phần emoji trình bày chữ
 * kề ZWJ thiếu VS16 còn sót mọi đường: vòng 93 chốt keycap
 * thiếu VS16 và ZWJ cờ sai gốc, nhưng thành phần
 * Emoji_Presentation=false trong dãy ZWJ chuẩn bắt buộc
 * VS16 (hoặc modifier màu da) mới thành emoji, thiếu thì
 * ZWJ vô hình nối glyph chữ với emoji thành dãy hỏng hai
 * glyph nhìn như tên/mã thật mà khác chuỗi chuẩn: cờ cướp
 * biển "🏴‍☠", cờ chuyển giới "🏳️‍⚧", tim cháy "❤‍🔥",
 * gấu trắng "🐻‍❄", mặt trong mây "😶‍🌫", xích vỡ
 * "⛓‍💥", lắc đầu "🙂‍↔"/"🙂‍↕", mắt bong bóng
 * "👁‍🗨", nhân viên y tế/thẩm phán/phi công "🧑‍⚕"/
 * "🧑‍⚖"/"🧑‍✈", dấu giới tính "🏃‍♂"/"🏃‍♀", mũi tên
 * hướng phải "🏃‍➡", gốc cử tạ/bóng/golf/thám tử trước
 * ZWJ "🏋‍♂️"/"⛹‍♀️"/"🏌‍♂️"/"🕵‍♀️", tim giữa hai
 * người "👨‍❤‍👨"; VS15 trình bày chữ kề ZWJ
 * ("❤︎‍🔥", "🏴‍☠︎", "🏃‍♂︎", "☀︎‍🔥", "👨‍🔥︎") cũng
 * là dãy hỏng. Nay các dạng trên fail-closed ở response
 * client, Data gửi đi và body vào; dãy chuẩn đủ VS16, gốc
 * kèm modifier thay VS16 ("🏋🏽‍♂️"), ký hiệu chữ đứng
 * một mình (❤ ☠ ⚧ ❄ ⛓ ↔ ↕ 👁 🗨 ➡ ⚕ ⚖ ✈ ♀ ♂ 🏋
 * ⛹ 🏌 🕵 🏳, ☀︎), tiếng Việt NFC lẫn NFD, emoji thật
 * (gia đình, cờ cầu vồng/cướp biển/chuyển giới, người+tóc,
 * keycap đủ VS16, cờ cặp RI), ZWNJ Ba Tư, ZWJ giữa
 * chữ/virama Indic, tab/xuống dòng/CR, NBSP, Password
 * exact và []/0/null/false/'' thật giữ nguyên.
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
  '🏴\u200d☠',
  '🏳\ufe0f\u200d⚧',
  '❤\u200d🔥',
  '❤\u200d🩹',
  '🐻\u200d❄',
  '😶\u200d🌫',
  '⛓\u200d💥',
  '🙂\u200d↔',
  '🙂\u200d↕',
  '👁\u200d🗨',
  '👁\ufe0f\u200d🗨',
  '👁\u200d🗨\ufe0f',
  '🧑\u200d⚕',
  '🧑\u200d⚖',
  '🧑\u200d✈',
  '🏃\u200d♂',
  '🏃\u200d♀',
  '🏃\u200d➡',
  '🏋\u200d♂\ufe0f',
  '⛹\u200d♀\ufe0f',
  '🏌\u200d♂\ufe0f',
  '🕵\u200d♀\ufe0f',
  '👨\u200d❤\u200d👨',
  '❤\ufe0e\u200d🔥',
  '🏴\u200d☠\ufe0e',
  '🏃\u200d♂\ufe0e',
  '☀\ufe0e\u200d🔥',
  '👨\u200d🔥\ufe0e',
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

describe('vòng 95 S4 thành phần emoji trình bày chữ kề ZWJ thiếu VS16/VS15 fail-closed mọi đường', () => {
  it('giá trị hỏng fail client + envelope, khóa hỏng fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(TypeError);
    }
    for (const badKey of ['na❤\u200d🔥me', 'name🏃\u200d♂', 'na🏴\u200d☠me']) {
      expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    }
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: '❤\u200d🔥' }).success).toBe(
      false,
    );
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x🏃\u200d♂y' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: '🏴\u200d☠' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() => stripEnvelopeKeys({ list: [{ name: '🧑\u200d⚕' }] })).toThrow(TypeError);
  });

  it('giá trị/khóa hỏng ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ entity: { name: bad } })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'na❤\u200d🔥me': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai ☀\ufe0e ❤\ufe0f 👨‍👩‍👧 ' +
      '🏳\ufe0f\u200d🌈 🏴\u200d☠\ufe0f 🏳\ufe0f\u200d⚧\ufe0f ' +
      '❤\ufe0f\u200d🔥 ❤\ufe0f\u200d🩹 🐻\u200d❄\ufe0f 😶\u200d🌫\ufe0f ' +
      '⛓\ufe0f\u200d💥 🙂\u200d↔\ufe0f 🙂\u200d↕\ufe0f 👁\ufe0f\u200d🗨\ufe0f ' +
      '🧑\u200d⚕\ufe0f 🧑\u200d⚖\ufe0f 🧑\u200d✈\ufe0f 🏃\u200d♂\ufe0f ' +
      '🏃\u200d♀\ufe0f 🏃\u200d➡\ufe0f 🏋\ufe0f\u200d♂\ufe0f ' +
      '🏋\u{1f3fd}\u200d♂\ufe0f ⛹\ufe0f\u200d♀\ufe0f 🏌\ufe0f\u200d♂\ufe0f ' +
      '🕵\ufe0f\u200d♀\ufe0f 👨\u200d❤\ufe0f\u200d👨 ' +
      '🧑\u200d\u{1f9b0} 👩\u{1f3fd}\u200d\u{1f9b1} ' +
      'می\u200cخواهم gia\u200dđình क्\u200dष 👍\u{1f3fd} ' +
      '\u{1f1fb}\u{1f1f3} 1\ufe0f\u20e3 #\ufe0f\u20e3 ' +
      'Tie\u0302\u0301ng Vie\u0323\u0302t o\u031b\u0323 5\u0304 ' +
      '❤ ☠ ⚧ ❄ ⛓ ↔ ↕ 👁 🗨 ➡ ⚕ ⚖ ✈ ♀ ♂ 🏋 ⛹ 🏌 🕵 🏳';
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: good,
      extra: { rows: [], zero: 0, flag: false, nothing: null, empty: '' },
    });
    expect(parsed.success).toBe(true);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh ❤\ufe0f\u200d🔥' }).success,
    ).toBe(true);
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
