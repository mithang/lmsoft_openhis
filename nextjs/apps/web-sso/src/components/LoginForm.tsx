'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppAlert } from '@his-next/ui-web';
import { AppButton } from '@his-next/ui-web';
import { resolveAdoptTarget } from '@/lib/adopt-target';

const SSO_URL = process.env.NEXT_PUBLIC_SSO_URL ?? 'http://127.0.0.1:5208';

/**
 * Form đăng nhập SSO — pattern trang login SaaS admin chuẩn (Okta/Azure AD):
 * 1 form duy nhất, nhãn rõ, lỗi hiển thị cố định (role=alert), không captcha
 * (captcha đang TẮT ở bản .NET — Is_CheckChkCode=false, GetAuthCode trả 404;
 * xem ROUTE-INVENTORY.md #5, HARD-BAN).
 *
 * Xác thực qua BFF POST /api/auth/login → BaseAPI CheckPwd (AppId His.SSO,
 * AllowAnonymous, đã verify). Đăng nhập 1 lần ở đây mở được cổng ứng dụng
 * của portal này; mở portal .NET khác vẫn cần đăng nhập lại ở SSO .NET 5208
 * vì nhận phiên SSO về Next.js cần JWT (BLOCKED-JWT).
 */
export function LoginForm() {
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
        body: JSON.stringify({ username, password }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (json.ok !== true) {
        setError(typeof json.error === 'string' && json.error.trim() ? json.error.trim() : 'Đăng nhập thất bại');
        return;
      }
      // dot-530: sanitize next cùng helper adopt — không push URL thô
      // (open-redirect //evil, javascript:, ký tự điều khiển).
      router.push(resolveAdoptTarget(searchParams.get('next')));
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
        <h1 className="text-xl font-bold text-slate-900">Viet HIS — Cổng đăng nhập tập trung (SSO)</h1>
        <p className="mt-1 text-sm text-slate-600">
          Đăng nhập 1 lần để vào cổng ứng dụng — xác thực qua hệ thống gốc thật.
          Không dùng mã xác minh: mã xác minh đang tắt ở hệ thống (xem ghi chú dưới).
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
        <p className="mt-4 text-xs text-slate-500">
          Phiên đăng nhập có hiệu lực 30 phút (trượt theo thao tác), giống hệ thống đăng nhập chung. Hết phiên sẽ tự
          quay về trang này. Đăng xuất ở đây chỉ hết phiên cổng này — các cổng khác giữ
          phiên đăng nhập chung riêng của chúng cho tới khi đăng xuất ở hệ thống đăng nhập chung.
        </p>
        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="text-sm text-slate-600">Hoặc đăng nhập ở cổng đăng nhập chung:</p>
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
              Lưu ý: phiên đăng nhập chung được nhận về cổng này (mã truy cập +
              mã truy cập dịch vụ qua hệ thống xác thực). Nếu chưa có phiên SSO, đăng nhập bằng biểu mẫu
              trên — cùng tài khoản, cùng hệ xác thực.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
