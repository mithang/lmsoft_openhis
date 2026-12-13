import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gay-me — Gây mê.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function AnesthesiaPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Gây mê</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục gây mê (OPAnesthesia): phương pháp gây mê và bác sĩ gây mê phục vụ ca mổ. Phương pháp gây mê gắn với từng ca mổ ở bước sắp xếp — đổi phương pháp sau khi xếp phải được ghi nhận lại.
      </p>
      <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50 p-4">
        <p className="text-sm font-medium text-slate-900">Tra cứu cách dùng thuốc (từ điển danh mục)</p>
        <p className="mt-1 text-sm text-slate-600">
          Chuẩn bị thuốc mê mà cần xem cách dùng + dạng bào chế đi kèm? Tra cứu ngay 43 cách dùng thuốc
          thật — bấm “Chép mã” để chép mã yfCode rồi dán vào ô nhập trên phiếu gây mê.
        </p>
        <Link
          href="/tra-cuu-cach-dung-thuoc"
          className="mt-2 inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Mở tra cứu cách dùng thuốc
        </Link>
      </div>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — CommonDmnService.GetAneslist (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint gây mê vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường danh mục gốc. Bấm “Lưu gây mê” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[
          { name: 'mzys', label: 'Bác sĩ gây mê (mzys)', placeholder: 'Bác sĩ gây mê' },
          { name: 'AnesCode', label: 'Mã gây mê (AnesCode)', placeholder: 'Mã phương pháp gây mê' },
        ]}
        submitLabel='Lưu gây mê'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — CommonDmnService.GetAneslist (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint gây mê vào OR.API 5331.'
      />

    </Shell>
  );
}
