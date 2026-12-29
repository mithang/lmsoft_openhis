'use client';

import { useEffect } from 'react';

/**
 * dot-2532 review78 X-19: lỗi ở root layout không qua error.tsx;
 * thiếu file này Next hiện trang lỗi mặc định tiếng Anh. global-error
 * phải tự chứa html/body và không dựa globals.css (có thể chính là
 * thứ đã hỏng) nên dùng style nội tuyến. Chỉ hiển thị/ghi digest —
 * không message/stack/secret, đúng parity ExceptionHandleMiddleware
 * prod (thông điệp chung cho client, chi tiết ở nhật ký server).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[base-hosp] global-error-boundary', { digest: error?.digest ?? null });
  }, [error]);

  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          fontFamily: 'system-ui, sans-serif',
          color: '#0f172a',
          background: 'linear-gradient(135deg, #E3F0F7, #f1f5f9 55%, #F4F9FC)',
        }}
      >
        <main
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '2rem 1rem',
            boxSizing: 'border-box',
          }}
        >
          {/* dot-3316 premium đợt 4: thẻ kính + đầu thẻ gradient đỏ đậm
              chữ trắng (điểm sáng nhất #b91c1c, trắng 6,47:1 đạt AA),
              biểu tượng cảnh báo, vẫn tự chứa style nội tuyến vì
              globals.css có thể chính là thứ đã hỏng. */}
          <div
            style={{
              width: '100%',
              maxWidth: 560,
              boxSizing: 'border-box',
              overflow: 'hidden',
              borderRadius: 24,
              background: 'rgba(255,255,255,0.96)',
              border: '1px solid rgba(255,255,255,0.7)',
              boxShadow: '0 32px 80px -24px rgba(69,10,10,0.45)',
              paddingBottom: 28,
            }}
          >
            <div
              style={{
                background: 'linear-gradient(135deg, #450a0a, #7f1d1d 55%, #b91c1c)',
                color: '#ffffff',
                padding: '28px 24px',
              }}
            >
              <svg viewBox="0 0 24 24" width={40} height={40} fill="none" aria-hidden="true">
                <path d="M12 4 3.5 19.5h17L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M12 10v4.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                <circle cx="12" cy="17" r="1.1" fill="currentColor" />
              </svg>
              <p style={{ margin: '10px 0 0', fontSize: 11, fontWeight: 700, letterSpacing: 2, color: '#fee2e2' }}>
                BASE HOSP · QUẢN TRỊ BỆNH VIỆN
              </p>
              <p style={{ margin: '6px 0 0', fontSize: 56, fontWeight: 800, lineHeight: 1 }}>500</p>
            </div>
          <h1 style={{ margin: '24px 24px 0', fontSize: 26, fontWeight: 800 }}>Đã xảy ra lỗi</h1>
          <p style={{ margin: '10px 24px 0', fontSize: 15, lineHeight: 1.6, color: '#334155' }}>
            Xin lỗi, hệ thống xử lý ngoại lệ khi tải cổng Base HOSP. Vui lòng thử lại; nếu lỗi lặp lại, báo bộ
            phận kỹ thuật kèm mã lỗi bên dưới để đối chiếu nhật ký hệ thống.
          </p>
          {error?.digest ? (
            <p style={{ margin: '10px 24px 0', fontSize: 12, color: '#475569', overflowWrap: 'anywhere' }}>Mã lỗi: {error.digest}</p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 24,
              minHeight: 48,
              padding: '10px 22px',
              border: 0,
              borderRadius: 12,
              background: 'linear-gradient(180deg, #0A4D73, #073B5C)',
              boxShadow: '0 12px 24px -12px rgba(4,38,59,0.55)',
              color: '#fff',
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Thử lại
          </button>
          <a
            href="/"
            style={{
              marginTop: 12,
              marginLeft: 12,
              minHeight: 48,
              display: 'inline-flex',
              alignItems: 'center',
              padding: '10px 20px',
              border: '1px solid #cbd5e1',
              borderRadius: 12,
              background: '#ffffff',
              boxShadow: '0 4px 14px rgba(10,31,51,0.1)',
              color: '#1e293b',
              fontSize: 14,
              fontWeight: 500,
              textDecoration: 'none',
              boxSizing: 'border-box',
            }}
          >
            Về trang tổng quan
          </a>
          </div>
        </main>
      </body>
    </html>
  );
}
