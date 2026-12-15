import { settApiUrl } from './env';

/**
 * dot-154 Sett parity phần 1 — BFF client gọi Sett.API /api/Parity/{action}.
 * Allowlist đúng 98 action (27 dot-154 + 20 dot-155 + 51 dot-156) backend ParityService; ngoài allowlist BFF trả 403.
 * OrganizeId/operator do BFF inject từ session, client không override được
 * (strip các key identity khỏi params trước khi gửi).
 */
export const SETT_PARITY_ACTIONS = [
  'OutpatientReg_SelectRegisterlist',
  'OutpatientReg_GetRegListJson',
  'OutpatientReg_PatSearchInfo',
  'OutpatientReg_GetRegScheduleList',
  'OutpatientReg_Save',
  'CancelOutpatientReg_SaveCancelRegister',
  'OutpatCharge_GetpatientAccountList',
  'OutpatCharge_GetpatientAccountInfo',
  'OutpatCharge_GetUnSettedPrescriptionBymzh',
  'OutpatCharge_GetOutpatientSettDetailGridJson',
  'OutpatCharge_GetSettPatientInfo',
  'Inpatient_GetInpatientListJson',
  'Inpatient_GridInPatientGridJson',
  'Inpatient_SaveAdmission',
  'Inpatient_CancelAdmission',
  'AccountManage_PatSearchInfo',
  'AccountManage_GetZhyeByPatid',
  'AccountManage_GetBasicZhInfoJson',
  'AccountManage_AddReserveAccount',
  'AccountManage_PayDepositPost',
  'AccountManage_ExitDepositPost',
  'DischargeSettle_GetZybrInfo',
  'DischargeSettle_GetInpatientSettleStatusDetail',
  'DischargeSettle_GetDetailedQuery',
  'DischargeSettle_GetHospPreSettInfo',
  'BookkeepInHos_GetGridJson',
  'BookkeepInHos_GetAccountingStatusDetail',
  'OutpatientReg_SaveChargeFee',
  'OutpatCharge_CancelCharge',
  'OutpatCharge_SubmitForm',
  'Refund_btnQueryFph',
  'Refund_GetMZJSByJsnm',
  'Refund_GetGridViewMxByJsnm',
  'Refund_btnReturn',
  'InpatientRefund_InpatientRefundQuery',
  'InpatientRefund_SaveRefund',
  'DischargeSettle_SaveSettle',
  'DischargeSettle_DoCancel',
  'DaySettle_GetDaySettListJson',
  'DaySettle_GetLastDaySettTime',
  'DaySettle_SaveOutpatientDaySettle',
  'DaySettle_SaveInpatientDaySettle',
  'DaySettle_CancleDaySettleInfo',
  'Report_GetRevenueByDay',
  'Report_GetRevenueByDept',
  'Report_GetRevenueByMonth',
  'SystemManage_GetCatalogList',
  // dot-156 phần 3
  'PatientCenter_PatSearchInfo',
  'PatientCenter_PatZyInfo',
  'PatientCenter_GetFeeInfoGridList',
  'PatientCenter_GetFeeInfobySfdl',
  'PatientCenter_GetAdvancePayment',
  'PatientCenter_GetZdGridList',
  'HospiterRes_GetGridJson',
  'HospiterRes_GetFormJson',
  'HospiterRes_SubmitForm',
  'HospiterRes_GetCardNoInfo',
  'HospiterRes_SubmitCard',
  'HospiterRes_CardVoids',
  'KPI_MedicalOrg_GetConfigGridJson',
  'KPI_MedicalOrg_SubmitConfig',
  'KPI_MedicalOrg_DeleteConfig',
  'KPI_MedicalOrg_CheckIsGenerated',
  'KPI_MedicalOrg_DoGenerate',
  'KPI_Therapeutist_GetConfigGridJson',
  'KPI_Therapeutist_SubmitConfig',
  'KPI_Therapeutist_DeleteConfig',
  'KPI_Therapeutist_CheckIsGenerated',
  'KPI_Therapeutist_DoGenerate',
  'CommercialInsurance_GetListJson',
  'CommercialInsurance_SubmitForm',
  'CommercialInsurance_DeleteForm',
  'CommercialInsuranceFiling_SelectList',
  'CommercialInsuranceFiling_SubmitForm',
  'CommercialInsuranceFiling_DeleteForm',
  'MedicalInsurance_SelectFilingList',
  'MedicalInsurance_SubmitForm',
  'MedicalInsurance_DeleteForm',
  'FeeConfirm_GetFeeList',
  'SystemManage_SubmitCatalog',
  'SystemManage_DeleteCatalog',
  'SystemManage_GetConfigList',
  'SystemManage_SubmitConfig',
  'BusinessManage_SelectRegChargeQuery',
  'BusinessManage_GetRecordsByJsnm',
  'DeanInquiry_GetDailySummary',
  'DeanInquiry_GetDeptRanking',
  'DeanInquiry_GetDoctorRanking',
  'Highcharts_GetVisitNum',
  'Highcharts_GetInpatientVisitNum',
  'Therapeutist_GetStaffHourList',
  'NonTreatment_SelectPatientInfo',
  'NonTreatment_SelectList',
  'IssueTreat_GetListJson',
  'IssueTreat_Involid',
  'SystemSecurity_GetLogList',
  'DRG_GetUploadList',
  'DRG_Upload',
] as const;

export type SettParityAction = (typeof SETT_PARITY_ACTIONS)[number];

const IDENTITY_KEYS = new Set([
  'organizeid',
  'toporganizeid',
  'user',
  'usercode',
  'creatorcode',
  'lastmodifiercode',
  'appid',
]);

export function sanitizeParityParams(
  params: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (IDENTITY_KEYS.has(k.toLowerCase())) continue;
    if (v === undefined || v === null || v === '') continue;
    out[k] = v;
  }
  return out;
}

export interface ParityResult {
  code: number;
  msg: string;
  data: unknown;
}

export async function callSettParity(
  organizeId: string,
  userCode: string,
  action: SettParityAction,
  params: Record<string, unknown>,
): Promise<ParityResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const key = process.env.SETT_PARITY_KEY;
  if (key) headers['X-Parity-Key'] = key;
  const res = await fetch(`${settApiUrl()}/api/Parity/${action}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      AppId: 'Sett',
      OrganizeId: organizeId,
      user: userCode,
      methodcode: action,
      paradata: sanitizeParityParams(params),
    }),
  });
  if (!res.ok) throw new Error(`Sett.API trả HTTP ${res.status} ở Parity/${action}`);
  const json = (await res.json()) as { code?: number; msg?: string; data?: unknown };
  return { code: json.code ?? 20000, msg: json.msg ?? '', data: json.data ?? null };
}
