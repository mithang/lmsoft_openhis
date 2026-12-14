import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { NoticeCenter } from '@/components/NoticeCenter';

export const dynamic = 'force-dynamic';

/**
 * Thông báo hệ thống (Home/Notice) — dot-130 #143.
 * Nhóm thông báo + hộp tin là dữ liệu THẬT qua WebAPI.Manage MsgQueue
 * (GetNoticeGroup 3 nhóm AppId MRQC, NoticeQuery hộp tin rỗng 40004 —
 * probe-gate 2026-12-14). Gửi thông báo vẫn BLOCKED-JWT (HOSP.API 5333
 * Notice/SendNoticeToUser [DefaultAuthorize]) — form chỉ hiện chặn thật,
 * không gửi giả.
 */
export default async function NoticePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông báo hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhóm thông báo và hộp tin nội bộ của hệ thống (Home/Notice), chỉ đọc. Tài khoản hiện tại:{' '}
        <strong>{operator.userCode ?? operator.userName ?? ''}</strong>.
      </p>
      <NoticeCenter />
      <BlockedActionForm
        fields={[
          { name: 'title', label: 'Tiêu đề thông báo', placeholder: 'Tiêu đề' },
          { name: 'content', label: 'Nội dung', placeholder: 'Nội dung thông báo' },
          { name: 'userCode', label: 'Người nhận (mã)', placeholder: 'Mã người dùng nhận' },
        ]}
        submitLabel="Gửi thông báo"
        kind="BLOCKED-JWT"
        endpoint="Notice/SendNoticeToUser → HOSP.API 5333 [DefaultAuthorize]"
        unlock="Cần token HOSP.API qua Auth/GetToken (app đã đăng ký + credential app nội bộ)."
        hint="Form gốc (Notice/SendNoticeToUser) có đúng các trường trên; nút gửi ở portal mới chỉ hiện trạng thái chặn, không gửi giả."
      />
    </Shell>
  );
}
