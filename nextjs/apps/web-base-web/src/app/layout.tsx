import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

// dot-3377 (vòng 6 web-base-web, slice 2/6): biểu tượng + manifest
// theo quy ước file của Next.js; vòng 37 S6 đồng bộ màu thương
// hiệu mẫu 3 xanh biển đậm #003087 + trắng (tệp biểu tượng/
// manifest nằm ngoài phạm vi slice này)
// (src/app/icon.svg, src/app/favicon.ico, src/app/apple-icon.png,
// src/app/manifest.ts) — Next tự chèn thẻ icon/manifest nên không
// khai icons/manifest tại đây để tránh trùng thẻ. Không bịa logo
// hay tên bệnh viện cụ thể; openGraph vi_VN không khai url vì chưa
// có tên miền production được duyệt. Mọi chữ hiển thị có dấu đầy đủ.
//
// dot-3401 (vòng 10 web-base-web, slice 3/6): metadataBase tường minh
// để Next.js không cảnh báo và không tự suy ra địa chỉ máy cục bộ khi ghép URL
// tuyệt đối cho Open Graph/Twitter. Địa chỉ công khai lấy từ
// NEXT_PUBLIC_APP_URL (đặt trước khi build/chạy production); khi biến
// chưa đặt, trống, sai định dạng hoặc không phải http/https thì dùng
// địa chỉ nội bộ cố định của cổng này là 127.0.0.1:3538 — trùng host
// SSO/cookie của hệ thống, không bịa tên miền production.
function resolveMetadataBase(): URL {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        return url;
      }
    } catch {
      // Địa chỉ cấu hình sai: rơi xuống địa chỉ dự phòng bên dưới
      // thay vì làm hỏng metadata của toàn cổng.
    }
  }
  return new URL('http://127.0.0.1:3538');
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
  description:
    'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản. Dữ liệu thật từ hệ thống gốc.',
  applicationName: 'Viet HIS — Base Web',
  openGraph: {
    title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
    description:
      'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản.',
    siteName: 'Viet HIS — Base Web',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: '/icon-512.png',
        width: 512,
        height: 512,
        alt: 'Biểu tượng Viet HIS — Base Web',
      },
    ],
  },
  // iOS cài từ màn hình chính dùng tên ngắn trùng short_name của
  // manifest; thẻ chia sẻ dùng cùng biểu tượng 512 và chữ có dấu.
  appleWebApp: {
    capable: true,
    title: 'Base Web',
    statusBarStyle: 'default',
  },
  twitter: {
    card: 'summary',
    title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
    description:
      'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản.',
    images: [
      {
        url: '/icon-512.png',
        alt: 'Biểu tượng Viet HIS — Base Web',
      },
    ],
  },
  robots: { index: false, follow: false },
  // Vòng 13, slice S1: tắt tự nhận diện số điện thoại/thư điện tử/
  // địa chỉ của trình duyệt di động — mã khoa, mã thuốc, mã cơ sở
  // dạng số trong cổng quản trị không bị biến thành liên kết gọi
  // điện hay thư điện tử ngoài ý muốn, giữ nguyên dữ liệu hiển thị.
  formatDetection: { telephone: false, email: false, address: false },
};

// Viewport tường minh cho mobile; không khóa zoom
// (maximumScale/userScalable) để người dùng phóng to được (WCAG 1.4.4).
// dot-3422 (vòng 12, slice 6): viewportFit cover để đệm vùng an
// toàn env(safe-area-inset-*) của thanh điều hướng nhanh dưới
// cùng và nội dung chính có tác dụng thật trên thiết bị có tai
// thỏ; thiếu khai này trình duyệt trả vùng an toàn bằng 0.
// themeColor #003087 là xanh biển đậm mẫu 3 đồng bộ thanh trên
// của Shell và token --his-mau3-blue trong globals.css (trắng
// trên nền này tương phản 11,85:1). colorScheme sáng tường
// minh — giao diện chỉ có nền sáng nên thanh cuộn và điều khiển mặc
// định của trình duyệt không tự chuyển tối lệch nền.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#003087',
  colorScheme: 'light',
  // Vòng 13, slice S1: bàn phím ảo trên điện thoại thu hẹp khung
  // nhìn thay vì phủ lên nội dung, nên thanh điều hướng nhanh cố
  // định và nút lưu cuối biểu mẫu không bị bàn phím che mất.
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  // Vòng 36 S2 (mẫu 3): thân trang trắng phẳng trải hết chiều
  // ngang, không ảnh nền chuyển màu của lớp cũ trong
  // globals.css lộ ra ở vùng cuộn thừa/trang ngoài Shell, không
  // giới hạn chiều rộng gom nội dung vào giữa. Thanh trên xanh
  // biển đậm, menu ngang và nội dung full màn hình nằm ở Shell.
  return (
    <html lang="vi">
      <body className="min-h-screen w-full bg-white bg-none text-[#212b32]">
        {children}
      </body>
    </html>
  );
}
