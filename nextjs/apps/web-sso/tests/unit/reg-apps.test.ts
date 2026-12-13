import { describe, expect, it } from 'vitest';
import { authTypeLabel, normalizeRegApp } from '@/lib/baseapi';
import { decodeJwtExp } from '@/lib/user-token';

describe('reg-apps — chuẩn hóa AuthAppVO (dot-53 #58)', () => {
  it('chuẩn hóa đúng field camelCase thật từ BaseAPI', () => {
    expect(
      normalizeRegApp({
        authId: '1E9D6934-490C-4303-9D94-D192FB2EC28A',
        appId: 'His.NextJS',
        appName: 'Next.js BFF Portal',
        domain: '',
        host: '',
        authType: 2,
      }),
    ).toEqual({
      authId: '1E9D6934-490C-4303-9D94-D192FB2EC28A',
      appId: 'His.NextJS',
      appName: 'Next.js BFF Portal',
      domain: '',
      host: '',
      authType: 2,
    });
  });

  it('chấp nhận cả PascalCase (phòng khi serializer đổi casing)', () => {
    const app = normalizeRegApp({ AppId: 'His.SSO', AppName: 'SSO', AuthType: 1 });
    expect(app.appId).toBe('His.SSO');
    expect(app.appName).toBe('SSO');
    expect(app.authType).toBe(1);
    expect(app.domain).toBe('');
  });

  it('field thiếu/null thành chuỗi rỗng / null, không throw', () => {
    expect(normalizeRegApp(null)).toEqual({
      authId: '',
      appId: '',
      appName: '',
      domain: '',
      host: '',
      authType: null,
    });
    expect(normalizeRegApp({ appId: 123, authType: 'x' }).authType).toBeNull();
  });

  it('nhãn AuthType theo enum vendor (Web=1, WebApi=2)', () => {
    expect(authTypeLabel(1)).toBe('Web');
    expect(authTypeLabel(2)).toBe('WebApi');
    expect(authTypeLabel(null)).toBe('Không rõ');
    expect(authTypeLabel(99)).toContain('Không rõ');
  });
});

describe('user-token — đọc exp từ JWT (dot-53 #58)', () => {
  function fakeJwt(exp: number): string {
    const b64 = (o: unknown) =>
      Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ exp, Account: '000000' })}.sig`;
  }

  it('đọc đúng exp từ payload', () => {
    expect(decodeJwtExp(fakeJwt(1796000000))).toBe(1796000000);
  });

  it('token hỏng / không có exp trả null, không throw', () => {
    expect(decodeJwtExp('khong-phai-jwt')).toBeNull();
    expect(decodeJwtExp('a.b.c')).toBeNull();
    const b64 = (o: unknown) =>
      Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(decodeJwtExp(`${b64({})}.${b64({})}.x`)).toBeNull();
  });
});
