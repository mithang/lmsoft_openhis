import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống — danh mục/cấu hình/KPI Sett</h1>
      <p className="mt-1 text-sm text-slate-600">SystemManage gốc: danh mục khoa/nhân viên/loại BN/phương thức TT/đại loại phí; CRUD allowlist brxz/sfdl/xjzffs; cấu hình Sys_Config; KPI cấu hình chia lợi nhuận (medicalorgps/zlsps). Sinh KPI tháng gốc stub — nút sinh trả lỗi rõ, không giả lập.</p>
      <SettParityPanel sections={[
        { title: 'Danh mục', action: 'SystemManage_GetCatalogList', autoLoad: true,
          fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'department' }, { name: 'keyword', label: 'Từ khóa' }],
          columns: [{ key: 'code', label: 'Mã' }, { key: 'name', label: 'Tên' }, { key: 'py', label: 'Viết tắt' }] },
        { title: 'Thêm/cập nhật danh mục (brxz/sfdl/xjzffs)', action: 'SystemManage_SubmitCatalog',
          fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'brxz' }, { name: 'code', label: 'Mã' }, { name: 'name', label: 'Tên' }, { name: 'py', label: 'Viết tắt' }],
          columns: [{ key: 'catalog', label: 'Danh mục' }, { key: 'code', label: 'Mã' }], submitLabel: 'Lưu danh mục', confirm: 'Lưu danh mục?' },
        { title: 'Xóa danh mục (mềm)', action: 'SystemManage_DeleteCatalog',
          fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'brxz' }, { name: 'code', label: 'Mã' }],
          columns: [{ key: 'catalog', label: 'Danh mục' }, { key: 'code', label: 'Mã' }, { key: 'deleted', label: 'Đã xóa' }], submitLabel: 'Xóa', confirm: 'Xóa danh mục này?' },
        { title: 'Cấu hình hệ thống (Sys_Config)', action: 'SystemManage_GetConfigList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (Code/Name)' }],
          columns: [{ key: 'Code', label: 'Code' }, { key: 'Name', label: 'Tên' }, { key: 'Value', label: 'Giá trị' }] },
        { title: 'Cập nhật cấu hình', action: 'SystemManage_SubmitConfig',
          fields: [{ name: 'code', label: 'Code' }, { name: 'value', label: 'Giá trị mới' }],
          columns: [{ key: 'code', label: 'Code' }, { key: 'updated', label: 'Đã cập nhật' }], submitLabel: 'Lưu cấu hình', confirm: 'Cập nhật cấu hình hệ thống?' },
        { title: 'KPI tổ chức y tế — cấu hình', action: 'KPI_MedicalOrg_GetConfigGridJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (sfxm/dl)' }],
          columns: [{ key: 'sfxmCode', label: 'Hạng mục' }, { key: 'dlCode', label: 'Đại loại' }, { key: 'bl', label: 'Tỷ lệ' }, { key: 'bz', label: 'Ghi chú' }], rowAction: { label: 'Xóa', action: 'KPI_MedicalOrg_DeleteConfig', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa cấu hình KPI này?' } },
        { title: 'KPI tổ chức — thêm cấu hình', action: 'KPI_MedicalOrg_SubmitConfig',
          fields: [{ name: 'sfxmCode', label: 'Hạng mục (sfxmCode)' }, { name: 'dlCode', label: 'Đại loại (dlCode)' }, { name: 'bl', label: 'Tỷ lệ (bl)' }, { name: 'bz', label: 'Ghi chú' }],
          columns: [{ key: 'sfxmCode', label: 'Hạng mục' }], submitLabel: 'Thêm', confirm: 'Thêm cấu hình KPI?' },
        { title: 'KPI kỹ thuật viên — cấu hình', action: 'KPI_Therapeutist_GetConfigGridJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (gh/sfxm/dl)' }],
          columns: [{ key: 'gh', label: 'Nhân viên' }, { key: 'sfxmCode', label: 'Hạng mục' }, { key: 'dlCode', label: 'Đại loại' }, { key: 'bl', label: 'Tỷ lệ' }], rowAction: { label: 'Xóa', action: 'KPI_Therapeutist_DeleteConfig', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa cấu hình KPI này?' } },
        { title: 'KPI kỹ thuật viên — thêm cấu hình', action: 'KPI_Therapeutist_SubmitConfig',
          fields: [{ name: 'gh', label: 'Nhân viên (gh)' }, { name: 'sfxmCode', label: 'Hạng mục' }, { name: 'dlCode', label: 'Đại loại' }, { name: 'bl', label: 'Tỷ lệ' }],
          columns: [{ key: 'sfxmCode', label: 'Hạng mục' }], submitLabel: 'Thêm', confirm: 'Thêm cấu hình KPI?' },
        { title: 'Kiểm tra đã sinh KPI kỹ thuật viên', action: 'KPI_Therapeutist_CheckIsGenerated',
          fields: [{ name: 'year', label: 'Năm' }, { name: 'month', label: 'Tháng' }],
          columns: [{ key: 'year', label: 'Năm' }, { key: 'month', label: 'Tháng' }, { key: 'generatedCount', label: 'Số bản ghi sinh' }, { key: 'generated', label: 'Đã sinh' }] },
        { title: 'Sinh KPI tháng (gốc stub)', action: 'KPI_Therapeutist_DoGenerate',
          fields: [{ name: 'year', label: 'Năm' }, { name: 'month', label: 'Tháng' }],
          columns: [{ key: 'generated', label: 'Đã sinh' }], submitLabel: 'Sinh KPI' },
        { title: 'Danh mục đại loại phí Base (xt_sfdl)', action: 'SystemManage_GetCatalogList', autoLoad: true,
          fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'sfdlbase' }, { name: 'keyword', label: 'Từ khóa' }],
          columns: [{ key: 'code', label: 'Mã' }, { key: 'name', label: 'Tên' }, { key: 'py', label: 'Phiên âm' }] },
        { title: 'Danh mục hạng mục phí (xt_sfxm)', action: 'SystemManage_GetCatalogList',
          fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'chargeitem' }, { name: 'keyword', label: 'Từ khóa hạng mục' }],
          columns: [{ key: 'code', label: 'Mã' }, { key: 'name', label: 'Tên hạng mục' }, { key: 'sfdlCode', label: 'Đại loại' }, { key: 'dw', label: 'Đơn vị' }, { key: 'dj', label: 'Đơn giá' }] },
        { title: 'Danh mục chức vụ (Sys_Duty)', action: 'SystemManage_GetCatalogList', autoLoad: true,
          fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'duty' }, { name: 'keyword', label: 'Từ khóa' }],
          columns: [{ key: 'code', label: 'Mã' }, { key: 'name', label: 'Tên chức vụ' }] },
        { title: 'Thêm/sửa danh mục (sfdlbase/nbsfdl/basfdl/duty/failedcode)', action: 'SystemManage_SubmitCatalog',
          fields: [{ name: 'catalog', label: 'Danh mục' }, { name: 'code', label: 'Mã' }, { name: 'name', label: 'Tên' }, { name: 'py', label: 'Phiên âm' }],
          columns: [{ key: 'catalog', label: 'Danh mục' }, { key: 'code', label: 'Mã' }], submitLabel: 'Lưu danh mục', confirm: 'Lưu danh mục này?' },
        { title: 'Xóa danh mục', action: 'SystemManage_DeleteCatalog',
          fields: [{ name: 'catalog', label: 'Danh mục' }, { name: 'code', label: 'Mã' }],
          columns: [{ key: 'catalog', label: 'Danh mục' }, { key: 'deleted', label: 'Đã xóa' }], submitLabel: 'Xóa danh mục', confirm: 'Xóa mềm danh mục này?' },
        { title: 'Lịch trực đăng ký (mz_ghpb)', action: 'OutpatientRegSchedule_GetList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Khoa/bác sĩ' }],
          columns: [{ key: 'ks', label: 'Khoa' }, { key: 'ys', label: 'Bác sĩ' }, { key: 'zyi', label: 'T2' }, { key: 'zer', label: 'T3' }, { key: 'zsan', label: 'T4' }, { key: 'zsi', label: 'T5' }, { key: 'zwu', label: 'T6' }], rowAction: { label: 'Xóa lịch', action: 'OutpatientRegSchedule_DeleteForm', paramKey: 'ghpbId', rowKey: 'ghpbId', confirm: 'Xóa mềm lịch trực này?' } },
        { title: 'Thống kê trạm (SiteStatistics)', action: 'SiteStatistics_GetIndexGridJson', autoLoad: true,
          fields: [], columns: [{ key: 'siteId', label: 'Trạm' }, { key: 'year', label: 'Năm' }, { key: 'month', label: 'Tháng' }, { key: 'zsr', label: 'Tổng thu' }, { key: 'shzt', label: 'Duyệt' }] },
      ]} />
    </Shell>
  );
}
