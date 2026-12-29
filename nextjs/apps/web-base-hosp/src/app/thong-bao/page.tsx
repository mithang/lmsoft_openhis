import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { NoticeSendForm } from '@/components/NoticeSendForm';
import { NoticeCenter } from '@/components/NoticeCenter';
import { NoticeRealtime } from '@/components/NoticeRealtime';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Thông báo hệ thống | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Thông báo hệ thống (Home/Notice) — dot-130 #143.
 * Nhóm thông báo + hộp tin là dữ liệu THẬT qua WebAPI.Manage MsgQueue
 * (GetNoticeGroup 3 nhóm AppId MRQC, NoticeQuery hộp tin rỗng 40004 —
 * probe-gate 2026-12-14). Gửi thông báo thật qua HOSP.API 5333
 * api/notice/sendNoticeToUser bằng token dịch vụ svc-nextjs (dot-160).
 * dot-2405 D5: nhận đẩy realtime qua NoticeHub SignalR Core (NoticeRealtime).
 */
export default async function NoticePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3302 premium mobile: banner đầu trang như hero trang chủ/
          giới thiệu (gradient teal, eyebrow, chip tài khoản), chữ lớn
          dần theo khổ màn hình, không tràn ngang điện thoại. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Phối hợp nội bộ · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Thông báo hệ thống
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Nhóm thông báo và hộp tin nội bộ của hệ thống, chỉ đọc. Thông báo
            đẩy mới hiện ngay ở mục thời gian thực bên dưới.
          </p>
          <p className="mt-3 inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-teal-50 ring-1 ring-white/25">
            Tài khoản hiện tại:{' '}
            <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
          </p>
        </div>
      </header>
      {/* dot-3307 premium phụ: thẻ hướng dẫn đọc trạng thái hộp tin.
          Hệ thống gốc không ghi trạng thái đã đọc ở màn này nên ghi rõ
          hộp tin trống không đồng nghĩa đã đọc hết; chỉ trình bày. */}
      <section aria-label="Cách đọc thông báo trên màn này" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          {
            title: 'Hộp tin chỉ đọc',
            body: 'Nhóm thông báo và hộp tin lấy từ hệ thống gốc, chỉ để xem. Tên nhóm giữ nguyên văn hệ thống, không tự dịch.',
          },
          {
            title: 'Hộp tin trống nghĩa là gì',
            body: 'Chưa có thông báo nào hiển thị cho tài khoản này. Màn này không ghi trạng thái đã đọc, nên trống không đồng nghĩa đã đọc hết.',
          },
          {
            title: 'Đẩy thời gian thực',
            body: 'Thông báo đẩy mới hiện ngay trong phiên đang mở và không lưu lịch sử; gửi đẩy tới người nhận cũng không lưu vào hộp tin.',
          },
        ].map((card) => (
          <article
            key={card.title}
            className="min-w-0 rounded-2xl border border-teal-100 bg-gradient-to-b from-white to-teal-50/60 p-4 shadow-sm transition-shadow hover:shadow-md"
          >
            <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
            </p>
            <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">{card.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{card.body}</p>
          </article>
        ))}
      </section>
      {/* dot-2821: expectedUserCode để 3 component đối chiếu
          echo danh tính BFF với tài khoản đang hiển thị. */}
      <NoticeCenter expectedUserCode={operator.userCode ?? ''} />
      <NoticeRealtime expectedUserCode={operator.userCode ?? ''} />
      <NoticeSendForm expectedUserCode={operator.userCode ?? ''} />
    </Shell>
  );
}
