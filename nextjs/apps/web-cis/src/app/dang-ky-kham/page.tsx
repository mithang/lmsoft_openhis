import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { OutpRegSearch } from '@/components/OutpRegSearch';
import { requireOperator } from '@/lib/require-operator';
import { CisWriteForm } from '@/components/CisWriteForm';

export const dynamic = 'force-dynamic';

/**
 * /dang-ky-kham — Đăng ký khám.
 * Phần ĐỌC thật từ dot-126 #139: tra cứu đăng ký khám theo kh/mzh qua
 * WebAPI.Manage 8016 `api/Outpatient/OutpRegQuery` (app-token
 * His.NextJS, xem lib/manage-api.ts). Lưu/hủy đặt hẹn (SaveYy/CancelYy)
 * đã nối ghi thật dot-149; đăng ký khám trực tiếp/BookingESB vẫn chờ
 * quyết ghi #1/#138, danh sách chờ khám toàn viện chờ duyệt Y027 (#104).
 * Gốc .NET: BespeakRegisterController (đặt lịch hẹn) + OutpatientServiceController.
 */
export default async function DangKyKhamPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký khám</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu đăng ký khám ngoại trú thật theo mã thẻ (kh) hoặc số khám bệnh (mzh): khoa, bác sĩ, ngày đăng ký,
        trạng thái quyết toán và phí. Lưu/hủy đặt hẹn khám (SaveYy/CancelYy) ở form ghi bên dưới.
      </p>
      <OutpRegSearch />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Đăng ký khám trực tiếp chưa mở — đặt hẹn đã nối"
        endpoint="Đăng ký khám trực tiếp / BookingESB chờ quyết ghi #1/#138; lưu/hủy đặt hẹn SaveYy/CancelYy đã ghi thật qua form bên dưới (dot-149)."
        unlock="User/BA duyệt mở luồng ghi #1/#138 cho đăng ký trực tiếp. Danh sách chờ khám toàn viện chờ duyệt methodcode Y027 (#104)."
      />
      <CisWriteForm slug="dang-ky-kham" />
    </Shell>
  );
}
