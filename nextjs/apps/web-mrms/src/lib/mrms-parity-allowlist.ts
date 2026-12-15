/**
 * dot-153 — allowlist endpoint parity MRMS.API mà BFF web-mrms được gọi.
 * Chỉ action đã bọc từ controller gốc MRMS Web; ngoài danh sách BFF chặn 403.
 * KHÔNG có MainRecord/MedicalRecordExportQuery (hard-ban export CSV đĩa máy chủ).
 */
export interface ParityEndpoint { path: string; write?: boolean }
const w = (path: string): ParityEndpoint => ({ path, write: true });
const r = (path: string): ParityEndpoint => ({ path });
const scaffold = (n: string): ParityEndpoint[] => [
  r(`/api/${n}/GetFormJson`), w(`/api/${n}/SubmitForm`), w(`/api/${n}/DeleteForm`),
];
export const PARITY_ENDPOINTS: ParityEndpoint[] = [
  // MainRecord (MRHomePage) — trừ MedicalRecordExportQuery hard-ban
  r('/api/MainRecord/GetGridList'), r('/api/MainRecord/GetEMRPatGridList'),
  r('/api/MainRecord/GetFormJson'), r('/api/MainRecord/GetFormJsonFee'),
  r('/api/MainRecord/GetZdGridList'), r('/api/MainRecord/GetOpGridList'),
  w('/api/MainRecord/SubmitZdList'), w('/api/MainRecord/SubmitOpList'),
  w('/api/MainRecord/SubmitPatBasic'), w('/api/MainRecord/SubmitMR'),
  w('/api/MainRecord/guidang'), w('/api/MainRecord/CXguidang'), w('/api/MainRecord/CXGDZT'),
  r('/api/MainRecord/AjaxValueIndex'), r('/api/MainRecord/SettlementQuery'),
  r('/api/MainRecord/DiagnosticSave'),
  // MrDept / MrFee / MrFeeItem / MrFeeRel
  r('/api/MrDept/GetPagintionList'), r('/api/MrDept/GetDicDeptList'), w('/api/MrDept/SubmitForm'),
  r('/api/MrDept/GetPagintionDicDeptList'), w('/api/MrDept/SubmitDicDept'),
  r('/api/MrDept/GetFormJson'), w('/api/MrDept/DeleteData'),
  r('/api/MrFee/GetPagintionList'), r('/api/MrFee/GetFormJson'), r('/api/MrFee/GetFeeOne'),
  r('/api/MrFee/GetFeeTwo'), w('/api/MrFee/submitForm'), w('/api/MrFee/DeleteData'),
  r('/api/MrFeeItem/getFeeTree'), r('/api/MrFeeItem/GetPagintionListById'),
  r('/api/MrFeeItem/GetPagintionItem'), w('/api/MrFeeItem/Save'),
  w('/api/MrFeeItem/SavebyHISsfdl'), w('/api/MrFeeItem/SavebySfxm'), w('/api/MrFeeItem/DeleteForm'),
  r('/api/MrFeeRel/GetPagintionList'), r('/api/MrFeeRel/GetFeeSel'),
  r('/api/MrFeeRel/GetFormJson'), w('/api/MrFeeRel/Save'),
  // Record / PatientHistory / Common
  r('/api/Record/PatList'), r('/api/Record/GetMedRecordTree'),
  r('/api/Record/LoadMedicalRecordHtml'), r('/api/Record/PreView'),
  r('/api/Record/HandleDCWriterServicePage'), r('/api/Record/GetBasyByZYH'),
  w('/api/Record/LockRecord'), w('/api/Record/updateRecordStu'),
  r('/api/PatientHistory/GetPagintionHospitalList'), r('/api/PatientHistory/GetFormJson'),
  r('/api/PatientHistory/GetPagintionZdList'), r('/api/PatientHistory/GetPagintionSSList'),
  r('/api/Common/GetDiagList'), r('/api/Common/GetDiagnosisList'), r('/api/Common/GetOperationList'),
  r('/api/Common/GetAnesList'), r('/api/Common/GetNotchGradeList'), r('/api/Common/GetCommonList'),
  r('/api/Common/GetDepartment'), r('/api/Common/GetXtbrxz'), r('/api/Common/GetNationality'),
  r('/api/Common/GetNationas'), r('/api/Common/GetStaffListByDutyCode'), r('/api/Common/GetHisSfdl'),
  // dot-160 Sys_Config (Default/SysConfigList+Submit, logic Sett GetConfigList/SubmitConfig)
  r('/api/Default/SysConfigList'), w('/api/Default/SysConfigSubmit'),
  // Báo cáo thống kê dữ liệu gốc thay iframe report server
  r('/api/ReportStats/Query'), r('/api/ReportStats/getOrgId'),
  // Scaffold root
  ...scaffold('Mrbasy'), ...scaffold('Mrbasyss'), ...scaffold('Mrbasyzd'),
  ...scaffold('Mrdicblzd'), ...scaffold('Mrdicdept'), ...scaffold('Mrreldept'),
];
export function findParityEndpoint(path: string): ParityEndpoint | undefined {
  return PARITY_ENDPOINTS.find((e) => e.path === path);
}
