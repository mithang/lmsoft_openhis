import { describe, expect, it } from 'vitest';
import { parityEnvelope, sanitizeParityParams } from '@/lib/pds-parity';

/**
 * dot-525: khóa carry dot-508/dot-519 — sanitizeParityParams phải đệ quy
 * mảng lồng mảng `[[{OrganizeId}]]` (trước đây mảng con trả nguyên, identity
 * client khai lọt upstream), kèm case-variant + khóa prototype cùng hàm.
 * Không đổi auth/allowlist/#106 (AppId PDS giữ nguyên).
 */
describe('dot-525 PDS sanitize mảng lồng mảng', () => {
  it('bỏ identity trong mảng lồng 2 cấp, giữ khóa nghiệp vụ', () => {
    expect(
      sanitizeParityParams({
        rows: [[{ OrganizeId: 'evil', UserCode: 'hacker', ypCode: 'A' }]],
      }),
    ).toEqual({ rows: [[{ ypCode: 'A' }]] });
  });

  it('đệ quy sâu hơn 2 cấp + mảng hỗn hợp primitive/object/mảng', () => {
    expect(
      sanitizeParityParams({
        deep: [[[{ TopOrganizeId: 'evil', token: 'x', qty: 2 }]]],
        mixed: [1, null, 'x', false, [{ organizeId: 'evil', code: 'B' }], { entity: { rygh: 'h', name: 'C' } }],
      }),
    ).toEqual({
      deep: [[[{ qty: 2 }]]],
      mixed: [1, null, 'x', false, [{ code: 'B' }], { entity: { name: 'C' } }],
    });
  });

  it('case-variant mọi khóa identity/envelope đều bị bỏ, kể cả trong mảng lồng', () => {
    expect(
      sanitizeParityParams({
        APPID: 'evil',
        TokenType: 'x',
        TIMESTAMP: 'x',
        rows: [[{
          ORGANIZEID: 'evil',
          topORGANIZEid: 'evil',
          USERCODE: 'hacker',
          RYGH: 'hacker',
          CreatorCode: 'hacker',
          LASTMODIFIERCODE: 'hacker',
          Token: 'x',
          ypCode: 'A',
        }]],
      }),
    ).toEqual({ rows: [[{ ypCode: 'A' }]] });
  });

  it('chặn __proto__/constructor/prototype (mọi case, mọi độ sâu), không pollute', () => {
    const payload = JSON.parse(
      '{"rows":[[{"__proto__":{"polluted":"yes"},"Constructor":{"x":1},"PROTOTYPE":{"y":2},"ypCode":"A"}]],"__proto__":{"polluted":"yes"}}',
    ) as Record<string, unknown>;
    const out = sanitizeParityParams(payload);
    expect(out).toEqual({ rows: [[{ ypCode: 'A' }]] });
    expect(Object.prototype.hasOwnProperty.call(out, '__proto__')).toBe(false);
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(
      (Object.prototype as Record<string, unknown>).polluted,
    ).toBeUndefined();
  });

  it('giữ nguyên giá trị hợp lệ null/rỗng/0/false/mảng rỗng, không mutate input', () => {
    const input = {
      keyword: '',
      page: 0,
      flag: false,
      note: null,
      empty: [],
      nested: [[], [0, '']],
      entity: { ypCode: 'A', qty: 0 },
    };
    const snapshot = JSON.parse(JSON.stringify(input)) as unknown;
    expect(sanitizeParityParams(input)).toEqual(snapshot);
    expect(input).toEqual(snapshot);
  });

  it('envelope: identity session thắng cả khi client lồng mảng, AppId PDS không đổi (#106)', () => {
    const env = parityEnvelope(
      { organizeId: 'org-session', topOrganizeId: 'top-session', userCode: '000000' },
      { rows: [[{ OrganizeId: 'evil', UserCode: 'hacker', ypCode: 'A' }]], organizeId: 'evil' },
    );
    expect(env.AppId).toBe('PDS');
    expect(env.OrganizeId).toBe('org-session');
    expect(env.TopOrganizeId).toBe('top-session');
    expect(env.UserCode).toBe('000000');
    expect(env).not.toHaveProperty('organizeId');
    expect(env.rows).toEqual([[{ ypCode: 'A' }]]);
  });
});
