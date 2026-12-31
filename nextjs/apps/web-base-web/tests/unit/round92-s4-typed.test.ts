import { describe, expect, it } from 'vitest';
import { BaseApiError, parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 92 S4 web-base-web — ký tự phụ thuộc còn sót mọi
 * đường: vòng 90–91 chốt VS15/16 sai gốc, dấu tổ hợp mồ
 * côi/sau dấu câu, modifier/keycap/RI lẻ, ZWJ/ZWNJ biên và
 * U+FFFC/U+FFFD, nhưng dấu tổ hợp đặt sau VS15/16 vẫn qua
 * vì VS là Mn nên được tính là "gốc dấu chồng" ("☀︎́",
 * "❤️̣") và sau dấu bao Me ("a⃝́") — dấu trôi nổi không
 * gốc chữ như dấu mồ côi vòng 90. ZWJ/ZWNJ mới xét biên/
 * khoảng trắng/chồng nhau nên kề dấu câu/chữ số/ký hiệu
 * ("Kinh.‍Ghi", "1‍2", "€‍€"), trộn chữ với emoji
 * ("a‍👍", "👍‍a"), ZWNJ giữa emoji, ZWJ trước cờ RI/keycap
 * đều vô hình thừa, hai chuỗi nhìn giống hệt mà khác chuỗi
 * thật. Thành phần tóc emoji U+1F9B0–U+1F9B3 là thành
 * phần emoji duy nhất chưa chốt (modifier/keycap/RI/thẻ
 * tag/VS đã chốt): đứng một mình/sau chữ/sau emoji không
 * ZWJ/sau gốc không phải người ("🦰", "👍🦰", "☀‍🦰") hay
 * VS sau tóc ("🧑‍🦰️") là dãy emoji hỏng. Nay các dạng trên
 * fail-closed ở cả response bốn client, Data gửi đi và
 * body vào; tiếng Việt NFC lẫn NFD chồng dấu, emoji thật
 * (gia đình, cờ cầu vồng/cướp biển, người+tóc kể cả
 * modifier, keycap số, cờ cặp RI, modifier sau gốc emoji,
 * VS15/16), ZWNJ Ba Tư, ZWJ giữa chữ/virama Indic,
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
const moduleRow = { id: 'm1', name: 'Danh mục', zt: '1', px: 0 };

const badValues = [
  '☀\ufe0e\u0301',
  '❤\ufe0f\u0301',
  'Kinh ❤\ufe0f\u0323',
  'a\u20dd\u0301',
  'Kinh.\u200dGhi',
  'Kinh\u200d.Ghi',
  '1\u200d2',
  'Kinh.\u200cGhi',
  'Kinh\u200c.Ghi',
  'a\u200d👍',
  '👍\u200da',
  '👍\u200c👍',
  '€\u200d€',
  '👨\u200d\u{1f1fb}\u{1f1f3}',
  '1\ufe0f\u20e3\u200d👍',
  '\u{1f9b0}',
  'Kinh \u{1f9b1}',
  '👍\u{1f9b0}',
  '☀\u200d\u{1f9b0}',
  '🧑\u200d\u{1f9b0}\ufe0f',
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

describe('vòng 92 S4 dấu sau VS/Me, ZWJ/ZWNJ sai kề và tóc emoji mồ côi fail-closed mọi đường', () => {
  it('giá trị hỏng fail bốn client + envelope, khóa hỏng fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(TypeError);
    }
    for (const badKey of [
      'na.\u200dme',
      'name\u200d1',
      'na\u200c.me',
      '\u{1f9b0}',
      'na❤\ufe0f\u0301me',
    ]) {
      expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    }
    expect(SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh.\u200dmục' }).success).toBe(
      false,
    );
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: '☀\ufe0e\u0301' }).success).toBe(
      false,
    );
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x\u{1f9b0}y' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: '1\u200d2' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() => stripEnvelopeKeys({ list: [{ name: '👍\u200da' }] })).toThrow(TypeError);
  });

  it('giá trị/khóa hỏng ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ entity: { name: bad } })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'na.\u200dme': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ '\u{1f9b0}': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai ☀\ufe0e ❤\ufe0f 👨‍👩‍👧 ' +
      '🏳️\u200d🌈 🏴\u200d☠\ufe0f 🧑\u200d\u{1f9b0} ' +
      '👩\u{1f3fd}\u200d\u{1f9b1} می\u200cخواهم gia\u200dđình ' +
      'क्\u200dष 👍\u{1f3fd} \u{1f1fb}\u{1f1f3} ' +
      '1\ufe0f\u20e3 Tie\u0302\u0301ng Vie\u0323\u0302t 5\u0304';
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: good,
      extra: { rows: [], zero: 0, flag: false, nothing: null, empty: '' },
    });
    expect(parsed.success).toBe(true);
    expect(SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh mục ☀\ufe0e' }).success).toBe(
      true,
    );
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh ❤\ufe0f' }).success).toBe(
      true,
    );
    expect(MedicinePageSchema.safeParse({ rows: [], total: 0 }).success).toBe(true);
    expect(
      stripEnvelopeKeys({
        Username: '000000',
        Password: 'd41d8cd98f00b204e9800998ecf8427e',
        note: good,
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
        empty: '',
      }),
    ).toEqual({
      Username: '000000',
      Password: 'd41d8cd98f00b204e9800998ecf8427e',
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
