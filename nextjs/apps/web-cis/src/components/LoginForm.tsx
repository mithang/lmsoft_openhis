'use client';

import { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppAlert } from '@his-next/ui-web';
import { AppButton } from '@his-next/ui-web';
import { hasControlChar, resolveSafeNextPath, errorText } from '@/lib/text-normalize';

// dot-1597: env trắng/đệm -> mặc định/trim (trước link SSO trắng/hỏng).
// dot-1619: env không phải URL http/https (thiếu scheme, scheme lạ)
// lùi mặc định thay link hỏng/không an toàn.
const SSO_URL = (() => {
  const raw = (process.env.NEXT_PUBLIC_SSO_URL ?? '').trim().replace(/\/+$/, '');
  try {
    const u = new URL(raw);
    // dot-1640: query/fragment/userinfo từng ghép thành
    // 'http://host?x=1/Login/Index' như env URL dot-1631.
    // dot-1652: như envUrl — '?'/'#'/'@' rỗng qua kiểm tra parsed
    // nhưng ghép '/Login/Index' thành query/fragment; khoảng
    // trắng/backslash trong chuỗi thô cũng sai đích.
    const authority = raw.split('://')[1]?.split('/')[0] ?? '';
    return (u.protocol === 'http:' || u.protocol === 'https:') &&
      !u.search &&
      !u.hash &&
      !u.username &&
      !u.password &&
      !raw.includes('?') &&
      !raw.includes('#') &&
      // dot-2005: hasControlChar (charCode) thay phần ký tự điều
      // khiển trong regex cũ (lint no-control-regex) — hợp với
      // [\s\\] vẫn chặn đúng khoảng trắng/backslash/control như cũ.
      !/[\s\\]/.test(raw) &&
      !hasControlChar(raw) &&
      !authority.includes('@')
      ? u.href.replace(/\/+$/, '')
      : 'http://127.0.0.1:5208';
  } catch {
    return 'http://127.0.0.1:5208';
  }
})();

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // dot-321: trống chặn tiếng Việt trong trang, không gửi đăng nhập.
    if (!username.trim()) { setError('Vui lòng nhập tên đăng nhập'); return; }
    if (!password) { setError('Vui lòng nhập mật khẩu'); return; }
    // dot-1640: Enter đúp trước khi state loading kịp render từng
    // gửi 2 lần đăng nhập (nguy cơ khóa tài khoản như lịch sử demo).
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // dot-1578: username đệm trim trước gửi (mật khẩu giữ nguyên văn).
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok: boolean; error?: string }
        | null;
      // dot-1619: HTTP lỗi kèm ok:true không được đẩy sang trang đích
      // như đăng nhập thành công (như CisWriteForm dot-463).
      // dot-1792: ok phải đúng true — ok:'false'/1 (truthy) từng qua
      // guard như thành công; giữ nguyên văn tiền tố guard dot-1619
      // (source-lock) và chặt thêm mệnh đề !== true phía sau.
      if (!res.ok || !json?.ok || json?.ok !== true) {
        setError(errorText('Đăng nhập thất bại', json?.error));
        return;
      }
      // dot-1578: next chỉ path nội bộ (trước đây đẩy nguyên văn —
      // URL tuyệt đối/trắng thành đích redirect ngoài/trắng).
      router.push(resolveSafeNextPath(searchParams.get('next')));
      router.refresh();
    } catch {
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-md">
        <h1 className="text-xl font-bold text-slate-900">CIS — Khám chữa bệnh ngoại trú</h1>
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
              name="username"
              aria-label="Tên đăng nhập"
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
              name="password"
              aria-label="Mật khẩu"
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
              Lưu ý: cổng này nhận phiên đăng nhập chung đã đăng nhập —
              mở cổng sau khi đăng nhập SSO xong sẽ vào thẳng, không cần nhập
              lại biểu mẫu trên). Nếu chưa đăng nhập SSO, dùng biểu mẫu trên — cùng tài
              khoản, cùng hệ xác thực.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
