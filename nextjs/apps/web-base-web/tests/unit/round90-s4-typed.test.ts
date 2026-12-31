import { describe, expect, it } from 'vitest';
import { BaseApiError, parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 90 S4 web-base-web — ký tự phụ thuộc mồ côi/đặt sai
 * gốc còn sót mọi đường: giá trị/khóa đã chốt điều khiển/
 * Cf/vô hình/VS1–VS14/VS17+/Cn/Co vòng 83–89, nhưng VS15/
 * VS16 được giữ cho trình bày emoji lại không xét ký tự gốc
 * nên "Kinh\ufe0f"/"Kinh\ufe0e"/"\ufe0f" nhìn như "Kinh"
 * mà khác chuỗi thật; dấu tổ hợp mồ côi đầu chuỗi/sau
 * khoảng trắng ("\u0301Kinh", "Kinh \u0301") không có ký
 * tự gốc, hiển thị chấm vòng/trôi nổi và so khớp/tìm kiếm
 * lệch lặng; modifier màu da sau chữ thường ("Kinh\U0001F3FD")
 * và keycap U+20E3 sau chữ thường là dãy emoji hỏng; chỉ
 * báo vùng (regional indicator) lẻ/thừa không thành cờ;
 * ZWNJ/ZWJ ở biên/sau khoảng trắng/chồng nhau vô hình thừa.
 * Cùng tên/mã đó đi qua Data gửi đi/body vào rồi quay lại
 * hiển thị giả; khóa dấu tổ hợp mồ côi nhìn như trường thật
 * mà caller/.NET bind không khớp. Nay dãy grapheme hỏng
 * trên là fail-closed ở cả response bốn client, Data gửi
 * đi và body vào; tiếng Việt có dấu NFC lẫn NFD (dấu tổ
 * hợp có gốc), emoji thật (☀\ufe0e, ❤\ufe0f, cờ cặp RI,
 * keycap số, modifier sau gốc emoji, ZWJ ghép gia đình,
 * ZWNJ Ba Tư, ZWJ giữa chữ vòng 72), tab/xuống dòng/CR,
 * NBSP, Password exact và []/0/null/false/'' thật giữ
 * nguyên.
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
  'Kinh\ufe0f',
  'Kinh\ufe0e',
  '\ufe0f',
  'Kinh \ufe0f',
  'Kinh\ufe0f\ufe0f',
  '1\ufe0f',
  '\u0301Kinh',
  'Kinh \u0301',
  'Kinh\t\u0302',
  'Kinh\u{1f3fd}',
  '\u{1f3fd}',
  'Kinh\u20e3',
  'Kinh \u{1f1fb}',
  '\u{1f1fb}\u{1f1f3}\u{1f1fb}',
  '\u200dKinh',
  'Kinh\u200c',
  'Kinh \u200d ghi chú',
  'Kinh\u200d\u200dghi',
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

describe('vòng 90 S4 dãy grapheme hỏng fail-closed mọi đường', () => {
  it('giá trị grapheme hỏng fail bốn client + envelope, khóa dấu mồ côi fail', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(TypeError);
    }
    for (const badKey of ['\u0301name', 'na \u0301me', 'name\u{1f3fd}']) {
      expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(false);
      expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    }
    expect(SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh\ufe0fmục' }).success).toBe(
      false,
    );
    expect(SysNationFormSchema.safeParse({ ...nationForm, mzmc: '\u0301Kinh' }).success).toBe(
      false,
    );
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x\u{1f3fd}y' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh\u200d' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() => stripEnvelopeKeys({ list: [{ name: '\u{1f1fb}' }] })).toThrow(TypeError);
  });

  it('giá trị/khóa grapheme hỏng ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(streamRequest(JSON.stringify({ entity: { name: bad } })), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ '\u0301name': 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai ☀\ufe0e ❤\ufe0f 👨‍👩‍👧 ' +
      'می‌خواهم gia\u200dđình 👍\u{1f3fd} \u{1f1fb}\u{1f1f3} ' +
      '1\ufe0f\u20e3 Tie\u0302\u0301ng Vie\u0323\u0302t';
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
