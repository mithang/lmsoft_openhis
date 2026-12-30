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
 *
 * Mẫu 3 (người dùng chọn, senior tự duyệt — docs/mau3-quyet-dinh.md):
 * đăng nhập trắng sạch, biểu mẫu hẹp hợp lý ở giữa, một điểm nhấn
 * duy nhất xanh biển đậm #003087 (nút chính, vạch trên thẻ, biểu
 * tượng kiểm chứng); cấm gradient/nhiều màu/thẻ kính/quầng sáng.
 * Dấu hiệu tin cậy đúng sự thật của hệ thống giữ nguyên văn, trình
 * bày dạng danh sách phẳng dưới biểu mẫu. Chỉ trình bày: giữ nguyên
 * id/aria/API/SSO/nghiệp vụ, vùng bấm ≥44px, tiếng Việt có dấu.
 */

const LOGIN_CSS = `
.lg-fade-up{animation:lg-fade-up .5s ease-out both}
@keyframes lg-fade-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.lg-fade-up{animation:none!important}}
`;

const TRUST_CUES = [
  {
    title: 'Xác thực qua hệ thống gốc thật',
    detail: 'Cùng tài khoản và cùng hệ xác thực với cổng đăng nhập chung của bệnh viện.',
  },
  {
    title: 'Phiên đăng nhập trượt 30 phút',
    detail: 'Phiên được gia hạn theo thao tác; hết phiên hệ thống tự quay về trang này.',
  },
  {
    title: 'Đăng nhập chung một lần',
    detail: 'Đã đăng nhập ở hệ thống chung rồi thì mở cổng này sẽ tự vào thẳng.',
  },
] as const;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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

  const inputClass =
    'min-h-[52px] w-full min-w-0 rounded-md border border-[#768692] bg-white py-3 pl-11 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-600 focus:border-[#003087] focus:ring-2 focus:ring-[#003087]/25 aria-[invalid=true]:border-red-700';

  return (
    <main className="flex min-h-dvh items-center justify-center bg-white px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6">
      <style>{LOGIN_CSS}</style>
      <div className="lg-fade-up w-full min-w-0 max-w-[26rem] border border-slate-200 border-t-4 border-t-[#003087] bg-white shadow-sm">
        {/* Mẫu 3: đầu thẻ trắng, một điểm nhấn xanh biển đậm. */}
        <section className="min-w-0 px-6 pt-6 sm:px-8 sm:pt-8">
          <div>
            {/* dot-3055: biểu tượng chung Viet HIS (dot-3039, cùng
                favicon/manifest) ở màn đầu tiên của buổi giới thiệu —
                trước đây chỉ có chữ, không nhận diện thương hiệu.
                alt rỗng vì tên hệ thống đã có ngay trong tiêu đề. */}
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#C7DFEE] bg-[#F4F9FC]">
                <img src="/icon.svg" alt="" width={48} height={48} className="h-10 w-10 shrink-0" />
              </span>
              <span className="min-w-0">
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#003087]">
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />
                  Viet HIS
                </span>
                <span className="mt-1 block text-sm text-slate-600">Cổng quản trị bệnh viện</span>
              </span>
            </div>
            <h1 className="mt-5 break-words text-[22px] font-extrabold leading-tight tracking-tight text-[#003087]">
              Viet HIS — Quản trị bệnh viện (Base HOSP)
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
              Đăng nhập để vào quản trị bệnh viện — xác thực qua hệ thống gốc thật.
              Không dùng mã xác minh: mã xác minh đang tắt ở hệ thống (xem ghi chú dưới).
            </p>
          </div>
        </section>

        {/* Biểu mẫu đăng nhập. */}
        <section className="min-w-0 px-6 pb-6 pt-6 sm:px-8 sm:pb-8">
          <p aria-hidden="true" className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#003087]">Cổng quản trị · Base HOSP</p>
          <h2 className="mt-2 text-[28px] font-extrabold tracking-tight text-slate-900">Đăng nhập</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
            Nhập tài khoản được cấp để vào cổng quản trị bệnh viện.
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
            <label className="flex flex-col gap-2 text-sm font-semibold text-slate-800">
              Tên đăng nhập
              <span className="relative block min-w-0">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
                  fill="none"
                >
                  <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
                  <path
                    d="M4.5 20c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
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
                  className={inputClass}
                />
              </span>
              {fieldError?.name === 'username' ? (
                <span id="login-username-error" className="text-sm font-normal text-red-800">{fieldError.message}</span>
              ) : null}
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold text-slate-800">
              Mật khẩu
              <span className="relative block min-w-0">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
                  fill="none"
                >
                  <rect x="5" y="10.5" width="14" height="9.5" rx="2" stroke="currentColor" strokeWidth="1.8" />
                  <path
                    d="M8 10.5V8a4 4 0 0 1 8 0v2.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <circle cx="12" cy="15.2" r="1.4" fill="currentColor" />
                </svg>
                <input
                  id="login-password"
                  placeholder="Mật khẩu đăng nhập"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }}
                  required
                  aria-required="true"
                  aria-invalid={fieldError?.name === 'password' ? true : undefined}
                  aria-describedby={fieldError?.name === 'password' ? 'login-password-error' : undefined}
                  autoComplete="current-password"
                  className={`${inputClass} pr-24`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-controls="login-password"
                  className="absolute right-1.5 top-1/2 inline-flex min-h-[44px] -translate-y-1/2 items-center justify-center bg-[#f4f9fc]/90 px-3 text-sm font-semibold text-[#003087] ring-1 ring-inset ring-[#dceef7] hover:bg-[#dceef7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                >
                  {showPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </span>
              {fieldError?.name === 'password' ? (
                <span id="login-password-error" className="text-sm font-normal text-red-800">{fieldError.message}</span>
              ) : null}
            </label>
            <AppButton
              type="submit"
              loading={loading}
              style={{ backgroundColor: '#003087' }}
              className="min-h-[52px] w-full rounded-md bg-[#003087] text-base font-semibold text-white hover:bg-[#00215C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
            >
              Đăng nhập
            </AppButton>
          </form>
          <p className="mt-4 text-[13px] leading-relaxed text-slate-600">
            Phiên đăng nhập có hiệu lực 30 phút (trượt theo thao tác), giống hệ thống đăng nhập chung. Hết phiên sẽ tự
            quay về trang này. Đăng xuất ở đây chỉ hết phiên cổng này — các cổng khác giữ
            phiên đăng nhập chung riêng của chúng cho tới khi đăng xuất ở hệ thống đăng nhập chung.
          </p>
          <div className="mt-6 border-t border-slate-200 pt-5">
            <p aria-hidden="true" className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-slate-600">hoặc</p>
            <p className="mt-3 text-sm font-medium text-slate-700">Hoặc đăng nhập ở cổng đăng nhập chung:</p>
            <div className="mt-3 flex flex-col gap-2">
              <a
                href={SSO_LOGIN_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 border border-[#003087] bg-white px-4 py-2 text-sm font-semibold text-[#003087] hover:bg-[#f0f4f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
              >
                Mở trang đăng nhập chung<span className="sr-only"> (mở tab mới)</span>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0" fill="none">
                  <path
                    d="M14 5h5v5M19 5l-7 7M9 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
              <p className="text-[13px] leading-relaxed text-slate-600">
                Lưu ý: đã đăng nhập ở hệ thống chung rồi thì mở cổng này sẽ tự vào thẳng.
                Chưa đăng nhập thì dùng biểu mẫu trên — cùng tài
                khoản, cùng hệ xác thực.
              </p>
            </div>
          </div>

            <ul className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5">
              {TRUST_CUES.map((cue) => (
                <li key={cue.title} className="flex min-w-0 items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#003087] text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none" aria-hidden="true">
                      <path
                        d="m5 12.5 4.5 4.5L19 7.5"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug text-slate-900">{cue.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-slate-600">
                      {cue.detail}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
        </section>
      </div>
    </main>
  );
}
