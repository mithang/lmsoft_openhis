import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { NoticeClient } from './NoticeClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/thong-bao — Thông báo hệ thống (SysManage/Notice/Index), dot-142:
 * GetNoticeList + NoticeStuRead thật qua BaseAPI api/ssoadmin bọc
 * IMsgQueueDmnService gốc (mặc định UnSend 12 tháng, msgtype 1/2 như gốc).
 */
export default async function NoticePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông báo hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Hộp thông báo: tin đã nhận, tin đã gửi, đánh dấu đã đọc — dữ liệu thật qua MsgQueue
        domain service gốc.
      </p>
      <NoticeClient />
    </Shell>
  );
}
