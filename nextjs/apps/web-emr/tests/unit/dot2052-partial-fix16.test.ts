import { describe, expect, it } from 'vitest';
import { normalizeGrid, normalizeRole, normalizeSysLog } from '@/lib/sso-admin';
// dot-2052 partial-fix16: sso-admin không hiện '[object Object]'/
// 'Infinity' ở id/tên/log/px/lưới.
describe('dot-2052 EMR sso-admin guard', () => {
  it('log/role object/không hữu hạn -> null/rỗng, scalar giữ', () => {
    const log = normalizeSysLog({ id: { a: 1 }, account: [], description: { b: 2 }, result: true });
    expect(log.id).toBe(''); expect(log.account).toBeNull(); expect(log.description).toBeNull(); expect(log.result).toBe(true);
    const role = normalizeRole({ id: 5, name: { a: 1 }, code: ' R ', px: Infinity, zt: true });
    expect(role).toMatchObject({ id: '5', name: '', code: ' R ', px: null, zt: 'true' });
  });
  it('grid số không hữu hạn lùi mặc định', () => {
    const g = normalizeGrid({ rows: [{ id: 1 }], records: Infinity, total: NaN, page: Infinity }, (r) => r);
    expect(g).toMatchObject({ records: 1, total: 1, page: 1 });
  });
});
