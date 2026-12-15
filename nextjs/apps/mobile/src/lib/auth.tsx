/**
 * AuthProvider — phiên đăng nhập mobile (React context; đủ cho session,
 * chưa cần Zustand ở skeleton này — xem docs/architecture.md § state).
 *
 * Luồng: form login → `checkPwd` (AllowAnonymous, MD5 ở `base-api.ts`) →
 * lưu danh tính đã xác minh vào SecureStore → state `identity`.
 * KHÔNG có token API cho tới khi có quyết token mobile/F-API-01 (JWT web chỉ
 * cấp qua BFF máy chủ — xem `blocked.ts`).
 * Logout xóa sạch SecureStore + token RAM.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { checkPwd } from './base-api';
import { baseApiAppId } from './env';
import {
  clearMemoryToken,
  clearSession,
  getIdentity,
  saveIdentity,
  type VerifiedIdentity,
} from './session';

export interface AuthState {
  /** null = chưa đăng nhập (hoặc phiên đã hết/không đọc được). */
  identity: VerifiedIdentity | null;
  /** true trong lúc đọc SecureStore lần đầu (splash gate). */
  initializing: boolean;
  login: (username: string, password: string) => Promise<VerifiedIdentity>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<VerifiedIdentity | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let alive = true;
    getIdentity()
      .then((saved) => {
        if (alive) setIdentity(saved);
      })
      // Đọc phiên lỗi (storage hỏng/không khả dụng) = coi như chưa đăng nhập.
      .catch(() => {
        if (alive) setIdentity(null);
      })
      .finally(() => {
        if (alive) setInitializing(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const user = await checkPwd(username.trim(), password);
    const record = await saveIdentity({
      userId: user.id,
      account: user.account,
      topOrganizeId: user.topOrganizeId,
      appId: baseApiAppId(),
    });
    setIdentity(record);
    return record;
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
    clearMemoryToken();
    setIdentity(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ identity, initializing, login, logout }),
    [identity, initializing, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (ctx === null) throw new Error('useAuth phải dùng trong <AuthProvider>');
  return ctx;
}
