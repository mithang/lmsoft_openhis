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
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', color: '#0f172a' }}>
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
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, letterSpacing: 1, color: '#0f766e' }}>500</p>
          <h1 style={{ margin: '4px 0 0', fontSize: 24 }}>Đã xảy ra lỗi</h1>
          <p style={{ margin: '8px 0 0', fontSize: 14, color: '#475569', maxWidth: 560 }}>
            Xin lỗi, hệ thống xử lý ngoại lệ khi tải cổng Base HOSP. Vui lòng thử lại; nếu lỗi lặp lại, báo bộ
            phận kỹ thuật kèm mã lỗi bên dưới để đối chiếu nhật ký hệ thống.
          </p>
          {error?.digest ? (
            <p style={{ margin: '8px 0 0', fontSize: 12, color: '#64748b' }}>Mã lỗi: {error.digest}</p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 24,
              minHeight: 44,
              padding: '8px 16px',
              border: 0,
              borderRadius: 6,
              background: '#0f766e',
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
              minHeight: 44,
              display: 'inline-flex',
              alignItems: 'center',
              padding: '8px 16px',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              color: '#1e293b',
              fontSize: 14,
              fontWeight: 500,
              textDecoration: 'none',
              boxSizing: 'border-box',
            }}
          >
            Về trang tổng quan
          </a>
        </main>
      </body>
    </html>
  );
}
