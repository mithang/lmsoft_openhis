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
 * His.NextJS, xem lib/manage-api.ts). Đặt lịch/đăng ký mới vẫn BLOCKED
 * ghi #1; danh sách chờ khám toàn viện chờ duyệt Y027 (#104).
 * Gốc .NET: BespeakRegisterController (đặt lịch hẹn) + OutpatientServiceController.
 */
export default async function DangKyKhamPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký khám</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu đăng ký khám ngoại trú thật theo mã thẻ (kh) hoặc số khám bệnh (mzh): khoa, bác sĩ, ngày đăng ký,
        trạng thái quyết toán và phí. Chỉ đọc — chưa đặt lịch hay đăng ký mới tại đây.
      </p>
      <OutpRegSearch />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Đặt lịch / đăng ký khám mới chưa mở"
        endpoint="Ghi đăng ký khám (BespeakRegister / BookingESB) — chờ quyết định mở luồng ghi #1"
        unlock="User/BA duyệt mở luồng ghi #1 (đặt lịch/đăng ký thật). Danh sách chờ khám toàn viện chờ duyệt methodcode Y027 (#104)."
      />
          <CisWriteForm slug="dang-ky-kham" />
    </Shell>
  );
}
