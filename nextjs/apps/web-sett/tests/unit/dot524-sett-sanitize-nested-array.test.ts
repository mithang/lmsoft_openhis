import { describe, expect, it } from 'vitest';
import { sanitizeParityParams } from '@/lib/sett-parity';

// dot-524: carry dot-507/dot-519 — sanitizeParityParams phải đệ quy mảng
// lồng mảng ([[{identity}]]), strip identity mọi biến thể hoa-thường ở mọi
// độ sâu và không để __proto__/constructor/prototype client khai lọt qua.
describe('sett parity sanitize đệ quy (dot-524)', () => {
  it('strip identity trong mảng lồng mảng [[{...}]]', () => {
    expect(
      sanitizeParityParams({
        rows: [[{ OrganizeId: 'org-khac', patid: '100000' }]],
      }),
    ).toEqual({ rows: [[{ patid: '100000' }]] });
  });

  it('strip identity ở độ sâu tùy ý và cấu trúc hỗn hợp object/mảng', () => {
    expect(
      sanitizeParityParams({
        a: [[[{ UserCode: 'hacker', AppId: 'Khac', keep: 1 }]]],
        b: [{ entity: [[{ topOrganizeId: 'x', CreatorCode: 'hacker', v: 2 }]] }],
        c: [[{ LastModifierCode: 'hacker' }], [{ user: 'hacker', v: 3 }]],
      }),
    ).toEqual({
      a: [[[{ keep: 1 }]]],
      b: [{ entity: [[{ v: 2 }]] }],
      c: [[{}], [{ v: 3 }]],
    });
  });

  it('strip identity biến thể hoa-thường ở cấp sâu', () => {
    expect(
      sanitizeParityParams({
        rows: [
          [
            {
              oRgAnIzEiD: 'x',
              TOPORGANIZEID: 'x',
              USER: 'hacker',
              UserCODE: 'hacker',
              creatorCODE: 'hacker',
              LASTMODIFIERCODE: 'hacker',
              appID: 'Khac',
              keep: 'y',
            },
          ],
        ],
      }),
    ).toEqual({ rows: [[{ keep: 'y' }]] });
  });

  it('__proto__ lồng sâu không pollute prototype và không lọt vào kết quả', () => {
    const payload = JSON.parse(
      '{"rows":[[{"__proto__":{"polluted524":"x"},"keep":1}]],' +
        '"__proto__":{"polluted524":"y"}}',
    ) as Record<string, unknown>;
    const out = sanitizeParityParams(payload);
    expect(out).toEqual({ rows: [[{ keep: 1 }]] });
    expect(JSON.stringify(out)).not.toContain('polluted524');
    expect(
      ({} as Record<string, unknown>).polluted524,
    ).toBeUndefined();
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
  });

  it('strip constructor/prototype (kể cả biến thể hoa-thường) ở cấp sâu', () => {
    const payload = JSON.parse(
      '{"rows":[[{"constructor":{"prototype":{"polluted524":"x"}},' +
        '"Prototype":"y","CONSTRUCTOR":"z","keep":1}]]}',
    ) as Record<string, unknown>;
    const out = sanitizeParityParams(payload);
    expect(out).toEqual({ rows: [[{ keep: 1 }]] });
    expect(
      ({} as Record<string, unknown>).polluted524,
    ).toBeUndefined();
  });

  it('giữ nguyên dữ liệu hợp lệ: primitive lồng mảng, 0/false, mảng rỗng', () => {
    expect(
      sanitizeParityParams({
        matrix: [[1, 0], ['a', false], [null]],
        empty: [],
        nested: [[{ qty: 0, flag: false, name: 'Thuốc' }]],
        patid: '100000',
      }),
    ).toEqual({
      matrix: [[1, 0], ['a', false], [null]],
      empty: [],
      nested: [[{ qty: 0, flag: false, name: 'Thuốc' }]],
      patid: '100000',
    });
  });

  it('không mutate input gốc', () => {
    const input = { rows: [[{ OrganizeId: 'x', patid: '1' }]] };
    sanitizeParityParams(input);
    expect(input).toEqual({ rows: [[{ OrganizeId: 'x', patid: '1' }]] });
  });
});
