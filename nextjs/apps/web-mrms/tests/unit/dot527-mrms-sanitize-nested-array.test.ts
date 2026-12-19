import { describe, expect, it } from 'vitest';
import { parityEnvelope, sanitizeParityParams, stripSensitive } from '@/lib/mrms-api';

// dot-527: khóa sửa carry dot-510/519 — sanitizeParityParams đệ quy mảng
// lồng mảng; identity case-variant + __proto__ bị loại ở mọi cấp.
// Không khóa DEMO fallback/filterByOrg (chờ quyết định riêng).

describe('dot-527 sanitizeParityParams mảng lồng mảng', () => {
  it('bỏ identity trong mảng lồng 2 cấp, giữ field hợp lệ', () => {
    expect(
      sanitizeParityParams({
        rows: [[{ token: 'hacker', OrganizeId: 'org-khac', zyh: '01000' }]],
      }),
    ).toEqual({ rows: [[{ zyh: '01000' }]] });
  });

  it('bỏ identity mọi case ở mảng lồng 3 cấp + object-trong-mảng-trong-object', () => {
    expect(
      sanitizeParityParams({
        a: [[[{ TOKEN: 'x', UserCode: 'hacker', v: 1 }]]],
        entity: { list: [[{ RYGH: 'hacker', CreatorCode: 'hacker', zyh: '2' }]] },
      }),
    ).toEqual({
      a: [[[{ v: 1 }]]],
      entity: { list: [[{ zyh: '2' }]] },
    });
  });

  it('giữ nguyên primitive/null/mảng rỗng trong mảng con', () => {
    expect(
      sanitizeParityParams({
        ids: [[1, 'hai', null, true], [], [{ AppId: 'x', id: 3 }]],
        empty: [],
        name: 'Nguyen Van A',
      }),
    ).toEqual({
      ids: [[1, 'hai', null, true], [], [{ id: 3 }]],
      empty: [],
      name: 'Nguyen Van A',
    });
  });

  it('không hồi quy cấp trên/object/mảng-object (dot-244)', () => {
    expect(
      sanitizeParityParams({
        token: 'x',
        entity: { RYGH: 'hacker', zyh: '01000' },
        list: [{ organizeid: 'org-khac', id: 1 }],
      }),
    ).toEqual({ entity: { zyh: '01000' }, list: [{ id: 1 }] });
  });
});

describe('dot-527 __proto__ trong sanitizeParityParams', () => {
  it('loại __proto__ cấp trên (payload JSON.parse), không pollute', () => {
    const payload = JSON.parse('{"__proto__":{"polluted":"x"},"zyh":"1"}') as Record<
      string,
      unknown
    >;
    const out = sanitizeParityParams(payload);
    expect(out).toEqual({ zyh: '1' });
    expect(Object.prototype.hasOwnProperty.call(out, '__proto__')).toBe(false);
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('loại __proto__ trong object lồng và mảng lồng mảng', () => {
    const inner = JSON.parse('{"__proto__":{"polluted":"x"},"id":7}') as Record<
      string,
      unknown
    >;
    const out = sanitizeParityParams({ entity: inner, rows: [[inner]] });
    expect(out).toEqual({ entity: { id: 7 }, rows: [[{ id: 7 }]] });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('constructor/prototype là own property thường, không pollute, giữ nguyên', () => {
    const out = sanitizeParityParams({
      constructor: { prototype: { polluted: 'x' } },
      zyh: '1',
    });
    expect(out).toEqual({ constructor: { prototype: { polluted: 'x' } }, zyh: '1' });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('dot-527 parityEnvelope với extra mảng lồng', () => {
  it('identity client trong mảng lồng không lọt envelope, operator thắng', () => {
    const env = parityEnvelope(
      { organizeId: 'org-that', topOrganizeId: 'org-top', userCode: 'bs01' },
      'token-that',
      { rows: [[{ token: 'hacker', ORGANIZEID: 'org-khac', zyh: '01000' }]] },
    );
    expect(env.Token).toBe('token-that');
    expect(env.OrganizeId).toBe('org-that');
    expect(env.UserCode).toBe('bs01');
    expect(env.rows).toEqual([[{ zyh: '01000' }]]);
    expect(JSON.stringify(env)).not.toContain('hacker');
    expect(JSON.stringify(env)).not.toContain('org-khac');
  });
});

describe('dot-527 stripSensitive mảng lồng + __proto__', () => {
  it('strip 5 field mọi case trong mảng lồng mảng', () => {
    expect(
      stripSensitive({ rows: [[{ SFZH: '001', CardNo: '002', xm: 'A' }]] }),
    ).toEqual({ rows: [[{ xm: 'A' }]] });
  });

  it('loại __proto__ trong data trả browser, không pollute', () => {
    const inner = JSON.parse('{"__proto__":{"polluted":"x"},"xm":"A"}') as Record<
      string,
      unknown
    >;
    const out = stripSensitive({ rows: [[inner]] });
    expect(out).toEqual({ rows: [[{ xm: 'A' }]] });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
