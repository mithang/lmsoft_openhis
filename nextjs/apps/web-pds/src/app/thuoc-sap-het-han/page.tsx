import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /thuoc-sap-het-han — Thuốc sắp hết hạn.
 * Gốc .NET: Areas/ReportManage JsYpcxController (3 action)

 */
export default async function NearExpiryPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thuốc sắp hết hạn</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thuốc sắp hết hạn sử dụng: cảnh báo sớm theo lô để ưu tiên xuất trước (FEFO) và xử lý kịp thời.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — JsYpcx (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'ypCode', label: 'Mã thuốc (ypCode)', placeholder: 'Mã thuốc tra cứu' },
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên thuốc / mã vạch' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm thuốc sắp hết hạn'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — JsYpcx (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
