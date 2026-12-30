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
      {/* Mẫu 3: đầu trang trắng nghiêm túc, xanh biển đậm một màu,
          trải hết chiều ngang; chỉ trình bày. */}
      <header className="w-full border border-[#D7E6F0] border-t-4 border-t-[#003087] bg-white px-4 py-5 text-slate-900 shadow-sm sm:px-6">
        <div className="grid w-full gap-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end">
          <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#003087]">
            Phối hợp nội bộ · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight text-[#003087]">
            Thông báo hệ thống
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            Nhóm thông báo và hộp tin nội bộ của hệ thống, chỉ đọc. Thông báo
            đẩy mới hiện ngay ở mục thời gian thực bên dưới.
          </p>
          <p className="mt-3 inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-[#F4F9FC] px-3 py-1.5 text-sm text-slate-600 ring-1 ring-[#C7DFEE]">
            Tài khoản hiện tại:{' '}
            <strong className="break-all text-[#003087]">{operator.userCode ?? operator.userName ?? ''}</strong>
          </p>
          </div>
          {/* Mẫu 3: hộp tóm tắt phạm vi thật của màn hình, nền xanh nhạt một màu. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg bg-[#F4F9FC] p-4 border border-[#D7E6F0] shadow-none ring-1 ring-[#C7DFEE] ">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#003087]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087] ring-4 ring-[#E3F0F7]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#003087]">Hộp tin</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Chỉ đọc</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087] ring-4 ring-[#E3F0F7]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#003087]">Thông báo đẩy mới</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Hiện theo thời gian thực</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087] ring-4 ring-[#E3F0F7]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#003087]">Gửi thông báo đẩy</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Không lưu hộp tin</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* Mẫu 3: thẻ hướng dẫn đọc trạng thái hộp tin.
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
            className="group relative min-w-0 overflow-hidden rounded-lg border border-[#E3F0F7] bg-white p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#003087] hover:border-[#C7DFEE] hover:shadow-md  sm:p-5 sm:pt-6"
          >
            <p aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-md bg-[#003087] text-white shadow-sm ring-1 ring-[#C7DFEE]">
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
