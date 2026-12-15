import { Shell } from '@/components/Shell';
import { CommitView } from '@/components/EmrRecordViews145';
import { MrqcScoreView } from '@/components/MrqcScoreView';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/them-mrqc — Thêm vào kiểm soát chất lượng (dot-145 + dot-162).
 * Đúng gốc .NET: PatInfoController.MrqcAdd chỉ trả View (không tạo hồ sơ
 * QC); điểm QC lấy qua WebAPI.Manage api/MRQCScore/GetMrqcScore
 * (PatInfoController.GetMrqcScore gốc gọi sang Manage). Phần EMR: chọn
 * bệnh nhân thật + gửi duyệt bệnh án (CommitRecord) qua EMR.API.
 */
export default async function MrqcAddPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thêm vào kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chọn bệnh nhân thật và gửi duyệt bệnh án (CommitRecord) — bước EMR trước khi hồ sơ sang
        kiểm soát chất lượng. Trang gốc MrqcAdd trên web .NET chỉ là màn hình xem; điểm QC bên
        dưới lấy thật từ dịch vụ Manage (GetMrqcScore) theo số nhập viện/loại bệnh án.
      </p>
      <CommitView mode="commit" />
      <h2 className="mt-8 text-lg font-bold text-slate-900">Điểm kiểm soát chất lượng (QC)</h2>
      <p className="mt-1 text-sm text-slate-600">
        Điểm QC thật từ Manage api/MRQCScore/GetMrqcScore — chưa chấm thì bảng rỗng, không có
        điểm giả.
      </p>
      <MrqcScoreView />
    </Shell>
  );
}
