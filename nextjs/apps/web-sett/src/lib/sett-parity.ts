import { settApiUrl } from './env';

/**
 * dot-154 Sett parity phần 1 — BFF client gọi Sett.API /api/Parity/{action}.
 * Allowlist đúng 27 action backend ParityService; ngoài allowlist BFF trả 403.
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
