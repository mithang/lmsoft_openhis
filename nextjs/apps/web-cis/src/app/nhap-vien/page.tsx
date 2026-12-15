import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhap-vien — Nhập viện / Vào khu.
 * Gốc .NET: EntryRegistrationController (19 action: EntryAreaFrom, GetPatList, GetBedList, ChangeBed…)
 */
export default async function NhapVienPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhập viện / Vào khu</h1>
      <p className="mt-1 text-sm text-slate-600">Nhập viện (EntryArea, ChangeBed, GetBedList): xếp giường, chuyển khu, hủy nhập viện. Danh sách bệnh nhân chờ nhập viện (GetPatList) qua Sett.API nên phần đó chặn JWT.</p>
      <CisWorkspace slug="nhap-vien" />
      <CisWriteForm slug="nhap-vien" />
    </Shell>
  );
}
