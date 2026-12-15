import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /thuc-hien-y-lenh — Thực hiện y lệnh.
 * Gốc .NET: OrderExecutionController (19 action; 2 phương thức [NonAction] không tính route)
 */
export default async function ThucHienYLenhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thực hiện y lệnh</h1>
      <p className="mt-1 text-sm text-slate-600">Thực hiện y lệnh nội trú: xác nhận đã thực hiện, ghi thời gian thực hiện (Vzxsj). Hai helper doOrderExecution / Validatepatryrq là [NonAction], không phải route.</p>
      <CisWorkspace slug="thuc-hien-y-lenh" />
      <CisWriteForm slug="thuc-hien-y-lenh" />
    </Shell>
  );
}
