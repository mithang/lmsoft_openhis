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
import { Platform } from 'react-native';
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

/**
 * Web: `expo-secure-store` KHÔNG hỗ trợ web — file `ExpoSecureStore.web.js`
 * của nó là `export default {};` nên `getItemAsync` throw
 * "ExpoSecureStore.default.getValueWithKeyAsync is not a function" ngay ở
 * màn gate. Dùng localStorage làm storage cho web (chuẩn Expo cho web),
 * SecureStore chỉ dùng trên native. Không lưu mật khẩu ở cả hai nơi.
 */
const webStorage: SessionStorage = {
  async getItemAsync(key) {
    try {
      return (globalThis as { localStorage?: Storage }).localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  async setItemAsync(key, value) {
    try {
      (globalThis as { localStorage?: Storage }).localStorage?.setItem(key, value);
    } catch {
      // localStorage không ghi được (private mode...) — phiên chỉ còn trong RAM.
    }
  },
  async deleteItemAsync(key) {
    try {
      (globalThis as { localStorage?: Storage }).localStorage?.removeItem(key);
    } catch {
      // Bỏ qua — key đã coi như xóa.
    }
  },
};

/** Storage mặc định theo platform (test inject storage giả qua tham số). */
const defaultStorage: SessionStorage =
  Platform.OS === 'web' ? webStorage : secureStoreStorage;

export async function saveIdentity(
  identity: Omit<VerifiedIdentity, 'verifiedAt' | 'token'>,
  storage: SessionStorage = defaultStorage,
): Promise<VerifiedIdentity> {
  // dot-1618: trim mọi field danh tính khi lưu (topOrganizeId khoảng
  // trắng quanh gửi nguyên cho Sett.API thành rỗng giả).
  const record: VerifiedIdentity = {
    userId: identity.userId.trim(),
    account: identity.account.trim(),
    topOrganizeId: identity.topOrganizeId.trim(),
    appId: identity.appId.trim(),
    verifiedAt: new Date().toISOString(),
    token: null,
  };
  await storage.setItemAsync(SESSION_KEY, JSON.stringify(record));
  return record;
}

export async function getIdentity(
  storage: SessionStorage = defaultStorage,
): Promise<VerifiedIdentity | null> {
  const raw = await storage.getItemAsync(SESSION_KEY);
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    // dot-468: chuỗi rỗng/toàn khoảng trắng không phải danh tính đã xác
    // minh — coi như chưa đăng nhập, không qua màn gate bằng phiên rỗng.
    const field = (name: string): string => {
      const v = (parsed as Record<string, unknown> | null)?.[name];
      return typeof v === 'string' ? v.trim() : '';
    };
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      field('userId') !== '' &&
      field('account') !== '' &&
      field('topOrganizeId') !== ''
    ) {
      // dot-1618: trả bản chuẩn hoá, không trả nguyên JSON đã lưu —
      // field khoảng trắng quanh trim, appId/verifiedAt sai kiểu -> '',
      // token LUÔN null (JSON lưu bị sửa thành token giả cũng không qua;
      // token thật chỉ từ AuthCenter, hiện BLOCKED F-API-01).
      return {
        userId: field('userId'),
        account: field('account'),
        topOrganizeId: field('topOrganizeId'),
        appId: field('appId'),
        verifiedAt: field('verifiedAt'),
        token: null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/** Logout: xóa sạch phiên khỏi SecureStore. */
export async function clearSession(
  storage: SessionStorage = defaultStorage,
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
