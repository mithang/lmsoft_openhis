'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppAlert } from '@his-next/ui-web';
import { AppButton } from '@his-next/ui-web';
import { firstNonEmptyText } from '@/lib/or-lookup';
import { resolveSafeNextPath, resolveSsoLoginUrl } from '@/lib/safe-next';

// dot-1885: trim/trắng=mặc định/strip '/' cuối như env server dot-1879
// (fix-forward dot-1879-verify) — helper thuần lib/safe-next.
const SSO_URL = resolveSsoLoginUrl(process.env.NEXT_PUBLIC_SSO_URL);

export function LoginForm({ initialNext }: { initialNext?: string } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // dot-321: trống chặn tiếng Việt trong trang, không gửi đăng nhập.
    if (!username.trim()) { setError('Vui lòng nhập tên đăng nhập'); return; }
    if (!password) { setError('Vui lòng nhập mật khẩu'); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // dot-1852: validate đã trim (dot-321) nhưng gửi nguyên văn —
        // tài khoản dán kèm khoảng trắng đăng nhập hỏng oan; trim tên
        // đăng nhập, mật khẩu giữ nguyên văn tuyệt đối.
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (json.ok !== true) {
        // dot-1634: error ''/toàn khoảng trắng qua ?? chặn fallback, '' còn
        // falsy nên không hiện lỗi nào -> firstNonEmptyText (dot-1615).
        setError(firstNonEmptyText(json.error, 'Đăng nhập thất bại'));
        return;
      }
      // dot-1852: `?next=` nguyên văn là open-redirect (https://evil,
      // //evil, /\evil) — bản sao sót luật resolveAdoptTarget phía adopt
      // (không dùng được ở client vì sso-adopt kéo ioredis); dùng helper
      // thuần dùng chung lib/safe-next.
      // dot-1923: `initialNext` do trang /login giải sẵn từ header nội
      // bộ `x-login-next` (deep link bị rewrite, query gốc thuộc trang
      // đích) với fallback `?next=`; chỉ khi không có prop mới đọc
      // query tại client như cũ. Vẫn qua resolveSafeNextPath lần nữa.
      router.push(resolveSafeNextPath(initialNext ?? searchParams.get('next')));
      router.refresh();
    } catch {
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-md">
        <h1 className="text-xl font-bold text-slate-900">OR — Hệ thống phòng mổ</h1>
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
              Lưu ý: nếu đã đăng nhập ở cổng đăng nhập chung rồi thì mở cổng này sẽ tự vào
              thẳng, không cần đăng nhập lại (nhận phiên SSO qua Redis).
              Chưa đăng nhập SSO thì dùng biểu mẫu trên — cùng tài khoản, cùng hệ xác
              thực.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
