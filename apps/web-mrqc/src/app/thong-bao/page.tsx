import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /thong-bao — Hộp tin nhắn (Home/MessageBox). Nội dung qua central MsgQueue — BLOCKED-JWT. */
export default async function MessageBoxPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hộp tin nhắn</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tin nhắn hệ thống gửi cho tài khoản của bạn (bao gồm tin nhắn kiểm soát chất lượng hồ sơ).
      </p>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa tải được hộp tin nhắn"
        endpoint="Central api/MsgQueue/NoticeQuery (qua MRQC Web 5220, cần UserIdentity = JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
      <div className="mt-4">
        <AppTable
          caption="Hộp tin nhắn"
          columns={[
            { key: 'title', header: 'Tiêu đề', render: () => '—' },
            { key: 'from', header: 'Người gửi', render: () => '—' },
            { key: 'time', header: 'Thời gian', render: () => '—' },
          ]}
          rows={[]}
          emptyTitle="Chưa có tin nhắn để hiển thị"
          emptyDescription="Tin nhắn thật chỉ tải được khi central MsgQueue mở khóa (BLOCKED-JWT)."
        />
      </div>
    </Shell>
  );
}
