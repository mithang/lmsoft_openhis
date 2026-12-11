/**
 * Test session SecureStore qua storage giả (không chạm SecureStore thật).
 * `session.ts` nhận `SessionStorage` inject được — đúng pattern để test.
 */
import {
  clearSession,
  getIdentity,
  saveIdentity,
  SESSION_KEY,
  type SessionStorage,
} from '../session.js';

function memoryStorage(): SessionStorage & { raw(): Map<string, string> } {
  const map = new Map<string, string>();
  return {
    raw: () => map,
    getItemAsync: (key) => Promise.resolve(map.has(key) ? (map.get(key) as string) : null),
    setItemAsync: (key, value) => {
      map.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key) => {
      map.delete(key);
      return Promise.resolve();
    },
  };
}

describe('session (SecureStore)', () => {
  it('login lưu danh tính đã xác minh, token LUÔN null (chưa có token thật)', async () => {
    const storage = memoryStorage();
    const record = await saveIdentity(
      { userId: 'u-1', account: '000000', topOrganizeId: 'org-1', appId: 'His.SSO' },
      storage,
    );
    expect(record.token).toBeNull();
    expect(record.account).toBe('000000');
    expect(storage.raw().has(SESSION_KEY)).toBe(true);
    // Không lưu mật khẩu (kể cả MD5) trong session.
    expect(storage.raw().get(SESSION_KEY)).not.toMatch(/password/i);
  });

  it('đọc lại được danh tính đã lưu', async () => {
    const storage = memoryStorage();
    await saveIdentity(
      { userId: 'u-1', account: '000000', topOrganizeId: 'org-1', appId: 'His.SSO' },
      storage,
    );
    const found = await getIdentity(storage);
    expect(found?.account).toBe('000000');
    expect(found?.token).toBeNull();
  });

  it('chưa login → null; JSON hỏng → null (không crash)', async () => {
    const storage = memoryStorage();
    expect(await getIdentity(storage)).toBeNull();
    await storage.setItemAsync(SESSION_KEY, '{khong-phai-json');
    expect(await getIdentity(storage)).toBeNull();
  });

  it('logout xóa sạch session', async () => {
    const storage = memoryStorage();
    await saveIdentity(
      { userId: 'u-1', account: '000000', topOrganizeId: 'org-1', appId: 'His.SSO' },
      storage,
    );
    await clearSession(storage);
    expect(await getIdentity(storage)).toBeNull();
    expect(storage.raw().has(SESSION_KEY)).toBe(false);
  });
});
