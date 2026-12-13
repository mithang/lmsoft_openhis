import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /cau-hinh — Cấu hình hệ thống.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function SysConfigPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-config');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấu hình hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấu hình hệ thống EMR (SysConfig): tham số hệ thống theo cơ sở (SyncSysConfigParams copy dòng gốc “*” sang org — ghi DB trực tiếp, BLOCKED-NO-API). Mục cấu hình mẫu (TemplateIndex/TemplateForm) là HARD-BAN — xem /mau-benh-an.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của SysConfig/SubmitForm (keyword, orgId). Bấm “Lưu cấu hình” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[{ name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Từ khóa tìm tham số' }, { name: 'orgId', label: 'Mã cơ sở (orgId)', placeholder: 'Mã cơ sở y tế' }]}
        submitLabel='Lưu cấu hình'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
