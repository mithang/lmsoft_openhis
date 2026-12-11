import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ho-so/cham-diem — Chấm điểm kiểm soát chất lượng (MedicalCenter/ScoreFrom).
 * Dữ liệu chấm (Getybbxbldata) + lưu điểm (SaveScoreDate) qua domain service
 * DB MRQC nội bộ — BLOCKED-NO-API (xem ROUTE-INVENTORY.md #27–28).
 */
export default async function ScorePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chấm điểm kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chấm điểm hồ sơ theo hạng mục kiểm soát của loại mẫu bệnh án (bllx). Điểm chấm theo từng tiêu chí,
        kèm ghi chú thiếu sót — điểm đã lưu thì khóa, sửa sau phải lập phiếu bổ sung (chuẩn encounter đã ký).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được bảng chấm điểm"
        endpoint="DB MRQC nội bộ — QcBlzkDmnService.Getybbxbldata / SaveScoreDate (chỉ MRQC Web 5220 đọc được)"
        unlock="Chạy lại MRQC Web 5220 (quyết RAM/shed) hoặc thêm endpoint QC vào MRQC.API 5320."
      />
      <BlockedActionForm
        hint="Form dưới đây thể hiện đúng các trường chấm điểm gốc (loại mẫu, tên hồ sơ, số nhập viện). Bấm “Lưu điểm” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu điểm giả."
        fields={[
          { name: 'bllx', label: 'Loại mẫu bệnh án (bllx)', placeholder: 'vd. mã loại mẫu' },
          { name: 'blmc', label: 'Tên hồ sơ (blmc)', placeholder: 'Tên văn bản hồ sơ' },
          { name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' },
        ]}
        submitLabel="Lưu điểm"
        kind="BLOCKED-NO-API"
        endpoint="DB MRQC nội bộ — QcBlzkDmnService.SaveScoreDate"
        unlock="Chạy lại MRQC Web 5220 (quyết RAM/shed) hoặc thêm endpoint QC vào MRQC.API 5320."
      />
    </Shell>
  );
}
