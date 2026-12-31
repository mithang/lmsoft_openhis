import { describe, expect, it } from 'vitest';
import { BaseApiError, parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { AuthAppRowSchema, SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 100 S4 web-base-web — thành phần nghề nghiệp sau ZWJ
 * còn sót sai gốc: vòng 92–93 chốt tóc/cờ, vòng 97 chốt xe
 * lăn/gậy/áo an toàn/ô đen, vòng 99 chốt lửa/băng dán/
 * tuyết/bong bóng thoại/nổ/xoáy/ô xanh lá/ô nâu, nhưng mũ
 * tốt nghiệp/trường học/lúa/nấu ăn/cờ lê/nhà máy/cặp táp/
 * kính hiển vi/máy tính/mic/bảng màu/tên lửa/xe cứu hỏa và
 * dấu y tế/cân/máy bay sau ZWJ vẫn nhận mọi gốc
 * pictographic nên "🐕‍🎓"/"🏃‍🔬"/"👮‍💻"/"🐕‍⚕️" là ZWJ
 * vô hình thừa giữa hai glyph, nhìn như tên/mã thật mà khác
 * chuỗi chuẩn. Nay các thành phần nghề nghiệp trên sau ZWJ
 * chỉ thuộc dãy người/đàn ông/đàn bà (modifier màu da tùy
 * chọn trước ZWJ), fail-closed ở cả sáu client typed
 * (base-api/catalog/manage-api/envelope-strip/json-body/
 * baseapi). Dãy nghề chuẩn đủ VS16, thành phần đứng một
 * mình, tiếng Việt NFC lẫn NFD, emoji thật (gia đình,
 * modifier, cờ cặp RI, keycap), ZWNJ Ba Tư,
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
const menuRow = { id: 'M1', name: 'Danh mục', zt: '1' };
const authApp = {
  authId: 'A1',
  appId: 'BASE.BASE',
  appName: 'Quản trị cơ sở',
  domain: '',
};

const badValues = [
  '🐕\u200d🎓',
  '🍎\u200d🏫',
  '🏃\u200d🎓',
  '🏃\u{1f3fd}\u200d🔬',
  '👮\u200d💻',
  '🧒\u200d🎨',
  '👴\u200d🚀',
  '🐈\u200d🚒',
  '❤\ufe0f\u200d🎤',
  '🔥\u200d🌾',
  '🐕\u200d🍳',
  '🍋\u200d🔧',
  '🐕\u200d🏭',
  '👧\u200d💼',
  '🐕\u200d⚕\ufe0f',
  '🏃\u200d⚖\ufe0f',
  '🐕\u200d✈\ufe0f',
  'Kinh 🐕\u200d🎓',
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

describe('vòng 100 S4 thành phần nghề nghiệp sau ZWJ sai gốc fail-closed mọi đường', () => {
  it('giá trị hỏng fail sáu client + envelope, khóa hỏng fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(false);
      expect(SysModuleRowSchema.safeParse({ ...menuRow, name: bad }).success).toBe(false);
      expect(AuthAppRowSchema.safeParse({ ...authApp, appName: bad }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(TypeError);
    }
    for (const badKey of ['na🐕\u200d🎓me', 'name🏃\u200d🔬', 'na🐕\u200d⚕\ufe0fme']) {
      expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(false);
      expect(SysModuleRowSchema.safeParse({ ...menuRow, [badKey]: 'x' }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    }
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: '🐕\u200d🎓' }).success).toBe(
      false,
    );
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x🏃\u200d💻y' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: '🐕\u200d✈\ufe0f' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() => stripEnvelopeKeys({ list: [{ name: '👮\u200d💻' }] })).toThrow(TypeError);
  });

  it('giá trị/khóa hỏng ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ entity: { name: bad } })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'na🐕\u200d🎓me': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai 👨\u200d👩\u200d👧 ' +
      '🧑\u200d🎓 👨\u200d🏫 👩\u{1f3fd}\u200d🔬 🧑\u200d⚕\ufe0f ' +
      '🧑\u200d⚖\ufe0f 🧑\u200d✈\ufe0f 👨\u200d🚀 👩\u200d🚒 ' +
      '🧑\u200d🌾 🧑\u200d🍳 🧑\u200d🔧 🧑\u200d🏭 🧑\u200d💼 ' +
      '🧑\u200d💻 🧑\u200d🎤 🧑\u200d🎨 ' +
      '🎓 🏫 🌾 🍳 🔧 🏭 💼 🔬 💻 🎤 🎨 🚀 🚒 ⚕\ufe0f ⚖\ufe0f ✈\ufe0f ⚕ ⚖ ✈ ' +
      'می\u200cخواهم 👍\u{1f3fd} \u{1f1fb}\u{1f1f3} 1\ufe0f\u20e3 ' +
      'Tie\u0302\u0301ng Vie\u0323\u0302t o\u031b\u0323';
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: good,
      extra: { rows: [], zero: 0, flag: false, nothing: null, empty: '' },
    });
    expect(parsed.success).toBe(true);
    expect(SysModuleRowSchema.safeParse({ ...menuRow, name: good }).success).toBe(true);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh 🧑\u200d⚕\ufe0f' }).success,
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
