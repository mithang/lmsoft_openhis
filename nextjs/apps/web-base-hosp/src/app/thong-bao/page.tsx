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
      {/* dot-2821: expectedUserCode để 3 component đối chiếu
          echo danh tính BFF với tài khoản đang hiển thị. */}
      <NoticeCenter expectedUserCode={operator.userCode ?? ''} />
      <NoticeRealtime expectedUserCode={operator.userCode ?? ''} />
      <NoticeSendForm expectedUserCode={operator.userCode ?? ''} />
    </Shell>
  );
}
