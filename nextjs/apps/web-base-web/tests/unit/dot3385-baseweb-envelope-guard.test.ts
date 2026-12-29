import { describe, expect, it } from 'vitest';
import { envelope, svcEnvelope } from '@/lib/baseapi';
import { catalogEnvelope } from '@/lib/catalog';
import { manageEnvelope } from '@/lib/manage-api';
import { buildSysUserPageBody } from '@/lib/users';

/**
 * dot-3385 (vòng7 slice4) — khóa envelope ngoài HOSP.API:
 * catalog.ts / manage-api.ts / users.ts / baseapi.ts (svcEnvelope).
 *
 * Client không được chèn identitySig/identityNonce/Token/OrganizeId
 * (kể cả biến thể hoa-thường — .NET bind JSON không phân biệt
 * hoa-thường) vào payload gửi upstream BaseAPI/WebAPI.Manage.
 *
 * KHÔNG ký identitySig cho BaseAPI/Manage: rà code .NET 2026-12-30,
 * IdentitySigVerifier chỉ tồn tại ở HOSP.API (5333); BaseAPI và
 * WebAPI.Manage không verify chữ ký. Ký ở đây không được kiểm,
 * chỉ phát tán nonce/sig qua upstream/log, và envelope mang sig
 * sai miền bị chuyển tiếp tới HOSP.API sẽ nhận
 * IDENTITY_SIG_INVALID. Việc ký thuộc đường HOSP.API
 * (base-api.ts), các envelope này cố ý không có
 * identitySig/identityNonce — test dưới khóa điều đó.
 */

const EVIL = {
  identitySig: 'sig-gia',
  IdentityNonce: 'nonce-gia',
  IDENTITYSIG: 'sig-gia-2',
  token: 'token-gia',
  TOKEN: 'token-gia-2',
  TokenType: 'base.api',
  OrganizeId: 'org-khac',
  ORGANIZEID: 'org-khac-2',
  organizeid: 'org-khac-3',
  AppId: 'App.Gia',
  appid: 'app.gia',
  Timestamp: '2000-01-01T00:00:00',
  timestamp: '2000-01-01 00:00:00',
};

function expectNoReservedKeys(obj: Record<string, unknown>) {
  const lower = Object.keys(obj).map((k) => k.toLowerCase());
  for (const reserved of [
    'identitysig', 'identitynonce', 'token', 'tokentype',
    'organizeid', 'appid', 'timestamp',
  ]) {
    expect(lower).not.toContain(reserved);
  }
}

describe('dot3385 catalogEnvelope', () => {
  it('bỏ mọi khóa dự trữ biến thể hoa-thường khỏi Data, giữ field hợp lệ', () => {
    const env = catalogEnvelope(' org-that ', { ...EVIL, keyword: 'x', code: 'A1' });
    expect(env['AppId']).toBe('His.NextJS');
    expect(env['OrganizeId']).toBe('org-that');
    expect(env['Data']).toEqual({ keyword: 'x', code: 'A1' });
    expectNoReservedKeys(env['Data'] as Record<string, unknown>);
  });

  it('không ký identitySig/identityNonce và OrganizeId trắng thì bỏ hẳn', () => {
    const env = catalogEnvelope('   ');
    expect('OrganizeId' in env).toBe(false);
    expect('identitySig' in env).toBe(false);
    expect('identityNonce' in env).toBe(false);
    expect('Token' in env).toBe(false);
  });

  it('Data vô hướng/mảng giữ nguyên (Data="gatjys" đã probe)', () => {
    expect(catalogEnvelope(undefined, 'gatjys')['Data']).toBe('gatjys');
    expect(catalogEnvelope(undefined, [1, 2])['Data']).toEqual([1, 2]);
  });
});

describe('dot3385 manageEnvelope', () => {
  it('bỏ khóa dự trữ khỏi Data, OrganizeId server trim, không ký sig', () => {
    const env = manageEnvelope({ ...EVIL, offset: 0, limit: 15 }, ' org-manage ');
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('org-manage');
    expect(env.Data).toEqual({ offset: 0, limit: 15 });
    expectNoReservedKeys(env.Data as Record<string, unknown>);
    expect('identitySig' in env).toBe(false);
    expect('identityNonce' in env).toBe(false);
    expect('Token' in env).toBe(false);
  });
});

describe('dot3385 buildSysUserPageBody (users.ts)', () => {
  it('khóa lạ trong opts không lọt body/Data/queryParams', () => {
    const body = buildSysUserPageBody(' org-user ', {
      offset: 0,
      limit: 10,
      keyword: 'nguyen',
      ...EVIL,
      orgId: 'org-khac',
      queryParams: { orgId: 'org-khac', identitySig: 'sig-gia' },
    } as never);
    expect(body['OrganizeId']).toBe('org-user');
    expect('identitySig' in body).toBe(false);
    expect('identityNonce' in body).toBe(false);
    expect('Token' in body).toBe(false);
    const data = body['Data'] as Record<string, unknown>;
    expectNoReservedKeys(data);
    expect(data['queryParams']).toEqual({ keyword: 'nguyen' });
    expect(JSON.stringify(body)).not.toContain('org-khac');
    expect(JSON.stringify(body)).not.toContain('sig-gia');
  });

  it('order/keyword rác runtime bị chuẩn hóa, không passthrough object', () => {
    const body = buildSysUserPageBody('org-user', {
      offset: 0,
      limit: 10,
      order: { identitySig: 'sig-gia' },
      keyword: { OrganizeId: 'org-khac' },
    } as never);
    const data = body['Data'] as Record<string, unknown>;
    expect(data['order']).toBe('asc');
    expect(data['queryParams']).toEqual({});
    expect(buildSysUserPageBody('org-user', { offset: 0, limit: 10, order: 'desc' })['Data'])
      .toMatchObject({ order: 'desc' });
  });
});

describe('dot3385 baseapi envelope/svcEnvelope', () => {
  it('envelope bỏ khóa dự trữ khỏi Data, giữ Username/Password hợp lệ', () => {
    const env = envelope({ ...EVIL, Username: '000000', Password: 'md5' });
    expect(env.Data).toEqual({ Username: '000000', Password: 'md5' });
    expect('identitySig' in env).toBe(false);
    expect('OrganizeId' in env).toBe(false);
  });

  it('svcEnvelope bỏ khóa dự trữ, org session trim, trắng rơi về org dự phòng', () => {
    const env = svcEnvelope(
      { ...EVIL, RoleIdList: ['r1'] },
      { topOrganizeId: ' org-svc ', organizeId: 'org-khac' },
    );
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('org-svc');
    expect(env.Data).toEqual({ RoleIdList: ['r1'] });
    expect('identitySig' in env).toBe(false);
    expect('identityNonce' in env).toBe(false);
    expect('Token' in env).toBe(false);

    const blank = svcEnvelope('', { topOrganizeId: '   ', organizeId: ' org-2 ' });
    expect(blank.OrganizeId).toBe('org-2');
    const fallback = svcEnvelope('', { topOrganizeId: ' ', organizeId: null });
    expect(fallback.OrganizeId).toBe('6d5752a7-234a-403e-aa1c-df8b45d3469f');
  });
});
