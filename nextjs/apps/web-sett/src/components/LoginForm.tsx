'use client';

import { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppAlert } from '@his-next/ui-web';
import { AppButton } from '@his-next/ui-web';
import { AccessibilityToolbar } from './AccessibilityToolbar';
import { bffErrorText, bffObject } from '@/lib/bff-envelope';
import { resolveSafeNextPath } from '@/lib/safe-next';

// dot-1664: env trắng/khoảng trắng quanh/dấu / cuối làm link SSO hỏng
// ("   /Login/Index", "//Login/Index"); trắng = mặc định như env server.
// dot-1675: env toàn "/" strip thành '' -> link tương đối /Login/Index
// sai origin; scheme lạ/thiếu host cũng về mặc định, URL thật giữ nguyên.
const SSO_URL = (() => {
  const v = (process.env.NEXT_PUBLIC_SSO_URL?.trim() || '').replace(/\/+$/, '');
  try {
    const u = new URL(v);
    if ((u.protocol === 'http:' || u.protocol === 'https:') && u.hostname) return v;
  } catch { /* về mặc định */ }
  return 'http://127.0.0.1:5208';
})();

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const busyRef = useRef(false); // dot-1692: Enter khi đang đăng nhập gửi lần 2, tốn lượt khóa tài khoản

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busyRef.current) return;
    // dot-321: trống chặn tiếng Việt trong trang, không gửi đăng nhập.
    if (!username.trim()) { setError('Vui lòng nhập tên đăng nhập'); return; }
    if (!password) { setError('Vui lòng nhập mật khẩu'); return; }
    setError(null);
    busyRef.current = true;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }), // dot-1664: không gửi khoảng trắng quanh tên đăng nhập
      });
      // dot-1611: envelope null/mảng/error object-blank không crash panel
      // lỗi; HTTP lỗi không là thành công kể cả body ok=true; next chỉ
      // path cùng origin (chống open-redirect ?next=//evil).
      const json = bffObject(await res.json().catch(() => null));
      if (!res.ok || json?.ok !== true) {
        setError(bffErrorText(json?.error, 'Đăng nhập thất bại'));
        return;
      }
      router.push(resolveSafeNextPath(searchParams.get('next')));
      router.refresh();
    } catch {
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <AccessibilityToolbar />
      </div>
      <div className="flex flex-1 items-center justify-center">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-md">
        <h1 className="text-xl font-bold text-slate-900">Sett — Kế toán viện phí</h1>
        <p className="mt-1 text-sm text-slate-600">
          Đăng nhập hệ thống — xác thực qua hệ thống gốc thật.
        </p>
        <form noValidate onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          {error ? (
            <AppAlert tone="danger" title="Đăng nhập thất bại">
              {error}
            </AppAlert>
          ) : null}
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Tên đăng nhập
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Mật khẩu
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <AppButton type="submit" loading={loading}>
            Đăng nhập
          </AppButton>
        </form>
        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="text-sm text-slate-600">Hoặc đăng nhập ở cổng SSO gốc rồi quay lại đây:</p>
          <div className="mt-3 flex flex-col gap-2">
            <a
              href={`${SSO_URL}/Login/Index`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              Mở trang đăng nhập chung
            </a>
            <p className="text-xs text-slate-500">
              Đã đăng nhập SSO rồi thì chỉ cần quay lại đây — cổng sẽ tự
              nhận phiên đăng nhập chung, không cần nhập lại tài khoản.
            </p>
          </div>
        </div>
      </div>
      </div>
    </main>
  );
}
