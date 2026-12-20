/**
 * dot-148 CIS parity: map trang Next.js → method domain gốc của controller .NET
 * tương ứng (đối chiếu inventory 2026-12-15). Trang gọi BFF /api/cis/invoke →
 * CIS.API CisController.Invoke → đúng domain service gốc, dữ liệu thật.
 * Field giữ đúng tên tham số gốc.
 */
export interface CisField { name: string; label: string; type?: 'date'; options?: { value: string; label: string }[]; defaultValue?: string }
export interface CisWorkspaceConfig {
  service: string;
  method: string;
  fields: CisField[];
  note: string;
}

const kw: CisField = { name: 'keyword', label: 'Từ khóa' };
const mzh: CisField = { name: 'mzh', label: 'Số khám bệnh' };
const zyh: CisField = { name: 'zyh', label: 'Số nhập viện' };
const xm: CisField = { name: 'xm', label: 'Họ tên' };
const kssj: CisField = { name: 'kssj', label: 'Từ ngày', type: 'date' };
const jssj: CisField = { name: 'jssj', label: 'Đến ngày', type: 'date' };

export const CIS_WORKSPACES: Record<string, CisWorkspaceConfig> = {
  'bao-cao': { service: 'IReportDmnService', method: 'ReportList', fields: [kw], note: 'Gốc' },
  'benh-an-goc': { service: 'IInpatientPatientDmnService', method: 'GetInPatSearchPaginationList', fields: [zyh, xm], note: 'Danh sách bệnh nhân nội trú gốc' },
  'chi-dinh-phau-thuat': { service: 'IOperationDmnService', method: 'GetOperationPatSearchList', fields: [], note: 'Gốc' },
  'chi-dinh-xet-nghiem': { service: 'IMedicalRecordDmnService', method: 'GetJcDtxdmc', fields: [mzh], note: 'Chỉ định xét nghiệm gốc' },
  'chi-dinh': { service: 'IDoctorserviceDmnService', method: 'GetTodayValidService', fields: [zyh], note: 'Y lệnh còn hiệu lực gốc' },
  'chuan-bi-thuoc': { service: 'IPrepareMedicineApp', method: 'GetLossProfitReasonListByType', fields: [{ name: 'sylx', label: 'Tình hình thừa thiếu', defaultValue: '0', options: [{ value: '0', label: '0 — Báo hỏng' }, { value: '1', label: '1 — Báo thừa' }] }], note: 'Bản gốc (tham số sylx — sửa trường kssj/jssj sai gốc ở)' },
  'di-ung': { service: 'IAllergyManageDmnService', method: 'GetPatientGmxxList', fields: [kw], note: 'Gốc' },
  'dieu-duong-ngoai-tru': { service: 'IOutpatientNurseDmnServise', method: 'skintesfrom', fields: [kw, kssj, jssj], note: 'Bản gốc' },
  'don-thuoc-dien-tu': { service: 'IElectronicPrescriptionDmnService', method: 'GetGridJson', fields: [xm, kssj, jssj], note: 'Bản gốc' },
  'don-thuoc': { service: 'IPrescriptionDmnService', method: 'getdzcfnrxs', fields: [{ name: 'cfh', label: 'Số đơn thuốc' }], note: 'Nội dung đơn gốc' },
  'duyet-y-lenh': { service: 'IOrderAuditDmnService', method: 'GetWardTree', fields: [], note: 'Cây khu bệnh gốc' },
  'hang-doi': { service: 'IQueueDmnService', method: 'GetQueue', fields: [kw], note: 'Bản gốc' },
  'he-thong': { service: 'ISysUserDmnService', method: 'GetStaffListByOrg', fields: [], note: 'Danh sách nhân viên gốc' },
  'hoi-chan': { service: 'IClinicDmnService', method: 'GetClinicApplyGridJson', fields: [xm, kssj, jssj], note: 'Gốc' },
  'in-an': { service: 'IExceReportPrintDmnService', method: 'GetPatTree', fields: [kw], note: 'Gốc' },
  // dot-164: dữ liệu in thật thay mẫu Report Server — đúng action gốc
  // TreatmentPrintController.GetGridJson / ExceReportPrintController.QueryExecDetailGridJson.
  'in-an-dieu-tri': { service: 'ITreatmentPrintDmnService', method: 'GetDetailGridJson', fields: [zyh, kssj, jssj, { name: 'zyxz', label: 'Dài hạn/Tạm thời', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: '0 — Tạm thời' }, { value: '1', label: '1 — Dài hạn' }] }], note: 'Dữ liệu phiếu điều trị gốc' },
  'in-an-ngoai-le': { service: 'IExceReportPrintDmnService', method: 'QueryExecDetailGridJson', fields: [zyh, { name: 'zxsj', label: 'Thực hiện từ ngày', type: 'date' }, { name: 'zxsjend', label: 'Thực hiện đến ngày', type: 'date' }, { name: 'zxdlb', label: 'Loại thực hiện', options: [{ value: '', label: 'Vui lòng chọn' }, { value: 'zld', label: 'Lĩnh thuốc phiếu' }, { value: 'whd', label: 'Đơn khí dung' }, { value: 'jyd', label: 'Phiếu xét nghiệm' }, { value: 'jcd', label: 'Phiếu kiểm tra' }, { value: 'kfyd_yf', label: 'Phiếu thuốc uống' }, { value: 'zsd_yf', label: 'Đơn tiêm' }, { value: 'syd_yf', label: 'Phiếu truyền dịch' }, { value: 'yzd', label: 'Phiếu y lệnh' }, { value: 'zcy_yzlx', label: 'Phiếu đơn thuốc Đông y' }, { value: 'ypbj', label: 'Truyền dịch nhãn' }, { value: 'whbq', label: 'Khí dung nhãn' }, { value: 'jyztdy', label: 'Ống nghiệm nhãn' }] }, { name: 'yzxz', label: 'Tính chất y lệnh', defaultValue: 'qb', options: [{ value: 'qb', label: 'Tất cả' }, { value: '2', label: '2 — Dài hạn' }, { value: '1', label: '1 — Tạm thời' }] }], note: 'Chi tiết thực hiện gốc' },
  'kho-khoa': { service: 'IWZsldDmnService', method: 'GetProductStorage', fields: [kw], note: 'Tồn kho khoa gốc' },
  'lich-hen-phong-kham': { service: 'IClinicDmnService', method: 'GetClinicApplyGridJson', fields: [xm, kssj, jssj], note: 'Gốc' },
  'mau-benh-an': { service: 'IMRecordTemplateDmnService', method: 'SelectTemplateList', fields: [], note: 'Bản gốc' },
  'mau-chi-dinh': { service: 'IInspectionTemplateDmnService', method: 'GetTemplateListByType', fields: [], note: 'Gốc' },
  'mau-don-thuoc': { service: 'IPresTemplateDmnService', method: 'SelectCfTemplateList', fields: [kw], note: 'Bản gốc' },
  'nghiep-vu-chinh': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'Lượt khám gốc' },
  'nhap-vien': { service: 'IInpatientPatientDmnService', method: 'GetInPatSearchPaginationList', fields: [zyh, xm], note: 'Bản gốc' },
  'sinh-hieu': { service: 'IInpatientVitalSignsRepo', method: 'GetPaginationList', fields: [zyh, kssj, jssj], note: 'Bản gốc' },
  'thuc-hien-y-lenh': { service: 'IOrderExecutionDmnService', method: 'GetWardTree', fields: [], note: 'Cây khu bệnh gốc' },
  'tra-cuu-ngoai-tru': { service: 'IOutpatientQueryDmnService', method: 'GetOutpatientDetailGridJson', fields: [kssj, jssj], note: 'Gốc' },
  'tra-thuoc-noi-tru': { service: 'IInpatientMedReturnDmnService', method: 'GetPatTree', fields: [kw], note: 'Gốc' },
  'truyen-dich': { service: 'IMzsyypxxDmnService', method: 'SelectKhAndXm', fields: [mzh, kssj, jssj], note: 'Danh sách truyền dịch gốc' },
  'tu-dien-phu': { service: 'IAuxiliaryDictionaryRepo', method: 'GetListByOrg', fields: [], note: 'Gốc' },
  'tu-van-benh-nhan': { service: 'IOutpatientConsultDmnService', method: 'SelectConsultList', fields: [kw], note: 'Gốc' },
  'tu-van-dinh-duong': { service: 'IInpatientDietBaseRepo', method: 'GetGridList', fields: [kw], note: 'Gốc' },
  'danh-sach-benh-nhan': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'Bản gốc' },
  'kham-benh': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'Lượt khám gốc' },
  // dot-161: IVisitDeptSetApp chỉ có SubmitForm (ghi); đọc gốc là
  // IVisitDeptSetDmnService.SelectVisitDeptSet(Pagination, keyword, organizeId)
  // (DI CIS.API Program.cs:123; VisitDeptSetController.GetVisitDeptDetail cùng service).
  'danh-muc': { service: 'IVisitDeptSetDmnService', method: 'SelectVisitDeptSet', fields: [{ name: 'keyword', label: 'Từ khóa bác sĩ ra khám (nhập để tra)' }], note: 'Cài đặt bác sĩ ra khám gốc' },
  // dot-2006 (verify28): loại xét nghiệm chỉ-đọc đúng action gốc
  // InspectionCategoryController.GetTreeGridJson ->
  // IInspectionCategoryRepo.GetListByOrg(OrganizeId) (DI CIS.API
  // Program.cs; binder CisController tự điền orgId từ identity như
  // tu-dien-phu). Lọc keyword của gốc nằm ở controller, repo không
  // nhận keyword nên không khai field giả; thêm/sửa/xóa là ghi, chờ
  // quyết mở khóa ghi.
  'loai-xet-nghiem': { service: 'IInspectionCategoryRepo', method: 'GetListByOrg', fields: [], note: 'Loại xét nghiệm gốc của cơ sở (chỉ đọc)' },
  // dot-2006 (verify28): quản lý đặt lịch chỉ-đọc đúng action gốc
  // BespeakRegisterManageController.GetTreeGridJson ->
  // ISysBespeakRegisterDmnService.SelectSysBespeakregister(Pagination,
  // keyword, OrganizeId) (DI CIS.API; keyword khớp tên khoa/bác sĩ).
  // Lưu/hủy hẹn đã ở /dang-ky-kham; xếp lịch ghi chờ quyết mở khóa ghi.
  'quan-ly-dat-lich': { service: 'ISysBespeakRegisterDmnService', method: 'SelectSysBespeakregister', fields: [{ name: 'keyword', label: 'Từ khóa khoa/bác sĩ đặt lịch' }], note: 'Lịch đăng ký khám gốc (chỉ đọc)' },
  // dot-161: interface GetSfxmZxksSelectJson(string zyh, string kspy) — zyh
  // thực chất là orgId (impl + RehabController truyền OrganizeId), BFF tiêm
  // OrganizeId vào args.zyh; field tra cứu là kspy (impl: keyword).
  'vat-ly-tri-lieu': { service: 'IDoctorserviceDmnService', method: 'GetSfxmZxksSelectJson', fields: [{ name: 'kspy', label: 'Từ khóa khoa thực hiện' }], note: 'Khoa thực hiện gốc' },
};

/**
 * dot-1690 — pick args invoke theo đúng field workspace khai báo.
 * Trước đây allowlist chỉ khóa service/method, args client tự do:
 * gửi kèm organizeId/topOrganizeId/userCode/param lạ đều forward
 * xuống domain gốc (chỉ strip 4 param cấu hình server top-level),
 * rows=99999 kéo trang khổng lồ, field object/mảng/bool vỡ binder
 * thành 502, field có options nhận giá trị ngoài danh sách chọn.
 * Nay: chỉ field của (các) workspace khớp service/method + rows/page
 * (CisWorkspace gửi cố định rows:20/page:1) được qua; khóa lạ bỏ;
 * field trắng bỏ như cleanSearchFilters; số hữu hạn ép chuỗi như
 * form gửi; kiểu khác hoặc giá trị ngoài options -> lỗi tường minh.
 * Trả null khi service/method ngoài allowlist (route trả 403).
 */
export type PickInvokeArgsResult =
  | { ok: true; args: Record<string, unknown> }
  | { ok: false; error: string };

function invokePageArg(value: unknown, fallback: number, max: number): number {
  // dot-1767: rows/page '+20'/'20.'/'20.0' từng lùi mặc định dù là
  // nguyên thật như BFF dot-1756; phân số/hex/khoa học vẫn fallback.
  const text = typeof value === 'string' ? value.trim() : '';
  const n =
    typeof value === 'number'
      ? value
      : /^\+?\d+(?:\.0*)?$/.test(text)
        ? Number(text)
        : NaN;
  return Number.isFinite(n)
    ? Math.min(Math.max(1, Math.trunc(n)), max)
    : fallback;
}

/**
 * Ngày invoke hợp lệ (dot-1704, residual verify dot-1690 §7): field
 * type 'date' phía client là <input type="date"> nên payload chuẩn
 * luôn yyyy-mm-dd hoặc rỗng; trước đây chuỗi bất kỳ ('abc',
 * '2026-02-30', '2026/01/01') forward thẳng xuống domain gốc thành
 * lỗi binder/rỗng im lặng. Chỉ nhận ngày lịch thật đúng định dạng
 * đó (kiểm vòng tròn UTC, bắt 30/02 và tháng 13).
 */
export function isValidInvokeDate(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1) return false;
  const d = new Date(Date.UTC(2000, month - 1, day));
  d.setUTCFullYear(year);
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export function pickInvokeArgs(
  service: string,
  method: string,
  args: Record<string, unknown>,
): PickInvokeArgsResult | null {
  const configs = Object.values(CIS_WORKSPACES).filter(
    (w) => w.service === service && w.method === method,
  );
  if (configs.length === 0) return null;
  const fields = new Map<string, CisField>();
  for (const cfg of configs) {
    for (const f of cfg.fields) if (!fields.has(f.name)) fields.set(f.name, f);
  }
  const out: Record<string, unknown> = {
    rows: invokePageArg(args.rows, 20, 100),
    page: invokePageArg(args.page, 1, 100000),
  };
  for (const [name, field] of fields) {
    if (!Object.hasOwn(args, name)) continue;
    const raw = args[name];
    if (raw === null || raw === undefined) continue;
    if (
      typeof raw !== 'string' &&
      !(typeof raw === 'number' && Number.isFinite(raw))
    ) {
      return { ok: false, error: `Tham số ${name} không hợp lệ` };
    }
    const value = String(raw).trim();
    if (value === '') continue;
    if (field.options && !field.options.some((o) => o.value === value)) {
      return { ok: false, error: `Tham số ${name} không hợp lệ` };
    }
    if (field.type === 'date' && !isValidInvokeDate(value)) {
      return { ok: false, error: `Tham số ${name} không hợp lệ` };
    }
    out[name] = value;
  }
  // dot-1704: khoảng ngày ngược (từ > đến) từng forward thành danh
  // sách rỗng im lặng như không có dữ liệu; yyyy-mm-dd so chuỗi là
  // so thời gian. Chỉ xét cặp cả hai đều có mặt sau pick.
  for (const [start, end] of [
    ['kssj', 'jssj'],
    ['zxsj', 'zxsjend'],
  ] as const) {
    const from = out[start];
    const to = out[end];
    if (typeof from === 'string' && typeof to === 'string' && from > to) {
      return { ok: false, error: 'Khoảng ngày không hợp lệ — ngày bắt đầu sau ngày kết thúc' };
    }
  }
  return { ok: true, args: out };
}
