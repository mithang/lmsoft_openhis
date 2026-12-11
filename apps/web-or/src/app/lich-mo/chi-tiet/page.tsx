import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /lich-mo/chi-tiet — Chi tiết đơn mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ApplyDetailPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết đơn mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chi tiết một đơn xin mổ (ApplyOPDetail): phẫu thuật, vị trí mổ, giờ mổ dự kiến, bác sĩ gây mê và cờ cách ly. Sửa chi tiết sau khi đơn đã duyệt phải được ghi nhận lại.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — OpApplyDmnService.GetFormJson (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đơn mổ vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường chi tiết đơn mổ gốc. Bấm “Lưu chi tiết” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[
          { name: 'Applyno', label: 'Số đơn (Applyno)', placeholder: 'Số đơn xin mổ' },
          { name: 'ssmc', label: 'Tên phẫu thuật (ssmc)', placeholder: 'Tên phẫu thuật' },
          { name: 'ssdm', label: 'Mã phẫu thuật (ssdm)', placeholder: 'Mã phẫu thuật' },
          { name: 'ssbw', label: 'Vị trí mổ (ssbw)', placeholder: 'Vị trí phẫu thuật' },
          { name: 'sssj', label: 'Giờ mổ (sssj)', placeholder: 'Giờ mổ dự kiến' },
          { name: 'mzys', label: 'Bác sĩ gây mê (mzys)', placeholder: 'Bác sĩ gây mê' },
          { name: 'AnesCode', label: 'Mã gây mê (AnesCode)', placeholder: 'Mã phương pháp gây mê' },
          { name: 'ysgh', label: 'Mã bác sĩ (ysgh)', placeholder: 'Mã bác sĩ mổ chính' },
          { name: 'isgl', label: 'Cách ly (isgl)', placeholder: '0 = không, 1 = cách ly' },
        ]}
        submitLabel='Lưu chi tiết'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — OpApplyDmnService.GetFormJson (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đơn mổ vào OR.API 5331.'
      />

    </Shell>
  );
}
