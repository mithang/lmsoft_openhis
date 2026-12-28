'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppAlert } from '@his-next/ui-web';
import { AppButton } from '@his-next/ui-web';
import { resolveAdoptTarget, resolveSsoLoginUrl } from '@/lib/login-target';
import { FormErrorSummary } from './DataStates'; // dot-3035

// dot-2475 (A096): URL SSO fail-closed (chỉ http/https, không userinfo;
// sai/thiếu -> 127.0.0.1:5208) thay vì ghép chuỗi thô từ env.
const SSO_LOGIN_URL = resolveSsoLoginUrl(process.env.NEXT_PUBLIC_SSO_URL);

/**
 * Form đăng nhập Base HOSP — pattern trang login SaaS admin chuẩn (Okta/Azure AD):
 * 1 form duy nhất, nhãn rõ, lỗi hiển thị cố định (role=alert), không captcha
 * (captcha đang TẮT ở bản .NET — Is_CheckChkCode=false, GetAuthCode trả 404;
 * xem ROUTE-INVENTORY.md #5, HARD-BAN).
 *
 * Xác thực qua BFF POST /api/auth/login → BaseAPI CheckPwd (AppId newtouch.base.web,
 * AllowAnonymous, đã verify). Đăng nhập 1 lần ở đây mở được portal này;
 * mở portal .NET khác vẫn cần đăng nhập lại ở SSO .NET 5208,
 * nhưng ngược lại đã đăng nhập SSO rồi thì mở portal này sẽ tự vào thẳng
 * (nhận phiên SSO qua Redis — dot-95, BFF /api/auth/sso-adopt).
 */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  // dot-2617 (review106 X-21): lỗi validate gắn từng ô như
  // BaseCrudClient dot-2614 — banner + inline + focus ô sai.
  const [fieldError, setFieldError] = useState<{ name: string; message: string } | null>(null);
  function failField(name: string, message: string) {
    setError(message);
    setFieldError({ name, message });
    requestAnimationFrame(() => document.getElementById(`login-${name}`)?.focus());
  }
  function clearFieldError(name: string) {
    setFieldError((prev) => (prev?.name === name ? null : prev));
  }
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // dot-321: trống chặn tiếng Việt trong trang, không gửi đăng nhập.
    if (!username.trim()) { failField('username', 'Vui lòng nhập tên đăng nhập'); return; }
    if (!password) { failField('password', 'Vui lòng nhập mật khẩu'); return; }
    setError(null);
    setFieldError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        mustChangePassword?: unknown;
      };
      if (json.ok !== true) {
        setError(typeof json.error === 'string' && json.error.trim() ? json.error.trim() : 'Đăng nhập thất bại');
        return;
      }
      // dot-2865 (X-26): phiên hạn chế must-change đi thẳng trang
      // đổi mật khẩu, bỏ qua next (trang đích cũng bị guard chặn).
      if (json.mustChangePassword === true) {
        router.push('/doi-mat-khau');
        router.refresh();
        return;
      }
      // dot-2475: đích next qua cùng luật IsLocalUrl như sso-adopt
      // (trước đây push thẳng -> open-redirect qua ?next=//evil).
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
        {/* dot-3055: biểu tượng chung Viet HIS (dot-3039, cùng
            favicon/manifest) ở màn đầu tiên của buổi giới thiệu —
            trước đây chỉ có chữ, không nhận diện thương hiệu.
            alt rỗng vì tên hệ thống đã có ngay trong tiêu đề. */}
        <div className="flex items-center gap-3">
          <img src="/icon.svg" alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
          <h1 className="min-w-0 text-xl font-bold text-slate-900">Viet HIS — Quản trị bệnh viện (Base HOSP)</h1>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Đăng nhập để vào quản trị bệnh viện — xác thực qua hệ thống gốc thật.
          Không dùng mã xác minh: mã xác minh đang tắt ở hệ thống (xem ghi chú dưới).
        </p>
        <form noValidate aria-label="Đăng nhập" onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          {fieldError ? (
            <FormErrorSummary
              errors={[{ fieldId: `login-${fieldError.name}`, message: fieldError.message }]}
            />
          ) : error ? (
            <AppAlert tone="danger" title="Đăng nhập thất bại">
              {error}
            </AppAlert>
          ) : null}
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Tên đăng nhập
            <input
              id="login-username"
              placeholder="Tài khoản đăng nhập"
              value={username}
              onChange={(e) => { setUsername(e.target.value); clearFieldError('username'); }}
              required
              aria-required="true"
              aria-invalid={fieldError?.name === 'username' ? true : undefined}
              aria-describedby={fieldError?.name === 'username' ? 'login-username-error' : undefined}
              autoComplete="username"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
            {fieldError?.name === 'username' ? (
              <span id="login-username-error" className="text-sm font-normal text-red-800">{fieldError.message}</span>
            ) : null}
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Mật khẩu
            <input
              id="login-password"
              placeholder="Mật khẩu đăng nhập"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }}
              required
              aria-required="true"
              aria-invalid={fieldError?.name === 'password' ? true : undefined}
              aria-describedby={fieldError?.name === 'password' ? 'login-password-error' : undefined}
              autoComplete="current-password"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
            {fieldError?.name === 'password' ? (
              <span id="login-password-error" className="text-sm font-normal text-red-800">{fieldError.message}</span>
            ) : null}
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
              href={SSO_LOGIN_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              Mở trang đăng nhập chung<span className="sr-only"> (mở tab mới)</span>
            </a>
            <p className="text-xs text-slate-500">
              Lưu ý: đã đăng nhập ở hệ thống chung rồi thì mở cổng này sẽ tự vào thẳng.
              Chưa đăng nhập thì dùng biểu mẫu trên — cùng tài
              khoản, cùng hệ xác thực.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
