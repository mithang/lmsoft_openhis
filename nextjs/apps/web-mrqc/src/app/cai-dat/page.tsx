import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cai-dat — Cài đặt hệ thống (MRQC.API POST api/Default/Query, Sys_Config DB MRQC).
 * API 5320 đang SHED → BLOCKED-NO-API. Ghi rõ: demo DB có 0 dòng nên khi mở khóa
 * mà trả [] là đúng, không phải lỗi.
 */
export default async function SettingsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cài đặt hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấu hình hệ thống MRQC (bảng Sys_Config, DB Newtouch_MRQC) qua MRQC.API.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được cấu hình hệ thống"
        endpoint="POST api/Default/Query — MRQC.API (http://127.0.0.1:5320, đang chạy; chưa có endpoint Sys_Config)"
        unlock="Nối endpoint cấu hình vào MRQC.API 5320 (đang chạy). Lưu ý: DB demo có 0 dòng Sys_Config nên khi mở khóa mà trả danh sách rỗng là đúng, không phải lỗi."
      />
    </Shell>
  );
}
