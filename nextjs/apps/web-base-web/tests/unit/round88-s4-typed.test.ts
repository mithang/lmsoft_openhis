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
 * Vòng 88 S4 web-base-web — ký tự chọn biến thể (variation
 * selector) vô hình trong GIÁ TRỊ chuỗi còn sót mọi đường:
 * khóa đã chốt toàn bộ VS U+FE00–U+FE0F/U+E0100–U+E01EF từ
 * vòng 72–73 và giá trị đã chốt điều khiển/Cf/vô hình vòng
 * 83–87, nhưng giá trị mới giữ lại mọi VS vì chỉ FE0F được
 * nhắc là biến thể trình bày emoji thật. VS1–VS14
 * U+FE00–U+FE0D và VS17–VS256 U+E0100–U+E01EF là Mn mặc
 * định bị bỏ qua khi hiển thị: "Kinh\ufe00" hay
 * "Kinh\u{e0100}" nhìn giống hệt "Kinh" mà khác chuỗi thật,
 * so khớp/tìm kiếm lệch lặng thành bản ghi thiếu giả, và
 * cùng tên/mã đó đi qua Data gửi đi/body vào rồi quay lại
 * hiển thị giả. Nay VS1–VS14/VS17–VS256 trong giá trị là
 * fail-closed ở cả response bốn client, Data gửi đi và body
 * vào; VS15 U+FE0E (trình bày văn bản) và VS16 U+FE0F
 * (trình bày emoji) thật, tab/xuống dòng/CR ghi chú, NBSP,
 * ZWNJ/ZWJ, tiếng Việt có dấu, Password exact và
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
  'Kinh\ufe00',
  'Ki\ufe01nh',
  'Kinh\ufe0d',
  '\ufe00',
  'Kinh\u{e0100}',
  'Ki\u{e01ef}nh',
  '\u{e0100}',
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

describe('vòng 88 S4 variation selector vô hình trong giá trị fail-closed mọi đường', () => {
  it('giá trị VS1–VS14/VS17–VS256 fail bốn client + envelope', () => {
    for (const bad of badValues) {
      expect(NationSchema.safeParse({ ...nation, mzmc: bad }).success).toBe(
        false,
      );
      expect(() => stripEnvelopeKeys({ entity: { name: bad } })).toThrow(
        TypeError,
      );
    }
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh\ufe00mục' })
        .success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh\u{e0100}' })
        .success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({
        rows: [{ ypId: 1, note: [{ v: 'x\ufe0dy' }] }],
        total: 1,
      }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, mzmc: 'Kinh\ufe01' } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(() =>
      stripEnvelopeKeys({ list: [{ name: 'Kinh\u{e01ef}' }] }),
    ).toThrow(TypeError);
  });

  it('giá trị VS vô hình ở body vào invalid', async () => {
    for (const bad of badValues) {
      await expect(
        readJsonBody(
          streamRequest(JSON.stringify({ entity: { name: bad } })),
          1024,
        ),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
  });

  it('VS15/VS16 trình bày thật và giá trị thật giữ nguyên', async () => {
    const good =
      'Kinh\u00a0ghi chú\tmột\r\nhai ☀\ufe0e ❤\ufe0f 👨‍👩‍👧 می‌خواهم';
    const parsed = NationSchema.safeParse({
      ...nation,
      mzmc: good,
      extra: { rows: [], zero: 0, flag: false, nothing: null, empty: '' },
    });
    expect(parsed.success).toBe(true);
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, name: 'Danh mục ☀\ufe0e' })
        .success,
    ).toBe(true);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, mzmc: 'Kinh ❤\ufe0f' })
        .success,
    ).toBe(true);
    expect(MedicinePageSchema.safeParse({ rows: [], total: 0 }).success).toBe(
      true,
    );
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
