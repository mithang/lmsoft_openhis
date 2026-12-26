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
      <h1 className="text-2xl font-bold text-slate-900">Thông báo hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhóm thông báo và hộp tin nội bộ của hệ thống, chỉ đọc. Tài khoản hiện tại:{' '}
        <strong>{operator.userCode ?? operator.userName ?? ''}</strong>.
      </p>
      {/* dot-2821: expectedUserCode de 3 component doi chieu
          echo danh tinh BFF voi tai khoan dang hien thi. */}
      <NoticeCenter expectedUserCode={operator.userCode ?? ''} />
      <NoticeRealtime expectedUserCode={operator.userCode ?? ''} />
      <NoticeSendForm expectedUserCode={operator.userCode ?? ''} />
    </Shell>
  );
}
