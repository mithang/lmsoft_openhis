import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/thong-bao — Thông báo hệ thống (SysManage/Notice/Index).
 * Danh sách thông báo (đã gửi / đã nhận / chưa đọc) + đánh dấu đã đọc
 * (NoticeStuRead) qua MsgQueue domain service của SSO Web .NET 5208 →
 * BLOCKED-NO-API. Không có tin nhắn giả.
 */
export default async function NoticePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông báo hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Hộp thông báo: tin đã nhận, tin đã gửi, đánh dấu đã đọc. Danh sách lấy qua MsgQueue
        domain service của SSO Web .NET, chưa có đường API cho portal này.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được danh sách thông báo"
        endpoint="SysManage/Notice/GetNoticeList (MsgQueue domain service, SSO Web 5208)"
        unlock="Cần thêm endpoint cho thông báo (BaseAPI hoặc API riêng), hoặc giữ hộp thông báo ở bản .NET."
      />
      <BlockedActionForm
        fields={[{ name: 'keyValue', label: 'Id thông báo cần đánh dấu đã đọc (keyValue)', placeholder: 'Id thông báo' }]}
        submitLabel="Đánh dấu đã đọc"
        kind="BLOCKED-NO-API"
        endpoint="SysManage/Notice/NoticeStuRead (MsgQueue domain service, SSO Web 5208)"
        unlock="Cần thêm endpoint cho thông báo, hoặc giữ ở bản .NET."
      />
    </Shell>
  );
}
