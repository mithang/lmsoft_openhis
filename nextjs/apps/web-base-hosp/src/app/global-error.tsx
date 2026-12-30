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
          color: '#212B32',
          background: '#F0F4F5',
        }}
      >
        <main
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            textAlign: 'left',
            padding: '1rem',
            boxSizing: 'border-box',
          }}
        >
          {/* Tích hợp mẫu 3: thẻ trắng phẳng full màn hình, vạch trên
              đỏ nguy hiểm, một xanh đậm #003087 cho nút chính; vẫn tự
              chứa style nội tuyến vì globals.css có thể đã hỏng. */}
          <div
            style={{
              width: '100%',
              boxSizing: 'border-box',
              overflow: 'hidden',
              borderRadius: 4,
              background: '#ffffff',
              border: '1px solid #D8DDE0',
              borderTop: '4px solid #991B1B',
              paddingBottom: 28,
            }}
          >
            <div
              style={{
                background: '#ffffff',
                borderBottom: '1px solid #D8DDE0',
                color: '#991B1B',
                padding: '24px',
              }}
            >
              <svg viewBox="0 0 24 24" width={40} height={40} fill="none" aria-hidden="true">
                <path d="M12 4 3.5 19.5h17L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M12 10v4.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                <circle cx="12" cy="17" r="1.1" fill="currentColor" />
              </svg>
              <p style={{ margin: '10px 0 0', fontSize: 11, fontWeight: 700, letterSpacing: 2, color: '#4C6272' }}>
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
              borderRadius: 4,
              background: '#003087',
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
              border: '1px solid #003087',
              borderRadius: 4,
              background: '#ffffff',
              color: '#003087',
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
