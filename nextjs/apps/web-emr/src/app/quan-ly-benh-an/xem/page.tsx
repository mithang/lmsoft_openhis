import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /quan-ly-benh-an/xem — Tab từ dòng / chẩn đoán (Blctgl/ShowTab).
 * Gốc .NET: Newtouch.EMR.Web/Areas/MedicalRecordManage/Views/Blctgl/ShowTab.cshtml
 * (BlctglController.ShowTab). Panel tab nổi 2 tab: "Từ Dòng" (cây từ ngữ +
 * toolbar Thêm/Xóa/Chỉnh sửa, phạm vi Cá nhân/Khoa/Toàn viện) và "Chẩn đoán"
 * (dropdown loại bệnh + danh sách chẩn đoán). Dữ liệu cây từ GetTreeList,
 * dropdown chẩn đoán từ /SystemManage/Common/GetDiagnosisList — cả hai đều
 * BLOCKED-NO-API (chỉ EMR Web 5235 đọc được DB Newtouch_EMR).
 */
export default async function ShowTabPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-mgmt');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tab từ dòng / chẩn đoán</h1>
      <p className="mt-1 text-sm text-slate-600">
        Panel tab nổi của quản lý bệnh án (Blctgl/ShowTab): tab Từ Dòng chèn từ ngữ vào trình soạn,
        tab Chẩn đoán chọn loại bệnh và xem danh sách chẩn đoán.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

      <section aria-label="Tab Từ Dòng" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Từ Dòng</h2>
        <p className="mt-1 text-sm text-slate-600">
          Cây từ ngữ (GetTreeList): bấm đúp một từ để chèn vào trình soạn bệnh án.
          Trình soạn DCSoft là HARD-BAN nên nút chèn không hoạt động khi chưa có trình soạn thay thế.
        </p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Thao tác với từ">
          <button type="button" disabled className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-400" title="Chưa kết nối dữ liệu">
            Thêm
          </button>
          <button type="button" disabled className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-400" title="Chưa kết nối dữ liệu">
            Xóa
          </button>
          <button type="button" disabled className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-400" title="Chưa kết nối dữ liệu">
            Chỉnh sửa
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Phạm vi từ ngữ">
          <button type="button" disabled aria-pressed="true" className="min-h-[44px] rounded-md bg-teal-700 px-3 text-sm font-medium text-white opacity-60">
            Cá nhân
          </button>
          <button type="button" disabled className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-400">
            Khoa
          </button>
          <button type="button" disabled className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-400">
            Toàn viện
          </button>
        </div>
        <div data-testid="phrase-tree" className="mt-3 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
          Cây từ dòng chưa tải được — cần endpoint Blctgl/GetTreeList (BLOCKED-NO-API).
        </div>
      </section>

      <section aria-label="Tab Chẩn đoán" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Chẩn đoán</h2>
        <p className="mt-1 text-sm text-slate-600">
          Chọn loại bệnh (bllx) rồi xem danh sách chẩn đoán (DiagList).
        </p>
        <label className="mt-3 flex flex-col gap-1 text-sm font-medium text-slate-800">
          Loại bệnh (bllx)
          <select disabled className="min-h-[44px] rounded-md border border-slate-300 bg-slate-50 px-3 text-base text-slate-400">
            <option value="">==Vui lòng chọn chẩn đoán==</option>
          </select>
        </label>
        <div data-testid="diag-list" className="mt-3 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
          Danh sách chẩn đoán chưa tải được — cần /SystemManage/Common/GetDiagnosisList (BLOCKED-NO-API).
        </div>
      </section>
    </Shell>
  );
}
