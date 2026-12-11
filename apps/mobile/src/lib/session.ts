/**
 * Phiên đăng nhập mobile — lưu bằng `expo-secure-store` (KHÔNG AsyncStorage).
 *
 * TRẠNG THÁI THẬT: `CheckPwd` chỉ xác minh danh tính và trả `SysUserV`
 * (id/account/topOrganizeId) — NÓ KHÔNG CẤP TOKEN. Token `OHIS:<guid>` của hệ
 * .NET do SSO/AuthCenter cấp qua luồng token (GetTokenFromApi/GetAppToken),
 * hiện BLOCKED chờ user quyết auth mobile/F-API-01 (plan §7-Q4).
 *
 * Vì vậy session lưu ở đây là "danh tính đã xác minh, chưa có token":
 * - `token: null` cho tới khi có token thật từ AuthCenter.
 * - Mọi gọi API cần JWT vẫn BLOCKED (xem `blocked.ts` + `connection.ts`).
 * - KHÔNG tự sinh token, KHÔNG lưu mật khẩu (kể cả dạng MD5) vào SecureStore.
 *
 * Logout xóa sạch key này. `TokenStore` dưới đây là bộ nhớ đệm token trong RAM
 * cho token AuthCenter tương lai — hiện luôn rỗng, chỉ để sẵn interface.
 */
import * as SecureStore from 'expo-secure-store';

export const SESSION_KEY = 'his-next.session.v1' as const;

export interface VerifiedIdentity {
  userId: string;
  account: string;
  topOrganizeId: string;
  appId: string;
  /** ISO 8601 — lúc CheckPwd trả 10000. */
  verifiedAt: string;
  /**
   * Token AuthCenter (`OHIS:<guid>`) — HIỆN LUÔN null (BLOCKED, chờ quyết
   * auth mobile/F-API-01). Không bao giờ tự gán giá trị giả ở đây.
   */
  token: string | null;
}

/** Interface lưu trữ để test được mà không cần SecureStore thật. */
export interface SessionStorage {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

const secureStoreStorage: SessionStorage = {
  getItemAsync: (key) => SecureStore.getItemAsync(key),
  setItemAsync: (key, value) => SecureStore.setItemAsync(key, value),
  deleteItemAsync: (key) => SecureStore.deleteItemAsync(key),
};

export async function saveIdentity(
  identity: Omit<VerifiedIdentity, 'verifiedAt' | 'token'>,
  storage: SessionStorage = secureStoreStorage,
): Promise<VerifiedIdentity> {
  const record: VerifiedIdentity = {
    ...identity,
    verifiedAt: new Date().toISOString(),
    token: null,
  };
  await storage.setItemAsync(SESSION_KEY, JSON.stringify(record));
  return record;
}

export async function getIdentity(
  storage: SessionStorage = secureStoreStorage,
): Promise<VerifiedIdentity | null> {
  const raw = await storage.getItemAsync(SESSION_KEY);
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as Record<string, unknown>)['userId'] === 'string' &&
      typeof (parsed as Record<string, unknown>)['account'] === 'string' &&
      typeof (parsed as Record<string, unknown>)['topOrganizeId'] === 'string'
    ) {
      return parsed as VerifiedIdentity;
    }
    return null;
  } catch {
    return null;
  }
}

/** Logout: xóa sạch phiên khỏi SecureStore. */
export async function clearSession(
  storage: SessionStorage = secureStoreStorage,
): Promise<void> {
  await storage.deleteItemAsync(SESSION_KEY);
}

/**
 * Token AuthCenter trong RAM (tương lai). Hiện luôn null — hàm này chỉ để sẵn
 * interface cho vòng mở khóa auth mobile; không cấp token giả.
 */
let _memoryToken: string | null = null;

export function getMemoryToken(): string | null {
  return _memoryToken;
}

export function setMemoryToken(token: string | null): void {
  _memoryToken = token;
}

export function clearMemoryToken(): void {
  _memoryToken = null;
}
