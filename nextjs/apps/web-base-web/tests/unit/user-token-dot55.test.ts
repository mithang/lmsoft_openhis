import { describe, expect, it } from 'vitest';
import { decodeJwtExp } from '@/lib/user-token';

/** dot-55 — test phần không cần mạng của user-token.ts (decodeJwtExp). */

function fakeJwt(exp: unknown): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ exp })).toString('base64url');
  return `${header}.${payload}.sig`;
}

describe('decodeJwtExp — đọc hạn JWT (không verify chữ ký)', () => {
  it('đọc đúng exp số', () => {
    expect(decodeJwtExp(fakeJwt(1790000000))).toBe(1790000000);
  });

  it('token sai định dạng → null', () => {
    expect(decodeJwtExp('khong-phai-jwt')).toBeNull();
    expect(decodeJwtExp('a.b')).toBeNull();
    expect(decodeJwtExp('')).toBeNull();
  });

  it('payload không phải JSON / exp không phải số → null', () => {
    const header = Buffer.from('{}').toString('base64url');
    expect(decodeJwtExp(`${header}.@@@.sig`)).toBeNull();
    expect(decodeJwtExp(fakeJwt('1790000000'))).toBeNull();
    expect(decodeJwtExp(fakeJwt(undefined))).toBeNull();
  });
});
