'use client';

import { useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppButton } from '@his-next/ui-web';
import { resolveAdoptTarget } from '@/lib/redirect-target';

const SSO_URL = process.env.NEXT_PUBLIC_SSO_URL ?? 'http://127.0.0.1:5208';

// MRQC r75 S2: thông điệp máy chủ gạch trần "-"/" — " (cột char
// đệm) là placeholder như rỗng — lùi fallback tiếng Việt có dấu
// thay alert gạch trần (họ nameLabel vòng 74); thông điệp thật
// giữ nguyên đã trim, sai kiểu thành fallback như kiểm typeof cũ.
function nameLabel(v: unknown, fallback: string): string {
  const text = typeof v === 'string' ? v.trim() : '';
  return text === '' || text === '—' || text === '-' ? fallback : text;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  // MRQC r10 S3: chỉ ô trống khi kiểm tra tại chỗ mới aria-invalid +
  // describedby; lỗi máy chủ/mạng không đánh dấu ô nào (role=alert
  // trong AppAlert đã thông báo), trước đây cả hai ô cùng invalid.
  const [fieldError, setFieldError] = useState<'username' | 'password' | null>(null);
  const [loading, setLoading] = useState(false);
  // MRQC r14 S3: ref khóa đăng nhập — nút aria-disabled giữ focus
  // nên chặn gửi trùng tại handler (tránh khóa tài khoản).
  const loadingRef = useRef(false);
  // MRQC r34 S3: ref từng ô để lỗi trống chuyển focus về ô sai
  // đầu tiên (mẫu SysConfigClient/TinNhanClient) — trước đây chỉ
  // gắn aria-invalid/describedby mà focus vẫn ở ô/nút đang đứng,
  // người dùng bàn phím không được đưa tới ô cần sửa và không
  // nghe nhãn + mô tả lỗi của chính ô đó; gửi lại cùng lỗi thì
  // role="alert" không đổi nội dung nên không thông báo lại.
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loadingRef.current) return;
    // dot-321: trống chặn tiếng Việt trong trang, không gửi đăng nhập.
    // MRQC r79 S2: tên đăng nhập gạch trần "-"/" — " qua nameLabel
    // như giá trị bắt buộc vòng 78 — kiểm trim() cũ gửi đăng nhập
    // thật cho tên placeholder; mật khẩu giữ kiểm cũ vì "-" có
    // thể là mật khẩu thật.
    if (!nameLabel(username, '')) { setFieldError('username'); setError('Vui lòng nhập tên đăng nhập'); usernameRef.current?.focus(); return; }
    if (!password) { setFieldError('password'); setError('Vui lòng nhập mật khẩu'); passwordRef.current?.focus(); return; }
    setFieldError(null);
    setError(null);
    loadingRef.current = true;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || json?.ok !== true) {
        setError(nameLabel(json?.error, 'Đăng nhập thất bại'));
        return;
      }
      // (dot-1608) ?next= chỉ nhận path cùng origin như route adopt.
      router.push(resolveAdoptTarget(searchParams.get('next')));
      router.refresh();
    } catch {
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full min-w-0 max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-md">
        <h1 className="min-w-0 break-words [overflow-wrap:anywhere] text-xl font-bold text-slate-900">MRQC — Kiểm soát chất lượng hồ sơ bệnh án</h1>
        <p className="mt-1 min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm text-slate-600">
          Đăng nhập hệ thống — xác thực qua hệ thống gốc thật.
        </p>
        <form noValidate onSubmit={onSubmit} aria-busy={loading || undefined} className="mt-6 flex flex-col gap-4">
          {/* MRQC r49 S3: khối lỗi tự vẽ LUÔN mounted (trống
              sr-only) thay AppAlert dùng chung chỉ mount kèm nội
              dung — vùng role="alert" chèn kèm chữ không được
              thông báo tin cậy, nhất là lỗi máy chủ/mạng khi
              focus vẫn ở nút gửi; id giữ nguyên cho
              aria-describedby của ô sai. */}
          <div
            id="mrqc-login-error"
            role="alert"
            className={
              error
                ? 'flex min-w-0 items-start gap-3 break-words [overflow-wrap:anywhere] rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800'
                : 'sr-only'
            }
          >
            {error ? (
              <>
                <span aria-hidden="true" className="text-base leading-none">⛔</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Đăng nhập thất bại</p>
                  <div>{error}</div>
                </div>
              </>
            ) : (
              ''
            )}
          </div>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Tên đăng nhập<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            {/* MRQC r49 S2: enterKeyHint next/go + tắt tự viết
                hoa/sửa chính tả ô tên đăng nhập trên mobile. */}
            <input
              ref={usernameRef}
              name="username"
              value={username}
              onChange={(e) => { setUsername(e.target.value); if (fieldError === 'username') { setFieldError(null); setError(null); } }}
              required
              enterKeyHint="next"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="username"
              aria-describedby={fieldError === 'username' ? 'mrqc-login-error' : undefined}
              aria-invalid={fieldError === 'username' ? true : undefined}
              className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Mật khẩu<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            <input
              ref={passwordRef}
              name="password"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (fieldError === 'password') { setFieldError(null); setError(null); } }}
              required
              enterKeyHint="go"
              autoComplete="current-password"
              aria-describedby={fieldError === 'password' ? 'mrqc-login-error' : undefined}
              aria-invalid={fieldError === 'password' ? true : undefined}
              className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            />
          </label>
          {/* MRQC r49 S3: Label-in-Name khi bận — aria-label bắt
              đầu bằng đúng chữ đang hiện + ngữ cảnh đăng nhập.
              MRQC r70 S3: vùng status sr-only luôn mounted
              thông báo tiến trình đăng nhập (đổi tên nút đang
              giữ focus không được thông báo tin cậy, mẫu
              OrgSwitchList vòng 56) và là đích aria-describedby
              lý do khóa của nút gửi khi đang xử lý. */}
          <p id="mrqc-login-status" role="status" className="sr-only">
            {loading ? 'Đang đăng nhập, vui lòng chờ…' : ''}
          </p>
          <AppButton type="submit" aria-label={loading ? 'Đang xử lý… đăng nhập' : undefined} aria-describedby={loading ? 'mrqc-login-status' : undefined} aria-disabled={loading || undefined} aria-busy={loading || undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''}>
            {loading ? 'Đang xử lý…' : 'Đăng nhập'}
          </AppButton>
        </form>
        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="text-sm text-slate-600">Hoặc đăng nhập ở cổng đăng nhập chung rồi quay lại đây:</p>
          <div className="mt-3 flex flex-col gap-2">
            <a
              href={`${SSO_URL}/Login/Index`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            >
              Mở trang đăng nhập chung<span className="sr-only"> (mở trong thẻ mới)</span>
            </a>
            <p className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-500">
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
