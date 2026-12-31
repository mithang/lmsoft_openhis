import { describe, expect, it } from 'vitest';
import { BaseApiError, parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { AuthAppRowSchema, SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 97 S4 web-base-web — thành phần ZWJ chuyên biệt sai
 * gốc còn sót mọi đường: vòng 92–93 đã chốt tóc emoji chỉ
 * sau gốc người và đầu lâu/cầu vồng/dấu chuyển giới chỉ sau
 * gốc cờ, vòng 95–96 chốt thành phần trình bày chữ kề ZWJ,
 * nhưng xe lăn tay/điện (U+1F9BD/U+1F9BC) và gậy trắng
 * (U+1F9AF) sau ZWJ chỉ thuộc dãy người/đàn ông/đàn bà
 * (modifier màu da tùy chọn), áo an toàn (U+1F9BA) chỉ
 * thuộc chó nghiệp vụ, ô đen (U+2B1B) chỉ thuộc mèo/chim
 * đen — gốc khác ("🔥‍🦽", "🧒‍🦽", "🧑‍🦺", "🐶‍⬛") là
 * ZWJ vô hình nối hai glyph thành dãy hỏng nhìn như emoji
 * thật mà khác chuỗi chuẩn, vẫn qua passthrough/body thành
 * tên/mã giả. Nay các dạng trên fail-closed ở cả sáu
 * client typed (base-api/catalog/manage-api/envelope-strip/
 * json-body/baseapi); dãy chuẩn (người/đàn ông/đàn bà kể
 * cả modifier + xe lăn/gậy, hướng phải ➡️, chó nghiệp vụ,
 * mèo/chim đen), thành phần đứng một mình (🦽 🦼 🦯 🦺
 * ⬛), tiếng Việt NFC lẫn NFD, emoji thật (gia đình, cờ
 * cầu vồng/cướp biển, keycap đủ VS16, cờ cặp RI), ZWNJ Ba
 * Tư, tab/xuống dòng/CR, NBSP, Password exact và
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
  '🔥\u200d\u{1f9bd}',
  '👍\u200d\u{1f9bc}',
  '🐶\u200d\u{1f9af}',
  '🧒\u200d\u{1f9bd}',
  '🧓\u200d\u{1f9bc}',
  '👱\u200d\u{1f9af}',
  '🧒\u{1f3fd}\u200d\u{1f9bd}',
  '👍\u{1f3fd}\u200d\u{1f9af}',
  '🧑\ufe0f\u200d\u{1f9bd}',
  '🔥\u200d\u{1f9ba}',
  '🧑\u200d\u{1f9ba}',
  '🐈\u200d\u{1f9ba}',
  '🐕\ufe0f\u200d\u{1f9ba}',
  '🔥\u200d\u{2b1b}',
  '🐶\u200d\u{2b1b}',
  '🧑\u200d\u{2b1b}',
  '👩\u{1f3fd}\u200d\u{2b1b}',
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

describe('vòng 97 S4 thành phần ZWJ chuyên biệt sai gốc fail-closed mọi đường', () => {
  it('giá trị hỏng fail sáu client + envelope, khóa hỏng fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(false);
      expect(SysModuleRowSchema.safeParse({ ...menuRow, name: bad }).success).toBe(false);
      expect(AuthAppRowSchema.safeParse({ ...authApp, appName: bad }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(TypeError);
    }
    for (const badKey of ['na🔥\u200d\u{1f9bd}me', 'name🧑\u200d\u{1f9ba}', 'na🐶\u200d\u{2b1b}me']) {
      expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(false);
      expect(SysModuleRowSchema.safeParse({ ...menuRow, [badKey]: 'x' }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    }
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: '🔥\u200d\u{1f9bd}' }).success).toBe(
      false,
    );
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x🧑\u200d\u{1f9ba}y' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: '🐶\u200d\u{2b1b}' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() => stripEnvelopeKeys({ list: [{ name: '🧒\u200d\u{1f9bd}' }] })).toThrow(TypeError);
  });

  it('giá trị/khóa hỏng ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ entity: { name: bad } })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'na🔥\u200d\u{1f9bd}me': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai 👨‍👩‍👧 ' +
      '🏳\ufe0f\u200d🌈 🏴\u200d☠\ufe0f ' +
      '🧑\u200d\u{1f9bd} 👨\u200d\u{1f9bc} 👩\u200d\u{1f9af} ' +
      '🧑\u{1f3fd}\u200d\u{1f9bd} 👨\u{1f3ff}\u200d\u{1f9bc} ' +
      '👩\u{1f3fb}\u200d\u{1f9af} ' +
      '🧑\u200d\u{1f9bd}\u200d➡\ufe0f 👨\u200d\u{1f9bc}\u200d➡\ufe0f ' +
      '🧑\u200d\u{1f9af}\u200d➡\ufe0f ' +
      '🐕\u200d\u{1f9ba} 🐈\u200d\u{2b1b} 🐦\u200d\u{2b1b} ' +
      '\u{1f9bd} \u{1f9bc} \u{1f9af} \u{1f9ba} \u{2b1b} ' +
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
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh 🐕\u200d\u{1f9ba}' }).success,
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
