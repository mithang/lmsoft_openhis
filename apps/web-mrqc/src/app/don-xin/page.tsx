import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /don-xin — Đơn đăng ký hồ sơ kiểm soát chất lượng (Apply/Index).
 * Grid gốc có cột: Khoa đăng ký, Số giường, Họ tên, Bác sĩ đăng ký, Loại đăng ký,
 * Tên hồ sơ đăng ký, Thời gian hoàn thành QC, Thời gian đăng ký, Thời gian hoàn
 * thành đăng ký, Lý do đăng ký, Trạng thái đăng ký, Khoa phê duyệt, Người phê duyệt,
 * Thời gian phê duyệt, Thời gian nhập viện, Thời gian xuất viện.
 * Danh sách: BLOCKED-NO-API (#30); phê duyệt: BLOCKED-JWT (#31).
 */
export default async function ApplyPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn xin bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đơn đăng ký hồ sơ kiểm soát chất lượng — lọc theo trạng thái: Tất cả / Chưa phê duyệt / Đã phê duyệt.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Lọc theo trạng thái phê duyệt">
        {['Tất cả', 'Chưa phê duyệt', 'Đã phê duyệt'].map((s) => (
          <span key={s} className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
            {s}
          </span>
        ))}
        <span className="self-center text-xs text-slate-500">Bộ lọc chỉ có tác dụng khi danh sách mở khóa.</span>
      </div>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được danh sách đơn xin"
        endpoint="DB MRQC nội bộ — MrApplyDmnService.GetBlApplyList (chỉ MRQC Web 5220 đọc được)"
        unlock="Chạy lại MRQC Web 5220 (quyết RAM/shed) hoặc thêm endpoint QC vào MRQC.API 5320."
      />
      <div className="mt-4">
        <AppTable
          caption="Danh sách đơn xin bệnh án"
          columns={[
            { key: 'dept', header: 'Khoa đăng ký', render: () => '—' },
            { key: 'bed', header: 'Số giường', render: () => '—' },
            { key: 'name', header: 'Họ tên', render: () => '—' },
            { key: 'doctor', header: 'Bác sĩ đăng ký', render: () => '—' },
            { key: 'type', header: 'Loại đăng ký', render: () => '—' },
            { key: 'medical', header: 'Tên hồ sơ đăng ký', render: () => '—' },
            { key: 'status', header: 'Trạng thái đăng ký', render: () => '—' },
          ]}
          rows={[]}
          emptyTitle="Chưa có đơn xin để hiển thị"
          emptyDescription="Danh sách thật chỉ tải được khi mở khóa (BLOCKED-NO-API) — hiện chưa có dòng dữ liệu nào."
        />
      </div>
      <BlockedActionForm
        hint="Phê duyệt đơn: nhập danh sách số đơn (shbhlist, cách nhau bằng dấu phẩy). Phê duyệt gốc gọi central API trước rồi mới cập nhật trạng thái local — khi chưa mở khóa, bấm phê duyệt chỉ hiện trạng thái chặn, không đổi trạng thái giả."
        fields={[{ name: 'shbhlist', label: 'Số đơn xin phê duyệt (shbhlist)', placeholder: 'vd. SH001, SH002' }]}
        submitLabel="Phê duyệt"
        kind="BLOCKED-JWT"
        endpoint="Central api/MedicalApplyHandle/ModifyApplyApprove (cần UserIdentity = JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
    </Shell>
  );
}
