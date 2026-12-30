'use client';

import { useEffect, useRef, useState } from 'react';
import { errorText } from '@/lib/identity-text';
import { resolveSafeNextPath } from '@/lib/safe-next';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppAlert } from '@his-next/ui-web';
import { AppButton } from '@his-next/ui-web';

const SSO_URL = process.env.NEXT_PUBLIC_SSO_URL ?? 'http://127.0.0.1:5208';

/**
 * Form đăng nhập Base Web — pattern trang login SaaS admin chuẩn (Okta/Azure AD):
 * 1 form duy nhất, nhãn rõ, lỗi hiển thị cố định (role=alert), không captcha
 * (captcha đang TẮT ở bản .NET — Is_CheckChkCode=false, GetAuthCode trả 404;
 * xem ROUTE-INVENTORY.md #5, HARD-BAN).
 *
 * Xác thực qua BFF POST /api/auth/login → BaseAPI CheckPwd (AppId BASE.BASE,
 * AllowAnonymous, đã verify). Đăng nhập 1 lần ở đây mở được portal này;
 * mở portal .NET khác vẫn cần đăng nhập lại ở SSO .NET 5208,
 * nhưng ngược lại đã đăng nhập SSO rồi thì mở portal này sẽ tự vào thẳng
 * (nhận phiên SSO qua Redis — dot-96, BFF /api/auth/sso-adopt).
 */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Vòng 13 slice 2: hiện/ẩn mật khẩu tại chỗ (chuẩn đăng nhập quản trị),
  // chỉ đổi kiểu ô nhập, không gửi thêm yêu cầu nào.
  const [showPassword, setShowPassword] = useState(false);
  // Vòng 18 S2 (a11y): chỉ đánh dấu aria-invalid đúng trường trống
  // và đưa focus bàn phím về trường đó, thay vì báo lỗi cả hai trường.
  const [invalidField, setInvalidField] = useState<'username' | 'password' | null>(null);
  const usernameRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  // dot-1945: khóa submit đồng bộ — Enter trong ô nhập vẫn gửi
  // lại được, double-submit sai mật khẩu bị đếm hai lần vào
  // khóa tài khoản phía hệ thống gốc.
  const submittingRef = useRef(false);
  // Vòng 28 S4 a11y: nút gửi không tự vô hiệu bằng loading gốc
  // khi đang giữ tiêu điểm (tiêu điểm rơi về đầu trang, lỗi máy
  // chủ hiện ra mà không ai nhận) — aria-disabled + guard
  // submittingRef đúng điều kiện cũ theo mẫu vòng 25 S4b; lỗi
  // máy chủ/mạng nhận tiêu điểm qua vùng tabIndex -1, lỗi
  // trường trống vẫn về đúng trường như vòng 18 S2.
  const errorRef = useRef<HTMLDivElement | null>(null);
  const pendingErrorFocusRef = useRef(false);
  useEffect(() => {
    if (!pendingErrorFocusRef.current || loading || !error) return;
    pendingErrorFocusRef.current = false;
    errorRef.current?.focus();
  }, [error, loading]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Vòng 28 S4: đang gửi thì chặn ngay — kiểm trống chạy trước
    // sẽ ghi đè lỗi và cướp tiêu điểm giữa chừng khi người dùng
    // xóa trắng ô rồi Enter trong lúc yêu cầu đang bay.
    if (submittingRef.current) return;
    // dot-321: trống chặn tiếng Việt trong trang, không gửi đăng nhập.
    if (!username.trim()) { setInvalidField('username'); setError('Vui lòng nhập tên đăng nhập'); usernameRef.current?.focus(); return; }
    if (!password) { setInvalidField('password'); setError('Vui lòng nhập mật khẩu'); passwordRef.current?.focus(); return; }
    setInvalidField(null);
    submittingRef.current = true;
    setError(null);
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
        pendingErrorFocusRef.current = true;
        setError(errorText(json.error, 'Đăng nhập thất bại'));
        return;
      }
      // Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2865): phiên
      // hạn chế đi thẳng trang đổi mật khẩu, bỏ qua next (trang
      // đích cũng bị guard chặn).
      if (json.mustChangePassword === true) {
        router.push('/doi-mat-khau');
        router.refresh();
        return;
      }
      // dot-3395 (khôi phục dot-3405 sau khi merge vòng 9 làm mất):
      // đích next qua luật chung lib/safe-next — chỉ đường nội bộ,
      // chặn //host-lạ, scheme tuyệt đối và backslash; đẩy thẳng
      // query vào router.push là open-redirect sau đăng nhập.
      router.push(resolveSafeNextPath(searchParams.get('next')));
      router.refresh();
    } catch {
      pendingErrorFocusRef.current = true;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      {/* dot-3396 (khôi phục dot-3416 sau merge làm mất): thẻ biểu mẫu ocean, vạch nhấn đỉnh thẻ, ô nhập nền xanh rất nhạt. */}
      <div className="his-login-card relative w-full min-w-0 max-w-md overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-6 shadow-lg sm:p-8">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#073B5C] via-[#0A5C8C] to-[#1283C3]" />
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[var(--his-ocean-primary)]">
          <span aria-hidden="true" className="his-status-dot" />
          Cổng quản trị nội bộ
        </p>
        <h1 className="break-words text-xl font-bold leading-snug text-[var(--his-ocean-deep)] sm:text-2xl">Viet HIS — Quản trị dữ liệu cơ sở (Base Web)</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
          Đăng nhập để vào quản trị dữ liệu cơ sở — xác thực qua hệ thống gốc thật.
          Không dùng mã xác minh: mã xác minh đang tắt ở hệ thống (xem ghi chú dưới).
        </p>
        <form noValidate aria-label="Đăng nhập quản trị dữ liệu cơ sở" aria-busy={loading || undefined} onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          {error ? (
            <div ref={errorRef} tabIndex={-1} id="loi-dang-nhap" className="rounded-lg focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
              <AppAlert tone="danger" title="Đăng nhập thất bại">
                {error}
              </AppAlert>
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ten-dang-nhap" className="text-sm font-semibold text-[var(--his-ocean-text)]">
              Tên đăng nhập
            </label>
            <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--his-ocean-primary)]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.5c.8-3.8 3.8-5.7 7.5-5.7s6.7 1.9 7.5 5.7" /></svg>
            </span>
            <input
              ref={usernameRef}
              id="ten-dang-nhap"
              name="username"
              aria-required="true"
              aria-invalid={invalidField === 'username' ? true : undefined}
              aria-describedby={invalidField === 'username' ? 'goi-y-ten-dang-nhap loi-dang-nhap' : 'goi-y-ten-dang-nhap'}
              value={username}
              onChange={(e) => { setUsername(e.target.value); if (invalidField === 'username') setInvalidField(null); }}
              required
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Nhập tên đăng nhập"
              className="min-h-[48px] w-full min-w-0 rounded-lg border border-[var(--his-control-border)] bg-[var(--his-ocean-bg)] py-2 pl-11 pr-3.5 text-base text-[var(--his-ocean-text)] outline-none placeholder:text-[var(--his-ocean-text-muted)] focus:bg-white focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
            />
            </span>
            <p id="goi-y-ten-dang-nhap" className="text-xs leading-relaxed text-[var(--his-ocean-text-muted)]">
              Dùng tài khoản được cấp quyền quản trị dữ liệu cơ sở.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="mat-khau" className="text-sm font-semibold text-[var(--his-ocean-text)]">
              Mật khẩu
            </label>
            <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--his-ocean-primary)]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /><circle cx="12" cy="15.2" r="1.1" fill="currentColor" stroke="none" /></svg>
            </span>
            <input
              ref={passwordRef}
              id="mat-khau"
              name="password"
              aria-required="true"
              aria-invalid={invalidField === 'password' ? true : undefined}
              aria-describedby={invalidField === 'password' ? 'goi-y-mat-khau loi-dang-nhap' : 'goi-y-mat-khau'}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (invalidField === 'password') setInvalidField(null); }}
              required
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              className="min-h-[48px] w-full min-w-0 rounded-lg border border-[var(--his-control-border)] bg-[var(--his-ocean-bg)] py-2 pl-11 pr-20 text-base text-[var(--his-ocean-text)] outline-none placeholder:text-[var(--his-ocean-text-muted)] focus:bg-white focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
            />
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-[calc(50%-22px)] inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-2.5 text-sm font-semibold text-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
            >
              {showPassword ? 'Ẩn' : 'Hiện'}
            </button>
            </span>
            <p id="goi-y-mat-khau" className="text-xs leading-relaxed text-[var(--his-ocean-text-muted)]">
              Bấm “Hiện” để kiểm tra lại mật khẩu trước khi đăng nhập.
            </p>
          </div>
          <AppButton type="submit" aria-disabled={loading} aria-busy={loading || undefined} className="min-h-[48px] min-w-[44px] aria-disabled:cursor-not-allowed aria-disabled:opacity-50">
            {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </AppButton>
        </form>
        <p className="mt-4 rounded-lg border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
          Phiên đăng nhập có hiệu lực 30 phút (trượt theo thao tác), giống hệ thống đăng nhập chung. Hết phiên sẽ tự
          quay về trang này. Đăng xuất ở đây chỉ hết phiên cổng này — các cổng khác giữ
          phiên đăng nhập chung riêng của chúng cho tới khi đăng xuất ở hệ thống đăng nhập chung.
        </p>
        <div className="mt-6 border-t border-[var(--his-ocean-border)] pt-4">
          <p className="flex items-center gap-3 text-sm font-medium text-[var(--his-ocean-text-muted)]">
            <span aria-hidden="true" className="h-px flex-1 bg-[var(--his-ocean-border)]" />
            Hoặc đăng nhập ở cổng đăng nhập chung
            <span aria-hidden="true" className="h-px flex-1 bg-[var(--his-ocean-border)]" />
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <a
              href={`${SSO_URL}/Login/Index`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[48px] min-w-0 items-center justify-center gap-1.5 break-words rounded-lg border border-[var(--his-ocean-primary)] bg-white px-4 py-2 text-center text-sm font-semibold text-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)]"
            >
              <span className="min-w-0 break-words">Mở trang đăng nhập chung</span>
              <span aria-hidden="true" className="shrink-0 leading-none">↗</span>
            </a>
            <p className="text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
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
