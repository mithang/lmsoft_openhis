'use client';

import Link from 'next/link';

/**
 * /offline — Trang giải thích khi mất mạng (tính năng #30, dot-26).
 *
 * CỐ TÌNH không dùng Shell / requireOperator: trang này được service worker
 * cache để hiện khi mất mạng — lúc đó không có server để validate session.
 * Trang KHÔNG chứa dữ liệu bệnh nhân nào nên xem được mà không cần login
 * (nội dung chỉ là hướng dẫn chung). Khi còn mạng, middleware vẫn yêu cầu
 * login như các trang khác (trừ khi parent thêm /offline vào allowlist lúc
 * merge — xem báo cáo vòng).
 */
export default function OfflinePage() {
  return (
    <main
      data-testid="offline-page"
      className="mx-auto max-w-2xl px-4 py-8"
      style={{ fontFamily: 'system-ui, sans-serif' }}
    >
      <h1 className="text-2xl font-bold text-slate-900">Bạn đang ngoại tuyến</h1>
      <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4">
        <p className="font-semibold text-amber-900">Không có mạng.</p>
        <p className="mt-1 text-sm text-amber-800">
          Trang này không tải được dữ liệu mới — dữ liệu bạn thấy (nếu có) là bản đã tải trước đó, chưa
          cập nhật. Kiểm tra lại khi có mạng.
        </p>
      </div>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Xem được khi mất mạng</h2>
      <ul className="mt-2 list-disc pl-5 text-sm leading-7 text-slate-700">
        <li>
          <Link prefetch={false} className="font-semibold text-teal-800 underline" href="/huong-dan">
            Hướng dẫn bệnh nhân
          </Link>
          {', '}
          <Link prefetch={false} className="font-semibold text-teal-800 underline" href="/so-tay-nhan-vien">
            Sổ tay nhân viên
          </Link>
          {', '}
          <Link prefetch={false} className="font-semibold text-teal-800 underline" href="/thong-bao">
            Bảng tin / thông báo
          </Link>
          {' — nếu đã mở 1 lần khi có mạng.'}
        </li>
        <li>
          <Link prefetch={false} className="font-semibold text-teal-800 underline" href="/hang-doi-kham">
            Bảng hàng đợi khám
          </Link>
          {' và '}
          <Link prefetch={false} className="font-semibold text-teal-800 underline" href="/dashboard-van-hanh">
            Bảng điều khiển vận hành
          </Link>
          {' — hiện bản chụp dữ liệu đã tải gần nhất, kèm rõ giờ tải.'}
        </li>
      </ul>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Cần có mạng mới xem được</h2>
      <ul className="mt-2 list-disc pl-5 text-sm leading-7 text-slate-700">
        <li>
          Tra cứu bệnh nhân, xét nghiệm, sao kê viện phí, tóm tắt đợt nằm viện — dữ liệu cá nhân nên
          không lưu ngoại tuyến trên máy dùng chung (đăng xuất không xóa bộ nhớ đệm trình duyệt).
        </li>
        <li>Mọi thao tác ghi (đăng ký, hủy, thanh toán) đều bị chặn khi mất mạng — không đồng bộ khi mất mạng.</li>
      </ul>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white"
        >
          Thử kết nối lại
        </button>
        <Link prefetch={false}
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800"
        >
          Về trang tổng quan
        </Link>
      </div>
    </main>
  );
}
