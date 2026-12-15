/**
 * dot-152 — allowlist endpoint parity OR.API mà BFF web-or được gọi.
 * Chỉ các action đã bọc từ controller gốc OR Web trong vòng này; endpoint
 * ngoài danh sách bị BFF chặn 403 (không proxy tự do vào OR.API).
 * `write: true` = action ghi (UI phải xác nhận; backend vẫn validate gốc).
 * KHÔNG có SystemManage/Common/GetNewFieldUniqueValueDB (cấm probe/sinh mã).
 */
export interface ParityEndpoint {
  path: string;
  write?: boolean;
}

const catalog = (name: string): ParityEndpoint[] => [
  { path: `/api/${name}/GetGridList` },
  { path: `/api/${name}/GetPagintionList` },
  { path: `/api/${name}/GetFormJson` },
  { path: `/api/${name}/submitForm`, write: true },
  { path: `/api/${name}/DeleteData`, write: true },
];

export const PARITY_ENDPOINTS: ParityEndpoint[] = [
  // Danh mục gốc (OPAnesthesia/OPStaff/OpNotchGrade/OpOperation/OpRoom)
  ...catalog('OPAnesthesia'),
  ...catalog('OPStaff'),
  ...catalog('OpNotchGrade'),
  ...catalog('OpOperation'),
  ...catalog('OpRoom'),
  // OpApply — đơn xin mổ
  { path: '/api/OpApply/Getbqlist' },
  { path: '/api/OpApply/GetOplist' },
  { path: '/api/OpApply/GetStafflist' },
  { path: '/api/OpApply/GetAneslist' },
  { path: '/api/OpApply/GetPatGridList' },
  { path: '/api/OpApply/GetPatInfo' },
  { path: '/api/OpApply/GetGridListOP' },
  { path: '/api/OpApply/GetFormJson' },
  { path: '/api/OpApply/SubmitForm', write: true },
  { path: '/api/OpApply/SubmitForm1', write: true },
  { path: '/api/OpApply/DeleteApply', write: true },
  { path: '/api/OpApply/DeleteApplyExtend', write: true },
  // OpArrangement — sắp xếp ca mổ
  { path: '/api/OpArrangement/GetGridList' },
  { path: '/api/OpArrangement/submitForm', write: true },
  { path: '/api/OpArrangement/getArrangeIdByApplyId' },
  { path: '/api/OpArrangement/GetArrangeObjByApplyId' },
  { path: '/api/OpArrangement/GetApplyInfoByKey' },
  { path: '/api/OpArrangement/DeleteForm', write: true },
  // OpRegister — đăng ký sau mổ
  { path: '/api/OpRegister/GetPagintionListForRegistration' },
  { path: '/api/OpRegister/getRegistrationInfo' },
  { path: '/api/OpRegister/submitForm', write: true },
  { path: '/api/OpRegister/getStaffRecordList' },
  { path: '/api/OpRegister/DeleteData', write: true },
  // SysChargeTemplate — mẫu phí mổ gốc
  { path: '/api/SysChargeTemplate/ChargeTemplate_GetGridJson' },
  { path: '/api/SysChargeTemplate/ChargeTemplate_SubmitForm', write: true },
  { path: '/api/SysChargeTemplate/GetDicChargeItems' },
  { path: '/api/SysChargeTemplate/ChargeTemplate_EditForm_Data' },
  { path: '/api/SysChargeTemplate/GetChargeTemplateChargeItemList' },
  // Common lookups
  { path: '/api/Common/Getbqlist' },
  { path: '/api/Common/GetOplist' },
  { path: '/api/Common/GetOperationAjax' },
  { path: '/api/Common/GetOperations' },
  { path: '/api/Common/GetStafflist' },
  { path: '/api/Common/GetAneslist' },
  { path: '/api/Common/GetRoomlist' },
  { path: '/api/Common/GetNotchGradelist' },
  // BaseData lookups
  { path: '/api/BaseData/GetDiagnosisList' },
  { path: '/api/BaseData/GetOperationList' },
  { path: '/api/BaseData/GetFloatStaffList' },
  // ORPatient — đăng ký mổ của bệnh nhân (endpoint có sẵn, nay wire thật)
  { path: '/api/ORPatient/ORPatList' },
];

export function findParityEndpoint(path: string): ParityEndpoint | undefined {
  return PARITY_ENDPOINTS.find((e) => e.path === path);
}
