import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /lich-mo/dang-ky — Đăng ký đơn mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ApplyCardPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký đơn mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Lập đơn xin mổ mới (ApplyCard / OpApplyCard): thông tin bệnh nhân, chẩn đoán nhập viện, phẫu thuật xin mổ và giường bệnh. Đơn lưu xong chờ duyệt rồi mới được sắp xếp.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — OpApplyDmnService.SubmitForm / SubmitForm1 (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đơn mổ vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường đơn mổ gốc. Bấm “Lưu đơn mổ” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu đơn giả.'
        fields={[
          { name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' },
          { name: 'xm', label: 'Họ tên (xm)', placeholder: 'Họ tên bệnh nhân' },
          { name: 'xb', label: 'Giới tính (xb)', placeholder: 'Nam / Nữ' },
          { name: 'nl', label: 'Tuổi (nl)', placeholder: 'Tuổi bệnh nhân' },
          { name: 'bqmc', label: 'Tên khoa (bqmc)', placeholder: 'Khoa điều trị' },
          { name: 'ssmc', label: 'Tên phẫu thuật (ssmc)', placeholder: 'Tên phẫu thuật xin mổ' },
          { name: 'ssdm', label: 'Mã phẫu thuật (ssdm)', placeholder: 'Mã phẫu thuật' },
          { name: 'ryzdmc', label: 'Chẩn đoán nhập viện (ryzdmc)', placeholder: 'Chẩn đoán lúc nhập viện' },
          { name: 'bedcode', label: 'Số giường (bedcode)', placeholder: 'Số giường bệnh nhân nằm' },
        ]}
        submitLabel='Lưu đơn mổ'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — OpApplyDmnService.SubmitForm / SubmitForm1 (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đơn mổ vào OR.API 5331.'
      />

    </Shell>
  );
}
