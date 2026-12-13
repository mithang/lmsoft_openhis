import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { PatientSearch } from '@/components/PatientSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /lich-mo — Đơn xin mổ / Lịch mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ApplyListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn xin mổ / Lịch mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đơn xin mổ của bệnh nhân nội trú và lịch mổ theo khoa. Luồng chuẩn OpTime: đơn xin mổ được duyệt rồi mới xếp phòng, ekip và gây mê — danh sách dưới đây là lịch mổ của bệnh viện.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — OpApplyDmnService.GetPatGridList / GetGridListOP (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đơn mổ vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc (số nhập viện, khoa, tên phẫu thuật). Bấm “Tìm đơn mổ” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' },
          { name: 'bq', label: 'Khoa (bq)', placeholder: 'Mã khoa điều trị' },
          { name: 'ssmc', label: 'Tên phẫu thuật (ssmc)', placeholder: 'Tên phẫu thuật xin mổ' },
        ]}
        submitLabel='Tìm đơn mổ'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — OpApplyDmnService.GetPatGridList / GetGridListOP (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đơn mổ vào OR.API 5331.'
      />
      <PatientSearch />
    </Shell>
  );
}
