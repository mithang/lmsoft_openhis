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
 * dot-3293 (PREMIUM REDESIGN slice E, senior tự approve): thẻ đăng
 * nhập chia hai cột theo mẫu cổng quản trị HIS/EMR cao cấp — cột
 * dot-3341 (OCEAN tích hợp): cột thương hiệu xanh biển đậm
 * #052e47→#073b5c→#0a4d73→#0a5c8c, chữ trắng/sky-50 đạt AA tại
 * điểm sáng nhất #0a5c8c; bỏ teal/cyan/hổ phách chủ đạo.
 * dot-3322 (PREMIUM đợt 5): cột thương hiệu navy-teal sâu
 * (his-brand-panel, điểm sáng nhất #115e59) + hoa văn lưới/điểm
 * his-hero-pattern + nhịp ECG trang trí aria-hidden + thẻ tin cậy
 * kính his-trust-card + ô nhập his-input-premium (focus ring đôi)
 * + nút his-btn-premium + thẻ SSO his-sso-card; design system ở
 * globals.css. Chỉ trình bày, giữ id/aria/API/SSO/nghiệp vụ.
 * dot-3316 (PREMIUM đợt 4): lớp phủ his-hero-shade chỉ làm tối thêm
 * (đen-teal alpha .38→.12 + quầng góc ≤.16) + vòng trang trí
 * his-hero-rings + vạch hổ phách his-accent-line + thẻ kính
 * his-glass-card nâng khi rê chuột + viền trên biểu mẫu
 * his-form-accent + nút his-btn-shine; tương phản hero chỉ tăng
 * so với mốc AA dot-3308, không thể trắng-trên-trắng.
 * dot-3308 (PREMIUM đăng nhập, senior tự approve): sửa gốc rễ hero
 * khó đọc — background-size 28px trước đây áp cho CẢ lớp gradient
 * (gradient bị lát ô 28px, chữ nằm trên ô sáng/tối xen kẽ) và điểm
 * sáng nhất #0f766e cho chữ teal-200 chỉ 4,34:1, chi tiết
 * teal-50/85 chỉ 4,28:1 (dưới AA 4,5:1). Nay gradient phủ 100%
 * (chỉ lưới trang trí 28px), điểm sáng nhất hạ #115e59: chữ trắng
 * 7,58:1, teal-100 6,73:1, teal-50 7,27:1, chi tiết trên thẻ kính
 * trắng/10 là 4,98:1 — mọi chữ hero đạt AA ngay tại điểm sáng
 * nhất. Thêm huy hiệu thương hiệu, vạch nhấn hổ phách, thẻ tính
 * năng kính (điện thoại: chip gọn hiện đủ 3 ý, máy tính: thẻ đầy
 * đủ chi tiết), biểu mẫu kính mờ đổ bóng sâu, placeholder/note
 * đậm hơn đạt AA. Không đổi logic xác thực/phiên/đích chuyển.
 * thương hiệu gradient teal với dấu hiệu tin cậy đúng sự thật của hệ
 * thống (xác thực hệ thống gốc, phiên trượt 30 phút, đăng nhập chung
 * SSO), cột biểu mẫu với ô nhập/nút premium, nút hiện/ẩn mật khẩu
 * thật (chỉ đổi kiểu ô nhập tại chỗ). Style tự chứa trong file này,
 * tôn trọng prefers-reduced-motion, khổ hẹp xếp chồng không tràn
 * ngang, vùng bấm ≥44px, tiếng Việt có dấu đầy đủ. Không đổi logic
 * xác thực/phiên/đích chuyển trang, không dữ liệu giả.
 */

const LOGIN_CSS = `
.lg-fade-up{animation:lg-fade-up .5s ease-out both}
@keyframes lg-fade-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.lg-brand-grid{background-color:#052e47;background-image:linear-gradient(160deg,#052e47,#073b5c 42%,#0a4d73 74%,#0a5c8c),linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),
linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:100% 100%,28px 28px,28px 28px;background-repeat:no-repeat,repeat,repeat}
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
    'his-input-premium w-full min-w-0 py-3 pl-11 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-500';

  return (
    <main className="his-login-shell relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6">
      <style>{LOGIN_CSS}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-sky-300/20 blur-3xl"
      />
      <div className="his-login-card lg-fade-up relative grid w-full min-w-0 max-w-5xl overflow-hidden lg:grid-cols-[1.08fr_1fr]">
        {/* Cột thương hiệu: gradient + dấu hiệu tin cậy đúng sự thật hệ thống. */}
        <section className="his-brand-panel lg-brand-grid relative min-w-0 p-6 pb-16 text-white sm:p-10 sm:pb-20">
          <div aria-hidden="true" className="his-hero-pattern" />
          <div aria-hidden="true" className="his-hero-shade" />
          <div aria-hidden="true" className="his-hero-ecg">
            <svg viewBox="0 0 600 44" preserveAspectRatio="none" fill="none" aria-hidden="true">
              <path d="M0 26h90l14-14 18 24 14-10h84l14-18 20 28 14-10h92l14-14 18 24 14-10h194" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          </div>
          <div aria-hidden="true" className="his-hero-rings -right-24 -top-24 h-64 w-64" />
          <div aria-hidden="true" className="his-hero-rings -bottom-32 -left-20 h-56 w-56" />
          <div className="relative">
            {/* dot-3055: biểu tượng chung Viet HIS (dot-3039, cùng
                favicon/manifest) ở màn đầu tiên của buổi giới thiệu —
                trước đây chỉ có chữ, không nhận diện thương hiệu.
                alt rỗng vì tên hệ thống đã có ngay trong tiêu đề. */}
            <div className="flex min-w-0 items-center gap-3">
              <span className="his-logo-tile h-16 w-16 shrink-0">
                <img src="/icon.svg" alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
              </span>
              <span className="min-w-0">
                <span className="his-eyebrow-pill his-chip-glass">
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-300" />
                  Viet HIS
                </span>
                <span className="mt-2 block text-sm text-sky-50">Cổng quản trị bệnh viện</span>
              </span>
            </div>
            <h1 className="his-hero-title mt-6 break-words text-[28px] sm:text-4xl">
              Viet HIS — Quản trị bệnh viện (Base HOSP)
            </h1>
            <span aria-hidden="true" className="his-accent-line mt-4" />
            <p className="his-hero-lede mt-3 max-w-prose text-[15px] sm:text-base">
              Đăng nhập để vào quản trị bệnh viện — xác thực qua hệ thống gốc thật.
              Không dùng mã xác minh: mã xác minh đang tắt ở hệ thống (xem ghi chú dưới).
            </p>
            <ul className="mt-6 flex flex-wrap gap-2 lg:flex-col lg:gap-3">
              {TRUST_CUES.map((cue) => (
                <li key={cue.title} className="his-trust-card flex min-w-0 items-start gap-2.5 rounded-full px-3 py-2 lg:p-4">
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-inset ring-white/30 lg:mt-0.5 lg:h-7 lg:w-7"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-sky-100" fill="none" aria-hidden="true">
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
                    <span className="block text-[13px] font-semibold leading-snug text-white lg:text-sm">{cue.title}</span>
                    <span className="mt-0.5 hidden text-sm leading-relaxed text-sky-50/90 lg:block">
                      {cue.detail}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Cột biểu mẫu. */}
        <section className="his-form-panel his-form-accent min-w-0 p-6 sm:p-10">
          <p aria-hidden="true" className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#0a4d73]">Cổng quản trị · Base HOSP</p>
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
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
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
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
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
                  className="his-link-premium absolute right-1.5 top-1/2 inline-flex min-h-[44px] -translate-y-1/2 items-center justify-center bg-[#f4f9fc]/90 px-3 text-sm font-semibold text-[#073b5c] ring-1 ring-inset ring-[#dceef7] hover:bg-[#dceef7]"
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
              className="his-btn-premium his-btn-shine w-full text-base"
            >
              Đăng nhập
            </AppButton>
          </form>
          <p className="mt-4 text-[13px] leading-relaxed text-slate-600">
            Phiên đăng nhập có hiệu lực 30 phút (trượt theo thao tác), giống hệ thống đăng nhập chung. Hết phiên sẽ tự
            quay về trang này. Đăng xuất ở đây chỉ hết phiên cổng này — các cổng khác giữ
            phiên đăng nhập chung riêng của chúng cho tới khi đăng xuất ở hệ thống đăng nhập chung.
          </p>
          <div className="his-sso-card mt-6">
            <p aria-hidden="true" className="his-divider">hoặc</p>
            <p className="mt-3 text-sm font-medium text-slate-700">Hoặc đăng nhập ở cổng đăng nhập chung:</p>
            <div className="mt-3 flex flex-col gap-2">
              <a
                href={SSO_LOGIN_URL}
                target="_blank"
                rel="noreferrer"
                className="his-link-premium inline-flex min-h-[52px] items-center justify-center gap-2 border border-[#b9d6e8] bg-white px-4 py-2 text-sm font-semibold text-[#073b5c] shadow-sm hover:border-[#1283c3] hover:bg-[#f4f9fc] hover:shadow-md"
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
        </section>
      </div>
    </main>
  );
}
