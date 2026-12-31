'use client';

import { useEffect, useRef } from 'react';

/**
 * Vòng 93 S2 web-base-web — trang lỗi toàn cục mẫu 3.
 * Lỗi ngay ở root layout không qua error.tsx (biên lỗi đó nằm
 * trong layout); thiếu tệp này Next.js hiện trang lỗi mặc định
 * tiếng Anh, không nhận diện cổng. Theo quy ước Next.js,
 * global-error tự chứa html/body và không dựa tệp CSS toàn
 * cục/Tailwind (chính chúng có thể là thứ đã hỏng) nên toàn bộ
 * trình bày là style nội tuyến: thanh trên một xanh #003087
 * full chiều ngang, thẻ trắng phẳng viền xám vạch đỉnh cùng
 * xanh, chữ tối >=14px, hành động cao 48px, tiếng Việt có dấu
 * — đồng bộ error.tsx hiện hành. Chỉ hiện mã lỗi digest để
 * đối chiếu nhật ký máy chủ, không hiện thông điệp lỗi hay
 * ngăn xếp. Tiêu đề nhận tiêu điểm khi trang lỗi hiện, như
 * error.tsx, để người dùng bàn phím/trình đọc màn hình biết
 * trang vừa chuyển thành trang lỗi.
 *
 * Vòng 96 S2: style nội tuyến không diễn đạt được trạng
 * thái rê chuột/tiêu điểm nên hai hành động Thử lại/Về trang
 * tổng quan trước đây không có hover và vòng tiêu điểm
 * tường minh như error.tsx, tiêu đề còn bị tắt viền. Bổ
 * sung khối style tự chứa trong phần đầu trang (vẫn không
 * dựa tệp CSS toàn cục/Tailwind) khai hover/focus-visible
 * đúng họ error.tsx: nút chính hover #00215C, liên kết hover
 * #F0F4F5, outline 2px một xanh #003087, forced-colors
 * dùng Highlight. Hover cần !important vì nền nút/liên kết
 * khai nội tuyến thắng stylesheet thường.
 */
const GLOBAL_ERROR_CSS = `
button:hover{background:#00215C!important}
a:hover{background:#F0F4F5!important}
button:focus-visible,a:focus-visible{outline:2px solid #003087;outline-offset:2px}
h1:focus{outline:2px solid #003087;outline-offset:2px}
@media (forced-colors:active){
button:focus-visible,a:focus-visible,h1:focus{outline-color:Highlight}
}
`;

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    console.error('[base-web] global-error-boundary', {
      digest: error?.digest ?? null,
    });
    headingRef.current?.focus();
  }, [error]);

  return (
    <html lang="vi">
      <head>
        <title>Đã xảy ra lỗi | Base Web</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{GLOBAL_ERROR_CSS}</style>
      </head>
      <body
        style={{
          margin: 0,
          fontFamily: 'system-ui, sans-serif',
          fontSize: 14,
          color: '#1F2A33',
          background: '#ffffff',
        }}
      >
        <header
          style={{
            width: '100%',
            boxSizing: 'border-box',
            background: '#003087',
            color: '#ffffff',
            padding: '12px 16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              aria-hidden="true"
              style={{
                display: 'flex',
                width: 44,
                height: 44,
                flexShrink: 0,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 2,
                background: '#ffffff',
                color: '#003087',
                fontSize: 14,
                fontWeight: 800,
              }}
            >
              VH
            </span>
            <p style={{ margin: 0, minWidth: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>
              Viet HIS — Base Web
              <span style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>
                Hệ thống thông tin bệnh viện
              </span>
            </p>
          </div>
        </header>
        <main
          aria-labelledby="trang-loi-toan-cuc-tieu-de"
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '24px 16px',
          }}
        >
          <div
            style={{
              width: '100%',
              boxSizing: 'border-box',
              border: '1px solid #D0D7DE',
              borderTop: '4px solid #003087',
              borderRadius: 2,
              background: '#ffffff',
              padding: 'clamp(20px, 4vw, 32px)',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: '#003087',
              }}
            >
              Lỗi hệ thống
            </p>
            <h1
              ref={headingRef}
              id="trang-loi-toan-cuc-tieu-de"
              tabIndex={-1}
              aria-describedby={
                error?.digest
                  ? 'trang-loi-toan-cuc-mo-ta trang-loi-toan-cuc-ma'
                  : 'trang-loi-toan-cuc-mo-ta'
              }
              style={{
                margin: '12px 0 0',
                fontSize: 28,
                fontWeight: 700,
                lineHeight: 1.25,
                color: '#1F2A33',
              }}
            >
              Đã xảy ra lỗi
            </h1>
            <p
              id="trang-loi-toan-cuc-mo-ta"
              style={{ margin: '12px 0 0', fontSize: 14, lineHeight: 1.625, color: '#42525E' }}
            >
              Cổng Base Web gặp lỗi khi tải trang. Vui lòng thử lại; nếu lỗi lặp lại, báo cho bộ
              phận kỹ thuật kèm mã lỗi bên dưới.
            </p>
            {error?.digest ? (
              <p
                id="trang-loi-toan-cuc-ma"
                style={{
                  margin: '16px 0 0',
                  border: '1px solid #D0D7DE',
                  borderRadius: 2,
                  background: '#ffffff',
                  padding: '8px 12px',
                  fontSize: 14,
                  lineHeight: 1.625,
                  color: '#42525E',
                  overflowWrap: 'anywhere',
                }}
              >
                Mã lỗi:{' '}
                <code style={{ fontWeight: 600, color: '#1F2A33' }}>{error.digest}</code>
              </p>
            ) : null}
            <div
              style={{
                marginTop: 24,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <button
                type="button"
                onClick={reset}
                style={{
                  minHeight: 48,
                  padding: '10px 20px',
                  border: '1px solid #003087',
                  borderRadius: 2,
                  background: '#003087',
                  color: '#ffffff',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Thử lại
              </button>
              <a
                href="/"
                style={{
                  minHeight: 48,
                  boxSizing: 'border-box',
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '10px 20px',
                  border: '1px solid #768692',
                  borderRadius: 2,
                  background: '#ffffff',
                  color: '#003087',
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                Về trang tổng quan
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
