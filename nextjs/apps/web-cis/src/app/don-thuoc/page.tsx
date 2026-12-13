import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /don-thuoc — Đơn thuốc.
 * Gốc .NET: PrescriptionController (18 action)
 * Tính năng #26 (dot-17): panel tra cứu cách dùng thuốc đặt ở route riêng
 * /tra-cuu-cach-dung-thuoc (không nhét vào form kê đơn đang BLOCKED-NO-API
 * để khỏi phá vỡ form hiện có) — link nổi bật ngay dưới tiêu đề trang này.
 */
export default async function DonThuocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Đơn thuốc ngoại trú (cfh): tra cứu, xem chi tiết, in đơn. Kê đơn kiểm tra dị ứng/liều theo chuẩn an toàn lâm sàng — alert cố định, không toast.</p>
      <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50 p-4">
        <p className="text-sm font-medium text-slate-900">Tra cứu cách dùng thuốc (từ điển danh mục)</p>
        <p className="mt-1 text-sm text-slate-600">
          Đang kê đơn mà cần xem cách dùng + dạng bào chế đi kèm? Tra cứu ngay 43 cách dùng thuốc
          thật — bấm “Chép mã” để chép mã yfCode rồi dán vào ô nhập trên màn hình kê đơn.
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
        endpoint="DB CIS nội bộ — Prescription (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "cfh", "label": "Số đơn thuốc (cfh)", "type": "text"}, {"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}]}
        submitLabel="Tra cứu đơn thuốc"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — Prescription (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
