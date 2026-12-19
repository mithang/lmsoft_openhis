import { describe, expect, it } from 'vitest';
import { parityEnvelope, sanitizeParityParams, stripSensitive } from '@/lib/or-api';

/**
 * dot-526 — khóa carry dot-509/dot-519 cho BFF OR:
 * sanitize đệ quy mảng lồng mảng, stripSensitive case-insensitive,
 * __proto__ trong cả hai hàm. Không khóa DEMO_ORGANIZE_ID fallback /
 * write-flag (cần quyết định riêng, ngoài vòng này).
 */
describe('dot-526 sanitizeParityParams mảng lồng mảng', () => {
  it('strip identity trong [[{…}]] và sâu hơn, giữ giá trị hợp lệ', () => {
    expect(
      sanitizeParityParams({
        list: [[{ OrganizeId: 'org-x', room: 'P1' }]],
        deep: [[[{ Token: 't', UserCode: 'hacker', id: 1 }]]],
        mixed: [1, null, 'a', [{ CreatorCode: 'hacker', ok: false }], [0, '']],
      }),
    ).toEqual({
      list: [[{ room: 'P1' }]],
      deep: [[[{ id: 1 }]]],
      mixed: [1, null, 'a', [{ ok: false }], [0, '']],
    });
  });

  it('identity mọi biến thể case ở mọi độ sâu mảng/object', () => {
    expect(
      sanitizeParityParams({
        ORGANIZEID: 'a',
        nested: { TopOrganizeId: 'b', keep: 1 },
        rows: [[{ appId: 'c', TOKEN: 'd', rygh: 'e', LastModifierCode: 'f', keep: 2 }]],
      }),
    ).toEqual({ nested: { keep: 1 }, rows: [[{ keep: 2 }]] });
  });

  it('không mutate input gốc', () => {
    const input = { list: [[{ OrganizeId: 'org-x', room: 'P1' }]] };
    sanitizeParityParams(input);
    expect(input).toEqual({ list: [[{ OrganizeId: 'org-x', room: 'P1' }]] });
  });

  it('khóa gần giống identity nhưng không thuộc set thì giữ nguyên', () => {
    expect(sanitizeParityParams({ organizeId2: 'a', tokenType2: 'b' })).toEqual({
      organizeId2: 'a',
      tokenType2: 'b',
    });
  });

  it('envelope: identity lồng mảng không ghi đè identity từ session', () => {
    const env = parityEnvelope({ organizeId: 'org-1', userCode: '000000' }, 'tok', {
      list: [[{ OrganizeId: 'org-x', UserCode: 'hacker' }]],
    });
    expect(env.OrganizeId).toBe('org-1');
    expect(env.UserCode).toBe('000000');
    expect(env.list).toEqual([[{}]]);
  });
});

describe('dot-526 stripSensitive case-insensitive', () => {
  it('strip SFZH/CardNo và mọi biến thể case, lồng object/mảng/mảng-lồng-mảng', () => {
    expect(
      stripSensitive({
        xm: 'A',
        SFZH: '1',
        CardNo: '2',
        rows: [{ SfZh: '3', CARDNO: '4', ZJH: '5', SFZ: '6', zyh: '7' }],
        deep: [[{ sfzh: '8', cardno: '9', keep: null }]],
      }),
    ).toEqual({ xm: 'A', rows: [{ zyh: '7' }], deep: [[{ keep: null }]] });
  });

  it('giữ khóa gần giống nhưng không thuộc set, giữ 0/false/rỗng', () => {
    expect(stripSensitive({ cardno2: 'a', sfzh_x: 'b', n: 0, flag: false, s: '' })).toEqual({
      cardno2: 'a',
      sfzh_x: 'b',
      n: 0,
      flag: false,
      s: '',
    });
  });

  it('primitive/null/mảng primitive qua nguyên vẹn', () => {
    expect(stripSensitive(null)).toBeNull();
    expect(stripSensitive([1, 'a', null])).toEqual([1, 'a', null]);
  });
});

describe('dot-526 __proto__ trong sanitize/stripSensitive', () => {
  it('sanitize loại __proto__ (kể cả biến thể case, lồng mảng), không pollute prototype', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted526":"x"},"a":1,"list":[[{"__proto__":{"polluted526":"y"},"b":2}]]}',
    ) as Record<string, unknown>;
    const out = sanitizeParityParams(payload);
    expect(out).toEqual({ a: 1, list: [[{ b: 2 }]] });
    expect(Object.prototype.hasOwnProperty.call(out, '__proto__')).toBe(false);
    expect(({} as Record<string, unknown>).polluted526).toBeUndefined();
    expect(sanitizeParityParams({ __PROTO__: { polluted526: 'z' }, a: 1 })).toEqual({ a: 1 });
  });

  it('stripSensitive loại __proto__ lồng nhau, không pollute prototype', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted526":"x"},"xm":"A","rows":[{"__proto__":{"polluted526":"y"},"zyh":"1"}]}',
    ) as Record<string, unknown>;
    const out = stripSensitive(payload);
    expect(out).toEqual({ xm: 'A', rows: [{ zyh: '1' }] });
    expect(Object.prototype.hasOwnProperty.call(out, '__proto__')).toBe(false);
    expect(({} as Record<string, unknown>).polluted526).toBeUndefined();
  });
});
