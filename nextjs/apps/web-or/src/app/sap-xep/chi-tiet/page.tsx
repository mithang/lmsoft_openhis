import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /sap-xep/chi-tiet — Chi tiết sắp xếp.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ArrangeDetailPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết sắp xếp</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chi tiết sắp xếp một ca mổ (ArrangementDetail / OperationProcDetail): phòng mổ, phương pháp gây mê, chẩn đoán nhập viện, vị trí mổ và trạng thái đơn. Đổi phòng hoặc giờ mổ phải được ghi nhận lại.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — OpArrangementDmnService.GetArrangeObjByApplyId / GetApplyInfoByKey (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint sắp xếp vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường sắp xếp gốc. Bấm “Lưu sắp xếp” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[
          { name: 'bq', label: 'Khoa (bq)', placeholder: 'Khoa điều trị' },
          { name: 'oproom', label: 'Phòng mổ (oproom)', placeholder: 'Phòng mổ đã xếp' },
          { name: 'mzfs', label: 'Phương pháp gây mê (mzfs)', placeholder: 'Phương pháp gây mê' },
          { name: 'ryzd', label: 'Chẩn đoán nhập viện (ryzd)', placeholder: 'Chẩn đoán lúc nhập viện' },
          { name: 'ssbw', label: 'Vị trí mổ (ssbw)', placeholder: 'Vị trí phẫu thuật' },
          { name: 'sqzt', label: 'Trạng thái đơn (sqzt)', placeholder: 'Trạng thái đơn xin mổ' },
        ]}
        submitLabel='Lưu sắp xếp'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — OpArrangementDmnService.GetArrangeObjByApplyId / GetApplyInfoByKey (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint sắp xếp vào OR.API 5331.'
      />

    </Shell>
  );
}
