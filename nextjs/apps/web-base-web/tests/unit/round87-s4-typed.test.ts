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
 * Vòng 87 S4 web-base-web — chốt giá trị chuỗi chưa đồng bộ
 * mọi đường: response bốn client đã chốt điều khiển/Cf/vô
 * hình ở giá trị từ vòng 83–84 nhưng còn sót Mongolian
 * FVS/MVS U+180B–U+180F, dấu phân dòng/đoạn U+2028/U+2029
 * và braille blank U+2800 trống hình (khóa đã chốt vòng
 * 85–86; U+180E là Cf nên khóa/giá trị response đã chốt),
 * nên tên/mã chứa các
 * ký tự đó vẫn qua passthrough thành chữ giả/trống giả.
 * Ngược lại Data gửi đi (envelope-strip) và body vào
 * (json-body) mới chốt khóa + surrogate lẻ ở giá trị, nên
 * giá trị "Ki\u200bnh"/"a\u0000b"/bidi override vẫn đi
 * upstream nguyên văn rồi quay lại hiển thị giả. Nay cùng
 * một tập giá trị fail-closed ở cả response bốn client,
 * Data gửi đi và body vào; tab/xuống dòng/CR ghi chú, NBSP,
 * ZWNJ/ZWJ, biến thể emoji, tiếng Việt có dấu, Password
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
const moduleRow = { id: 'm1', name: 'Danh mục', zt: '1', px: 0 };

// Ký tự giá trị đã chốt response vòng 83–84 (đường gửi/body
// còn sót) cộng phần sót cả response vòng này.
const badValues = [
  'Ki\u0000nh',
  'Ki\u0007nh',
  'Ki\u007fnh',
  'Ki\u0085nh',
  'Ki\u202enh',
  'Ki\u200bnh',
  'Ki\u00adnh',
  'Ki\ufeffnh',
  'Ki\u034fnh',
  'Ki\u3164nh',
  'Ki\ufdd0nh',
  'Ki\ufffenh',
  'Ki\u180bnh',
  'Ki\u180cnh',
  'Ki\u180dnh',
  'Ki\u180enh',
  'Ki\u180fnh',
  'Ki\u2028nh',
  'Ki\u2029nh',
  'Ki\u2800nh',
  '\u2800',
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

describe('vòng 87 S4 giá trị chuỗi điều khiển/vô hình fail-closed mọi đường', () => {
  it('giá trị xấu mọi cấp fail bốn client + envelope', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(
        false,
      );
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(
        TypeError,
      );
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh\u180emục' })
        .success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh\u2028' })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x\u2800y' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh\u2029' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() =>
      stripEnvelopeKeys({ list: [{ name: 'Kinh\u200b' }] }),
    ).toThrow(TypeError);
  });

  it('khóa U+180E (Cf) fail mọi đường', async () => {
    const badKey = 'na\u180eme';
    expect(NationSchema.safeParse({ ...nation, [badKey]: 'x' }).success).toBe(
      false,
    );
    expect(() => stripEnvelopeKeys({ [badKey]: 'x' })).toThrow(TypeError);
    await expect(
      readJsonBody(streamRequest(JSON.stringify({ [badKey]: 'x' })), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });

  it('giá trị xấu ở body vào invalid, giá trị thật giữ nguyên', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(
          streamRequest(JSON.stringify({ entity: { name: bad } })),
          1024,
        ),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(
        streamRequest(
          JSON.stringify({
            name: 'Kinh\u00a0ghi chú\tmột\r\nhai 👨‍👩‍👧 ❤️ می‌خواهم',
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
        name: 'Kinh\u00a0ghi chú\tmột\r\nhai 👨‍👩‍👧 ❤️ می‌خواهم',
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
        empty: '',
      },
    });
  });

  it('giá trị thật giữ nguyên ở response/envelope', () => {
    const good = 'Kinh\u00a0ghi chú\tmột\r\nhai 👨‍👩‍👧 ❤️ می‌خواهم';
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: good,
      extra: { rows: [], zero: 0, flag: false, nothing: null, empty: '' },
    });
    expect(parsed.success).toBe(true);
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh mục 😀' })
        .success,
    ).toBe(true);
    expect(MedicinePageSchema.safeParse({ rows: [], total: 0 }).success).toBe(
      true,
    );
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
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh' } },
        SysNationFormSchema,
      ),
    ).toEqual({ ...nationForm, mzmc: 'Kinh' });
  });
});
