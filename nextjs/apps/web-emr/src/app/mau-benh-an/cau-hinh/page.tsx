import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /mau-benh-an/cau-hinh — Cấu hình mẫu bệnh án (SysConfig/TemplateIndex,
 * TemplateForm). HARD-BAN: trình soạn mẫu bệnh án dùng DCSoft DCWriter
 * (Windows-only) + ghi file mẫu xuống đĩa máy chủ — xem ROUTE-INVENTORY.md
 * lưu ý 6. Trang chỉ hiện panel HARD-BAN giải thích, không có trình soạn mẫu.
 */
export default async function TemplateConfigPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-template');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấu hình mẫu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấu hình mẫu bệnh án (SysConfig/TemplateIndex, TemplateForm): trình soạn mẫu bệnh án dùng DCSoft DCWriter (Windows-only) + ghi file mẫu xuống đĩa máy chủ. 8 template items là HARD-BAN (LOOP-1000) — portal mới KHÔNG migrate mẫu bệnh án, không có trình soạn mẫu, không lưu mẫu giả.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'HARD-BAN'}
        title="Không mở được — mẫu bệnh án bị cấm migrate"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
