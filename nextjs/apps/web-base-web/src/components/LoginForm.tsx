'use client';

import { useEffect, useRef, useState } from 'react';
import { errorText } from '@/lib/identity-text';
import { resolveSafeNextPath } from '@/lib/safe-next';
import { useRouter, useSearchParams } from 'next/navigation';
// Vòng 46 S2: cảnh báo mẫu 3 trắng trong, một xanh — không nền phấn nhiều màu của hộp dùng chung.
import { Mau3Alert as AppAlert } from '@/components/Mau3Alert';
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
// Vòng 74 S3 a11y: vạch trên thẻ đăng nhập lấy Highlight hệ
// thống ở forced-colors (màu tác giả bị cưỡng bức về viền
// thường); placeholder hai ô nhập lấy GrayText hệ thống ở
// forced-colors để gợi ý không trông như dữ liệu đã nhập
// (mẫu vòng 73); liên kết đăng nhập chung có sàn đích chạm
// ngang 44px tường minh như nút gửi.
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
    <main className="flex w-full min-w-0 items-center justify-center bg-white px-0 py-2">
      {/* Vòng 35 S2 mẫu 3: thẻ trắng, vạch trên một xanh #003087, cấm gradient/thẻ nhiều màu; logic đăng nhập giữ nguyên. */}
      {/* Vòng 36 S4 mẫu 3: globals.css cũ ép thẻ đăng nhập bo góc
          16px + bóng sâu ocean qua .his-login-shell; style nội
          tuyến trả thẻ trắng phẳng viền xám, xanh đậm chỉ vạch trên. */}
      <div style={{ backgroundImage: 'none', boxShadow: 'none', borderRadius: '2px' }} className="his-login-card w-full min-w-0 max-w-md overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-6 forced-colors:border-t-[Highlight] shadow-none sm:p-8">
        <p className="mb-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold uppercase tracking-[0.14em] text-[#003087] shadow-none forced-colors:border-l-[Highlight]">
          Cổng quản trị nội bộ
        </p>
        <h1 style={{ color: '#1F2A33' }} className="break-words text-xl font-bold leading-snug text-[#1F2A33] sm:text-2xl">Viet HIS — Quản trị dữ liệu cơ sở (Base Web)</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5A6B76]">
          Đăng nhập để vào quản trị dữ liệu cơ sở — xác thực qua hệ thống gốc thật.
          Không dùng mã xác minh: mã xác minh đang tắt ở hệ thống (xem ghi chú dưới).
        </p>
        <form noValidate aria-label="Đăng nhập quản trị dữ liệu cơ sở" aria-busy={loading || undefined} onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          {/* Vòng 70 S3 a11y: hộp lỗi nhận tiêu điểm chương trình sau gửi bằng chuột nên có ring focus: thật + Highlight ép ở forced-colors; mọi viền focus-visible của biểu mẫu kèm Highlight. */}
          {error ? (
            <div ref={errorRef} tabIndex={-1} id="loi-dang-nhap" className="rounded-sm focus:outline-none focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]">
              <AppAlert tone="danger" title="Đăng nhập thất bại">
                {error}
              </AppAlert>
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ten-dang-nhap" className="text-sm font-semibold text-[#1F2A33]">
              Tên đăng nhập
            </label>
            <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#003087]">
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
              className="min-h-[48px] w-full min-w-0 rounded-sm border border-[#768692] bg-white py-2 pl-11 pr-3.5 text-base text-[#1F2A33] outline-none placeholder:text-[#5A6B76] forced-colors:placeholder:text-[GrayText] focus:bg-white focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
            />
            </span>
            <p id="goi-y-ten-dang-nhap" className="text-sm leading-relaxed text-[#5A6B76]">
              Dùng tài khoản được cấp quyền quản trị dữ liệu cơ sở.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="mat-khau" className="text-sm font-semibold text-[#1F2A33]">
              Mật khẩu
            </label>
            <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#003087]">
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
              className="min-h-[48px] w-full min-w-0 rounded-sm border border-[#768692] bg-white py-2 pl-11 pr-20 text-base text-[#1F2A33] outline-none placeholder:text-[#5A6B76] forced-colors:placeholder:text-[GrayText] focus:bg-white focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
            />
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-[calc(50%-22px)] inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm px-2.5 text-sm font-semibold text-[#003087] hover:bg-[#F0F4F5] hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]"
            >
              {showPassword ? 'Ẩn' : 'Hiện'}
            </button>
            </span>
            <p id="goi-y-mat-khau" className="text-sm leading-relaxed text-[#5A6B76]">
              Bấm “Hiện” để kiểm tra lại mật khẩu trước khi đăng nhập.
            </p>
          </div>
          {/* Vòng 62 S3 a11y: nút gửi khóa bằng aria-disabled khi đang đăng nhập lấy chữ GrayText ở forced-colors — trình duyệt không tự xám aria-disabled như disabled gốc, nếu không nút đang khóa trông như bấm được. */}
          <AppButton type="submit" aria-disabled={loading} aria-busy={loading || undefined} className="min-h-[48px] min-w-[44px] rounded-sm bg-[#003087] text-white hover:bg-[#00215C] aria-disabled:cursor-not-allowed aria-disabled:bg-[#e5e9ec] aria-disabled:text-[#425466] aria-disabled:hover:bg-[#e5e9ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] aria-disabled:forced-colors:text-[GrayText]">
            {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </AppButton>
        </form>
        <p className="mt-4 rounded-sm border border-[#D0D7DE] bg-white p-3 text-sm leading-relaxed text-[#5A6B76]">
          Phiên đăng nhập có hiệu lực 30 phút (trượt theo thao tác), giống hệ thống đăng nhập chung. Hết phiên sẽ tự
          quay về trang này. Đăng xuất ở đây chỉ hết phiên cổng này — các cổng khác giữ
          phiên đăng nhập chung riêng của chúng cho tới khi đăng xuất ở hệ thống đăng nhập chung.
        </p>
        <div className="mt-6 border-t border-[#D0D7DE] pt-4">
          {/* Vòng 79 S3 a11y: đóng residual vòng 77/78 — vạch trái dòng chữ SSO có Highlight ở forced-colors như eyebrow/liên kết SSO; liên kết SSO thêm gạch chân riêng ở forced-colors (nền/viền tác giả bị cưỡng bức, preflight bỏ underline) để nhận diện không chỉ dựa vào màu; liên kết SSO thêm sàn ngang min-w-[44px] tường minh (guard vòng 74 S3). */}
          <p className="flex min-h-[44px] w-full min-w-0 max-w-none items-center border-l-4 border-l-[#003087] bg-white pl-3 text-left text-sm font-medium text-[#5A6B76] forced-colors:border-l-[Highlight]">
            Hoặc đăng nhập ở cổng đăng nhập chung
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <a
              href={`${SSO_URL}/Login/Index`}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[48px] min-w-[44px] w-full max-w-none items-center justify-start gap-1.5 break-words rounded-sm border border-[#003087] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#003087] shadow-none hover:bg-[#F0F4F5] hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus-visible:ring-2 focus-visible:ring-[#003087] forced-colors:border-l-[Highlight] forced-colors:underline forced-colors:underline-offset-4"
            >
              <span className="min-w-0 break-words">Mở trang đăng nhập chung</span>
              <span className="sr-only"> (mở trong thẻ mới)</span>
              <span aria-hidden="true" className="shrink-0 leading-none">↗</span>
            </a>
            <p className="text-sm leading-relaxed text-[#5A6B76]">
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
