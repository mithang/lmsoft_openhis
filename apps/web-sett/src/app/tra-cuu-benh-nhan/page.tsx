import { Shell } from '@/components/Shell';
import { PatientLookup } from '@/components/PatientLookup';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-benh-nhan — Cổng tra cứu bệnh nhân tự phục vụ, bản nội bộ
 * (tính năng #2, nghiên cứu 2026-12-12). ROUTE MỚI, không nâng cấp
 * /trung-tam-benh-nhan hay /ho-so-benh-nhan: 2 route đó là shell BLOCKED-NO-API
 * của PatientCenterController / SysPatientMedicalRecordController (đọc DB Sett
 * nội bộ qua Sett Web 5221, không có endpoint Sett.API tương đương); trang
 * này là cổng tra cứu TỔNG HỢP mới, ghép 8/8 endpoint đọc Sett.API đã wire
 * thành 1 màn hình — khác gốc .NET, không trùng lặp.
 *
 * Bản nội bộ cho lễ tân/thu ngân (session nhân viên qua requireOperator).
 * Bản công khai cho bệnh nhân tự tra cứu không cần đăng nhập nhân viên cần
 * quyết riêng về xác thực khách — chưa có quyết nên không làm ở đây.
 * Dữ liệu THẬT qua BFF /api/sett/* (Sett.API 7002, không cần JWT).
 * Nút thanh toán/đặt lịch chỉ hiển thị chặn thật (sett-write/sett-booking),
 * không nút giả, không lưu giả.
 */
export default async function TraCuuBenhNhanPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const initialCode = typeof sp.code === 'string' ? sp.code : '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">
        Một ô tra cứu — số thẻ (kh), số khám bệnh (mzh) hoặc số nhập viện (zyh) — hiện hồ sơ đăng ký, số thứ tự chờ
        khám, đơn hàng, nợ nội trú và kết quả xét nghiệm trong một màn hình. Dữ liệu thật từ Sett.API; phần nào không
        có bản ghi khớp thì hiển thị rỗng thật.
      </p>
      <PatientLookup initialCode={initialCode} />
    </Shell>
  );
}
