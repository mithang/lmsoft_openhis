import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tin-nhan — Tin nhắn kiểm soát chất lượng (MedicalCenter/MessageQuery +
 * QcMessageManage). Tra cứu + gửi phản hồi thiếu sót cho bác sĩ điều trị qua
 * central api/MsgQueue/* — BLOCKED-JWT (xem ROUTE-INVENTORY.md #26).
 */
export default async function MessagesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tin nhắn kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phản hồi thiếu sót hồ sơ cho bác sĩ điều trị và tra cứu tin nhắn đã gửi (nhóm tin nhắn
        “ZKNoticeBl” + mã người dùng). Tin nhắn đã gửi là bản ghi thật — không gửi giả khi chưa mở khóa.
      </p>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa tải được tin nhắn"
        endpoint="Central api/MsgQueue/NoticeQuery + GetNoticeGroup / NewNotice (qua MRQC Web 5220, cần UserIdentity = JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
      <div className="mt-4">
        <AppTable
          caption="Tin nhắn kiểm soát chất lượng đã gửi"
          columns={[
            { key: 'title', header: 'Tiêu đề', render: () => '—' },
            { key: 'recipient', header: 'Người nhận', render: () => '—' },
            { key: 'status', header: 'Trạng thái', render: () => '—' },
            { key: 'time', header: 'Thời gian gửi', render: () => '—' },
          ]}
          rows={[]}
          emptyTitle="Chưa có tin nhắn để hiển thị"
          emptyDescription="Tin nhắn thật chỉ tải được khi central MsgQueue mở khóa (BLOCKED-JWT)."
        />
      </div>
      <BlockedActionForm
        hint="Gửi phản hồi thiếu sót: nhập đúng các trường gốc (mã bác sĩ nhận, nội dung phản hồi, mức độ vấn đề, hạn xử lý). Bấm gửi khi chưa mở khóa chỉ hiện trạng thái chặn — không gửi tin giả."
        fields={[
          { name: 'zyysgh', label: 'Mã bác sĩ nhận (zyysgh)', placeholder: 'Mã nhân viên bác sĩ điều trị' },
          { name: 'fknr', label: 'Nội dung phản hồi', placeholder: 'Mô tả thiếu sót của hồ sơ' },
          { name: 'wtdj', label: 'Mức độ vấn đề', placeholder: 'vd. nhẹ / trung bình / nghiêm trọng' },
          { name: 'qxclsj', label: 'Thời hạn xử lý', placeholder: 'vd. 2026-12-20' },
        ]}
        submitLabel="Gửi tin nhắn"
        kind="BLOCKED-JWT"
        endpoint="Central api/MsgQueue/NewNoticeGroup + NewNotice (cần UserIdentity = JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
    </Shell>
  );
}
