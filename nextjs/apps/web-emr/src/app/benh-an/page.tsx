import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { PatientSearch } from '@/components/PatientSearch';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an — Bệnh nhân / Bệnh án (PatInfo/Index).
 * Gốc .NET: danh sách bệnh nhân của tôi (GetmyPatientList), bệnh nhân đang
 * điều trị (GetzbqPatientList, từ khóa my_keyword), bệnh nhân đã xuất viện
 * (GetycqPatientList, từ khóa ycq_keyword) + cây bệnh án (GetMedRecordTree).
 * Luồng chuẩn Epic/Cerner: chọn bệnh nhân rồi mới mở bệnh án — trang này là
 * điểm vào của luồng bệnh án.
 */
export default async function PatientsPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-patients');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bệnh nhân / Bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách bệnh nhân nội trú và bệnh án của họ: bệnh nhân đang điều trị, bệnh nhân đã xuất viện,
        bệnh nhân của tôi. Chọn một bệnh nhân để mở trang bìa, ghi chép lâm sàng và ký duyệt bệnh án.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <PatientSearch />
      <p className="mt-4 text-sm text-slate-600">
        Khi mở khóa, danh sách này hiển thị họ tên, số nhập viện (zyh), số bệnh án (blh), khoa (bq),
        giường và trạng thái bệnh án (chờ viết / đang viết / đã ký duyệt) — không hiển thị bệnh nhân giả
        trước lúc đó. Các thao tác nộp duyệt, gửi duyệt và thêm vào QC nằm ở các trang con bên dưới.
      </p>
    </Shell>
  );
}
