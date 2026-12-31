import { describe, expect, it } from 'vitest';
import { BaseApiError, parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 91 S4 web-base-web — ký tự giữ chỗ hỏng mã hóa và
 * dấu tổ hợp không gốc chữ còn sót mọi đường: vòng 83–90 đã
 * chốt điều khiển/Cf/vô hình/VS/Cn/Co và dãy grapheme hỏng
 * (VS15/16 sai gốc, dấu tổ hợp mồ côi đầu chuỗi/sau khoảng
 * trắng, modifier/keycap/RI lẻ, ZWJ/ZWNJ biên), nhưng khối
 * Specials còn sót U+FFFC (giữ chỗ đối tượng nhúng) và
 * U+FFFD (ký tự thay thế khi giải mã hỏng) — tên/mã chứa
 * chúng là dữ liệu đã hỏng mã hóa hiển thị �/trống hình mà
 * vẫn qua như chữ thật; dấu tổ hợp đặt sau dấu câu/ký hiệu/
 * emoji/chỉ báo vùng/modifier/keycap ("Kinh.\u0301",
 * "Kinh-\u0301", "👍\u0301") không có gốc chữ nên hiển thị
 * chấm vòng trôi nổi và so khớp/tìm kiếm lệch lặng như dấu
 * mồ côi vòng 90. Cùng tên/mã đó đi qua Data gửi đi/body
 * vào rồi quay lại hiển thị giả; khóa chứa � nhìn như
 * trường thật mà caller/.NET bind không khớp. Nay hai dạng
 * hỏng trên là fail-closed ở cả response bốn client, Data
 * gửi đi và body vào; tiếng Việt có dấu NFC lẫn NFD (dấu
 * tổ hợp có gốc chữ, kể cả chồng dấu), dấu sau chữ số,
 * keycap số, emoji thật (VS/modifier/cờ cặp RI/ZWJ ghép),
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
  'Kinh\ufffd',
  '\ufffd',
  'Kinh \ufffc ghi chú',
  '\ufffc',
  'Kinh.\u0301',
  'Kinh-\u0301',
  'Kinh/\u0302',
  'Kinh_\u0301',
  '(Kinh)\u0301',
  'Kinh,\u0323',
  '👍\u0301',
  '👍\u{1f3fd}\u0301',
  '\u{1f1fb}\u{1f1f3}\u0301',
  '1\ufe0f\u20e3\u0301',
  'Kinh€\u0301',
  'Kinh=\u0338',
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

describe('vòng 91 S4 ký tự giữ chỗ hỏng và dấu tổ hợp không gốc chữ fail-closed mọi đường', () => {
  it('giá trị hỏng fail bốn client + envelope, khóa hỏng fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(TypeError);
    }
    for (const badKey of ['na\ufffdme', 'name\ufffc', 'na.\u0301me', 'name-\u0301']) {
      expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    }
    expect(SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh\ufffdmục' }).success).toBe(
      false,
    );
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh.\u0301' }).success).toBe(
      false,
    );
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x\ufffcy' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh\ufffd' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() => stripEnvelopeKeys({ list: [{ name: 'Kinh-\u0301' }] })).toThrow(TypeError);
  });

  it('giá trị/khóa hỏng ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ entity: { name: bad } })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'na\ufffdme': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ 'name-\u0301': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai ☀\ufe0e ❤\ufe0f 👨‍👩‍👧 ' +
      'می‌خواهم gia\u200dđình 👍\u{1f3fd} \u{1f1fb}\u{1f1f3} ' +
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
