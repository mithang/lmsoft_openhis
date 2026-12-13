import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ca-mo/dang-ky-sau-mo — Đăng ký sau mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RegisterPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký sau mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đăng ký sau mổ (OpRegister / PostoperativeReg): ghi nhận ca đã mổ xong, trạng thái đăng ký (djzt: 1 chờ đăng ký, 2 đã đăng ký, 3 đã hủy) và hồ sơ sau mổ. Ca chưa đăng ký không được tính là đã hoàn thành.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — OPRegisterDmnService.GetPagintionListForRegistration / getRegistrationInfo (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đăng ký vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm đăng ký” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả. Tìm bệnh nhân theo số nhập viện / ngày / trạng thái đăng ký dùng ô tìm ở trang Lịch mổ.'
        fields={[
          { name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' },
          { name: 'djzt', label: 'Trạng thái đăng ký (djzt)', placeholder: '1 = chờ, 2 = đã đăng ký, 3 = đã hủy' },
          { name: 'bq', label: 'Khoa (bq)', placeholder: 'Khoa điều trị' },
        ]}
        submitLabel='Tìm đăng ký'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — OPRegisterDmnService.GetPagintionListForRegistration / getRegistrationInfo (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đăng ký vào OR.API 5331.'
      />

    </Shell>
  );
}
