import { describe, expect, it } from 'vitest';
import {
  AuthAppRowSchema,
  BaseApiMenuRowsSchema,
  BaseApiOperatorModelSchema,
  SysModuleRowSchema,
} from '@/lib/baseapi';

/**
 * Vòng 96 S4 web-base-web — residual vòng 95: năm client typed
 * (base-api/catalog/manage-api/envelope-strip/json-body) đã chốt
 * thành phần emoji trình bày chữ (Emoji_Presentation=false) kề
 * ZWJ thiếu VS16 và VS15 trình bày chữ kề ZWJ, nhưng baseapi.ts
 * bị bỏ sót (đúng mẫu vòng 94 đồng bộ vòng 93) nên cùng dãy hỏng
 * "🏴‍☠", "❤‍🔥", "🧑‍⚕", "🏃‍♂", "🏋‍♂️", "❤︎‍🔥" vẫn qua
 * passthrough của menu/ứng dụng/operator thành tên/mã giả hai
 * glyph nhìn như thật mà khác chuỗi chuẩn. Nay đồng bộ khối
 * vòng 95 sang baseapi.ts. Dãy chuẩn đủ VS16, gốc kèm modifier
 * thay VS16 ("🏋🏽‍♂️"), ký hiệu chữ đứng một mình (❤ ☠ ⚧ ❄
 * ⛓ ↔ ↕ 👁 🗨 ➡ ⚕ ⚖ ✈ ♀ ♂ 🏋 ⛹ 🏌 🕵 🏳, ☀︎), tiếng Việt
 * NFC lẫn NFD, emoji thật (gia đình, cờ cầu vồng/cướp biển/
 * chuyển giới, người+tóc, keycap đủ VS16, cờ cặp RI), ZWNJ Ba
 * Tư, ZWJ giữa chữ/virama Indic, tab/xuống dòng/CR, NBSP, khóa
 * tokenType/mustChangePassword/secretaryName, secret null và
 * []/0/null/false/'' thật giữ nguyên.
 */

const menuRow = { id: 'M1', name: 'Danh mục', zt: '1' };
const authApp = {
  authId: 'A1',
  appId: 'BASE.BASE',
  appName: 'Quản trị cơ sở',
  domain: '',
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

describe('vòng 96 S4 đồng bộ grapheme vòng 95 sang baseapi.ts', () => {
  it('giá trị hỏng fail ở dòng menu/ứng dụng/operator và lồng trong trường lạ', () => {
    for (const bad of badValues) {
      expect(SysModuleRowSchema.safeParse({ ...menuRow, name: bad }).success).toBe(false);
      expect(AuthAppRowSchema.safeParse({ ...authApp, appName: bad }).success).toBe(false);
      expect(
        BaseApiOperatorModelSchema.safeParse({
          userId: 'U1',
          userCode: 'NV01',
          extra: [{ note: bad }],
        }).success,
      ).toBe(false);
    }
    expect(BaseApiMenuRowsSchema.safeParse([{ ...menuRow, name: '❤\u200d🔥' }]).success).toBe(
      false,
    );
  });

  it('khóa hỏng grapheme fail', () => {
    for (const badKey of ['na❤\u200d🔥me', 'name🏃\u200d♂', 'na🏴\u200d☠me']) {
      expect(SysModuleRowSchema.safeParse({ ...menuRow, [badKey]: 'x' }).success).toBe(false);
    }
  });

  it('secret/prototype vẫn fail-closed như các client typed khác', () => {
    for (const extra of [
      { accessKey: 'x' },
      { Access_Key: '' },
      { t0ken: 'x' },
      { nested: { userPassword: 'x' } },
      { constructor: { polluted: true } },
      { 'Cоnstructor': 'x' },
      JSON.parse('{"__proto__":{"polluted":true}}') as Record<string, unknown>,
    ]) {
      expect(SysModuleRowSchema.safeParse({ ...menuRow, ...extra }).success).toBe(false);
    }
    expect(
      SysModuleRowSchema.safeParse({
        ...menuRow,
        accessKey: null,
        token: null,
        tokenType: 'Bearer',
        mustChangePassword: false,
        secretaryName: 'Thư ký',
      }).success,
    ).toBe(true);
  });

  it('giá trị thật giữ nguyên', () => {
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
    const parsed = SysModuleRowSchema.safeParse({
      ...menuRow,
      name: good,
      px: 0,
      extra: { rows: [], zero: 0, flag: false, nothing: null, empty: '' },
    });
    expect(parsed.success).toBe(true);
    expect(
      AuthAppRowSchema.safeParse({ ...authApp, appName: 'Kinh ❤\ufe0f\u200d🔥' }).success,
    ).toBe(true);
    expect(BaseApiMenuRowsSchema.safeParse([]).success).toBe(true);
    expect(BaseApiMenuRowsSchema.safeParse(null)).toEqual(
      expect.objectContaining({ success: true, data: [] }),
    );
    expect(BaseApiOperatorModelSchema.safeParse(null).success).toBe(true);
  });
});
