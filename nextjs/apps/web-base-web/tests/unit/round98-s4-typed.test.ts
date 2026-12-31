import { describe, expect, it } from 'vitest';
import { BaseApiError, parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { AuthAppRowSchema, SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 98 S4 web-base-web — VS15/VS16 thừa sau gốc đã trình
 * bày emoji còn sót mọi đường: vòng 90 chốt VS sau chữ thường,
 * vòng 93 keycap thiếu VS16, vòng 95 thành phần trình bày chữ
 * kề ZWJ thiếu VS16, vòng 97 thành phần chuyên biệt sai gốc,
 * nhưng gốc Emoji_Presentation=true (🔥 😀 👍 🐕 🧑 🏴 🦽 ⬛
 * ➕) vốn đã là emoji nên VS16 sau chúng là ký tự vô hình
 * thừa, VS15 đòi trình bày chữ cho gốc không có glyph chữ
 * cũng vậy — "🔥️"/"😀︎" nhìn hệt "🔥"/"😀" mà khác chuỗi
 * chuẩn, vẫn qua passthrough/body thành tên/mã giả. Nay VS
 * chỉ hợp lệ sau gốc Emoji trình bày chữ
 * (Emoji_Presentation=false: ❤ ☀ © ™ ↔ 🏳 ☠ ⚕ ➡) hoặc
 * gốc keycap số/#/*, fail-closed ở cả sáu client typed
 * (base-api/catalog/manage-api/envelope-strip/json-body/
 * baseapi). Dãy chuẩn đủ VS16 (cờ cầu vồng/cướp biển, nhân
 * viên y tế, hướng phải, keycap), VS15 chữ thật (☀︎),
 * tiếng Việt NFC lẫn NFD, emoji thật (gia đình, người + xe
 * lăn, mèo đen, modifier, cờ cặp RI), ZWNJ Ba Tư,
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
  '🔥\ufe0f',
  '😀\ufe0f',
  '👍\ufe0f',
  '🐕\ufe0f',
  '🧑\ufe0f',
  '🏴\ufe0f',
  '🦽\ufe0f',
  '⬛\ufe0f',
  '➕\ufe0f',
  '🔥\ufe0e',
  '😀\ufe0e',
  '🏴\ufe0e',
  '🦽\ufe0e',
  'Kinh 🔥\ufe0f',
  '👨\u200d👩\u200d👧\ufe0f',
  '🧑\u200d🦽\ufe0f',
  '🐈\u200d⬛\ufe0f',
  '🔥\ufe0f\u200d🔥',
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

describe('vòng 98 S4 VS thừa sau gốc trình bày emoji fail-closed mọi đường', () => {
  it('giá trị hỏng fail sáu client + envelope, khóa hỏng fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(false);
      expect(SysModuleRowSchema.safeParse({ ...menuRow, name: bad }).success).toBe(false);
      expect(AuthAppRowSchema.safeParse({ ...authApp, appName: bad }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(TypeError);
    }
    for (const badKey of ['na🔥\ufe0fme', 'name😀\ufe0e', 'na🦽\ufe0fme']) {
      expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(false);
      expect(SysModuleRowSchema.safeParse({ ...menuRow, [badKey]: 'x' }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    }
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: '🔥\ufe0f' }).success).toBe(
      false,
    );
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x😀\ufe0ey' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: '🐕\ufe0f' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() => stripEnvelopeKeys({ list: [{ name: '🏴\ufe0f' }] })).toThrow(TypeError);
  });

  it('giá trị/khóa hỏng ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ entity: { name: bad } })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'na🔥\ufe0fme': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai 👨\u200d👩\u200d👧 ' +
      '❤\ufe0f ☀\ufe0f ☀\ufe0e ©\ufe0f ®\ufe0f ™\ufe0f ↔\ufe0f ' +
      '🏳\ufe0f\u200d🌈 🏴\u200d☠\ufe0f 🧑\u200d⚕\ufe0f ' +
      '🧑\u200d🦽\u200d➡\ufe0f 🐈\u200d⬛ 🐕\u200d🦺 ' +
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
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh ❤\ufe0f' }).success,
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
