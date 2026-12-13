import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/cau-truc/them — Thêm bảng cấu trúc (Bljgh/BlmlAdd).
 * Gốc .NET: Newtouch.EMR.Web/Areas/MedicalRecordManage/Views/Bljgh/BlmlAdd.cshtml
 * (BljghController.BlmlAdd). Form thêm mới bảng cấu trúc bệnh án, 4 trường gốc:
 * Table_EngLish_Name, Table_Name, Regex, Px. Lưu qua BljgMainSubmitForm (ghi) —
 * chưa mở khóa ghi (#1) và chưa có endpoint nên submit chỉ hiện trạng thái chặn.
 */
export default async function BlmlAddPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-structure');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thêm bảng cấu trúc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thêm mới bảng cấu trúc bệnh án (Bljgh/BlmlAdd).
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của BlmlAdd (Table_EngLish_Name, Table_Name, Regex, Px). Bấm “Lưu bảng cấu trúc” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả. Ghi mới cần quyết mở khóa ghi (#1) + endpoint BljgMainSubmitForm.'
        fields={[
          { name: 'Table_EngLish_Name', label: 'Tên bảng (tiếng Anh) *', placeholder: 'Tên bảng bằng tiếng Anh' },
          { name: 'Table_Name', label: 'Tên bảng *', placeholder: 'Tên bảng' },
          { name: 'Regex', label: 'Khớp biểu thức chính quy (Regex) *', placeholder: 'Biểu thức chính quy' },
          { name: 'Px', label: 'Sắp xếp', placeholder: 'Thứ tự sắp xếp' },
        ]}
        submitLabel="Lưu bảng cấu trúc"
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
