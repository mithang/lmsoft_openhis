import { describe, expect, it } from 'vitest';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 10 S4 — họ passthrough/secret-guard còn sót sau vòng 4-9:
 * (1) chuỗi JSON có BOM đầu: JSON.parse ném lỗi nên guard coi như
 * text thường và strip giữ nguyên văn chứa bí mật; khóa JSON trùng
 * ({"token":"x","token":null}) parse chỉ còn null nên guard sót,
 * chuỗi gốc passthrough vẫn mang bí mật.
 * (2) container không phải plain-object/mảng thường: Map/Set chứa
 * bí mật, mảng gắn thêm thuộc tính bí mật, khóa Symbol/non-enumerable,
 * String wrapper chứa JSON bí mật, instance chứa field bí mật —
 * guard chỉ quét Object.entries của object/mảng nên sót, strip trả
 * nguyên container không plain.
 * (3) lồng object/mảng cực sâu: đệ quy tràn stack (RangeError)
 * thay vì fail-closed có kiểm soát như giới hạn lớp JSON.
 * (4) khóa homoglyph IPA/Greek/Armenian/Cherokee (pɑssword/tɔken/
 * sǝcret/ʇoken/paσσword/ϲookie/cօօkie/Ꮲassword/Ꮤoken) chưa fold.
 * Sau: bí mật non-null mọi cấp fail-closed (guard/schema) và strip
 * không trả nguyên; []/0/null/false thật, bí mật null, Map/Set/Date
 * lành tính, extra lành tính (publicKey/author/shipping/monkey)
 * và tiếng Việt có dấu giữ nguyên.
 */
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};

describe('mrqc r10 s4 — BOM + khóa JSON trùng không lách guard/strip', () => {
  it('dữ liệu thật + BOM lành tính + trùng khóa lành tính giữ nguyên', () => {
    expect(hasNonNullSecretField({ ...benign, note: '\uFEFF{"xm":"Nguyễn Văn A","px":0}' })).toBe(false);
    expect(hasNonNullSecretField({ note: '{"xm":"A","xm":"B","token":null}' })).toBe(false);
    expect(hasNonNullSecretField({ note: '{"note":"\\"token\\": \\"x\\""}' })).toBe(false);
    const out = stripPayload({ ...benign, note: '\uFEFF{"xm":"Nguyễn Văn A"}' });
    expect(out).toMatchObject(benign);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục 🏥', ...benign }).success).toBe(true);
  });

  it('BOM JSON bí mật + khóa trùng bí mật-trước-null fail-closed', () => {
    for (const note of [
      '\uFEFF{"token":"x"}',
      ' \uFEFF {"apiKey":"x","xm":"A"}',
      '{"token":"x","token":null}',
      '{"meta":{"p4ssw0rd":"x","p4ssw0rd":null}}',
      '[{"cookie":"x","cookie":null}]',
    ]) {
      expect(hasNonNullSecretField({ note }), note).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note }).success, note).toBe(false);
      const out = stripPayload({ note }) as { note: string | null };
      expect(out.note ?? '', note).not.toContain('"x"');
    }
  });
});

describe('mrqc r10 s4 — container lạ không mang bí mật qua guard/strip', () => {
  it('Map/Set/Date lành tính + bí mật null giữ nguyên', () => {
    const map = new Map<string, unknown>([['xm', 'Nguyễn Văn A'], ['token', null], ['px', 0]]);
    const set = new Set([0, false, null, 'Bệnh viện 🏥']);
    const date = new Date('2027-01-01T00:00:00.000Z');
    expect(hasNonNullSecretField({ map, set, date, ...benign })).toBe(false);
    const out = stripPayload({ map, set, date }) as Record<string, unknown>;
    expect(out.map).toBe(map);
    expect(out.set).toBe(set);
    expect(out.date).toBe(date);
  });

  it('Map/Set/mảng-gắn-thuộc-tính/Symbol/non-enumerable/wrapper/instance bí mật fail-closed', () => {
    const arr: unknown[] = [1, 0, false];
    (arr as unknown as Record<string, unknown>).token = 'x';
    const sym: Record<PropertyKey, unknown> = { xm: 'A' };
    sym[Symbol('token')] = 'x';
    const hidden: Record<string, unknown> = { xm: 'A' };
    Object.defineProperty(hidden, 'apiKey', { value: 'x', enumerable: false });
    class Row { xm = 'A'; sessionId = 'x'; }
    for (const bad of [
      { meta: new Map([['token', 'x']]) },
      { meta: new Map([['meta', { apiKey: 'x' }]]) },
      { meta: new Set([{ cookie: 'x' }]) },
      { meta: arr },
      { meta: sym },
      { meta: hidden },
      { meta: new String('{"token":"x"}') },
      { meta: new Row() },
    ]) {
      expect(hasNonNullSecretField(bad)).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', ...bad }).success).toBe(false);
      const out = stripPayload(bad) as { meta: unknown };
      expect(JSON.stringify(out.meta) ?? '').not.toContain('"x"');
      // Mảng gắn thuộc tính / plain-object Symbol/non-enumerable:
      // strip bỏ phần bí mật, giữ dữ liệu thật; container lạ còn
      // lại (Map/Set/wrapper/instance) null hóa fail-closed.
      if (bad.meta === arr) expect(out.meta).toEqual([1, 0, false]);
      else if (bad.meta === sym || bad.meta === hidden) expect(out.meta).toEqual({ xm: 'A' });
      else expect(out.meta).toBeNull();
    }
  });
});

describe('mrqc r10 s4 — lồng sâu fail-closed + homoglyph còn sót', () => {
  it('lồng vừa phải thật giữ, lồng cực sâu không tràn stack', () => {
    let real: unknown = { ...benign };
    for (let i = 0; i < 10; i += 1) real = [real];
    expect(hasNonNullSecretField(real)).toBe(false);
    expect(stripPayload(real)).toEqual(real);

    let deep: unknown = { xm: 'A' };
    for (let i = 0; i < 500; i += 1) deep = [deep];
    expect(hasNonNullSecretField(deep)).toBe(true);
    expect(() => stripPayload(deep)).not.toThrow();
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta: deep }).success).toBe(false);
  });

  it('khóa IPA/Greek/Armenian/Cherokee non-null fail, null/lành tính giữ', () => {
    const keys = [
      'pɑssword', 'tɔken', 'sǝcret', 'səcret', 'ʇoken', 'siɡningKey',
      'paσσword', 'ϲookie', 'toϰen', 'cօօkie', 'տoken',
      'Ꮲassword', 'Ꮤoken',
    ];
    for (const key of keys) {
      expect(hasNonNullSecretField({ [key]: 'x' }), key).toBe(true);
      expect(hasNonNullSecretField({ [key]: null }), `${key} null`).toBe(false);
      expect(stripPayload({ xm: 'A', [key]: 'x' }), key).toEqual({ xm: 'A' });
    }
    expect(hasNonNullSecretField(benign)).toBe(false);
  });
});
