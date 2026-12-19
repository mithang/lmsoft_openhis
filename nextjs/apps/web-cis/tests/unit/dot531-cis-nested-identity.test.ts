import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sanitizeCisInvokeArgs } from '@/lib/cis-api';

/**
 * dot-531 — nested-identity trong CIS invoke/write args.
 * Backend CisController chỉ ghi đè param identity cấp trên; entity lồng được
 * FillIdentity điền khi trống nên giá trị client khai (OrganizeId/CreatorCode
 * của org/người khác) từng lọt nguyên vẹn, phần tử mảng không được kiểm.
 * BFF strip đệ quy chỉ khóa identity/envelope rõ, giữ field nghiệp vụ lồng sâu.
 */
describe('dot-531 sanitizeCisInvokeArgs — strip identity/envelope mọi cấp', () => {
  it('cấp trên + entity lồng + case-variant đều bị bỏ', () => {
    const out = sanitizeCisInvokeArgs({
      OrganizeId: 'org-khac',
      USERCODE: 'victim',
      entity: {
        zyh: '01000',
        ORGANIZEID: 'org-khac',
        CreatorCode: 'victim',
        lastModifierName: 'Victim',
        UserId: 'u-victim',
        Token: 'fake',
        AppId: 'His.NextJS',
        OperatorOrganizeId: 'org-khac',
      },
    });
    expect(out).toEqual({ entity: { zyh: '01000' } });
  });

  it('mảng + mảng lồng mảng: phần tử sâu nhất cũng bị strip', () => {
    const out = sanitizeCisInvokeArgs({
      orderList: [
        { yzId: '1', OrganizeId: 'org-khac', creatorcode: 'victim' },
        [{ yzId: '2', topOrganizeId: 'org-khac', account: 'victim' }],
      ],
      tags: [1, 2],
    });
    expect(out).toEqual({
      orderList: [{ yzId: '1' }, [{ yzId: '2' }]],
      tags: [1, 2],
    });
  });

  it('__proto__ lồng nhau bị bỏ, không pollute prototype', () => {
    const payload = JSON.parse(
      '{"entity":{"zyh":"01000","__proto__":{"polluted":true}},"__proto__":{"polluted":true}}',
    ) as Record<string, unknown>;
    const out = sanitizeCisInvokeArgs(payload);
    expect(out).toEqual({ entity: { zyh: '01000' } });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
  });
});

describe('dot-531 giữ nguyên payload hợp lệ (đối chiếu dot-454/dot-149)', () => {
  it('entity sinh hiệu + dị ứng + khóa nghiệp vụ lồng sâu giữ nguyên', () => {
    const args = {
      entity: { zyh: '01000', rq: '2026-12-17', sj: 8 },
      allergy: { blh: '01000', xmmc: 'Penicillin' },
      inareaReq: { zyh: '01000', cwCode: 'G01', ysgh: 'bs01', ysmc: 'BS A', bq: 'K1' },
    };
    expect(sanitizeCisInvokeArgs(args)).toEqual(args);
  });

  it('null/rỗng/0/false và khóa mơ hồ nghiệp vụ không bị strip', () => {
    const args = {
      mzh: '2410221410001',
      remark: '',
      sj: 0,
      flag: false,
      note: null,
      entity: { user: 'bs01', ys: 'bs01', kscode: 'K01', yyys: 'bs02', username: 'bn' },
    };
    expect(sanitizeCisInvokeArgs(args)).toEqual(args);
  });

  it('không mutate input gốc', () => {
    const args = { entity: { zyh: '01000', OrganizeId: 'org-khac' } };
    sanitizeCisInvokeArgs(args);
    expect(args.entity.OrganizeId).toBe('org-khac');
  });

  it('invokeCis thật sự gửi Args đã sanitize (khóa tĩnh)', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/cis-api.ts'), 'utf-8');
    expect(src).toContain('Args: sanitizeCisInvokeArgs(args)');
    expect(src).not.toContain('Args: args');
  });
});
