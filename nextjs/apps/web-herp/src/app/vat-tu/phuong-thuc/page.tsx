import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /vat-tu/phuong-thuc — Phương thức nhập/xuất.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function PhuongThucPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phương thức nhập/xuất</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phương thức nhập/xuất kho (crkfs): danh mục phương thức dùng cho phiếu nhập/xuất. Lưu ý K27-D1 — 7 giá trị trong Base DB còn tiếng Trung, là data decision, không tự dịch bừa.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ProductCrkfsController.GetCrkfsGridJson / SubmitForm (Base DB wz_crkfs)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phương thức” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'crkfsCode', label: 'Mã phương thức (crkfsCode)', placeholder: 'Mã phương thức' },
          { name: 'crkfsName', label: 'Tên phương thức (crkfsName)', placeholder: 'Tên phương thức' }
        ]}
        submitLabel='Tìm phương thức'
        kind='BLOCKED-NO-API'
        endpoint='ProductCrkfsController.GetCrkfsGridJson / SubmitForm (Base DB wz_crkfs)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}
