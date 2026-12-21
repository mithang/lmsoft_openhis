import { settApiUrl } from './env';
import { DEMO_ORGANIZE_ID } from './pds-api';

/**
 * dot-163 — BFF client gọi Sett.API api/OutpatientPharmacy/{action}
 * (phát thuốc ngoại trú, endpoint gốc PDS Web gọi qua SiteSettAPIHelper,
 * nay port vào Sett.API đọc thật mz_cf/mz_cfmx).
 * Allowlist đúng các action backend có; ngoài allowlist BFF trả 403.
 * OrganizeId/user do BFF inject từ session, client không override được
 * (strip các key identity khỏi params trước khi gửi). Nếu env
 * SETT_PARITY_KEY có trong env app thì gửi header X-Parity-Key (cùng mẫu
 * web-sett sett-parity dot-154); chưa đặt thì backend giữ hành vi gốc
 * không auth — F-API-01 đang chờ quyết user.
 * Ghi Updatefyzt: backend trả FAIL OUTPATIENT_PHARMACY_WRITE_NOT_APPROVED
 * (chờ quyết token/F-API-01) — BFF giữ nguyên lỗi, không giả lập thành công.
 */
export const OUTPATIENT_PHARMACY_READ_ACTIONS = [
  'WaitingDispenseMedicineQuery',
  'GetpyParListBycfnm',
  'GetcfInfoBycfnm',
  'GetfyMainInfoList',
  'GetfyDetailInfoList',
  'DeliveryRpDetailQuery',
] as const;

export const OUTPATIENT_PHARMACY_WRITE_ACTIONS = ['Updatefyzt'] as const;

export const OUTPATIENT_PHARMACY_ACTIONS = [
  ...OUTPATIENT_PHARMACY_READ_ACTIONS,
  ...OUTPATIENT_PHARMACY_WRITE_ACTIONS,
] as const;

export type OutpatientPharmacyAction = (typeof OUTPATIENT_PHARMACY_ACTIONS)[number];

export function isOutpatientPharmacyAction(v: string): v is OutpatientPharmacyAction {
  return (OUTPATIENT_PHARMACY_ACTIONS as readonly string[]).includes(v);
}

const IDENTITY_KEYS = new Set([
  'organizeid',
  'toporganizeid',
  'user',
  'usercode',
  'creatorcode',
  'lastmodifiercode',
  'appid',
  'token',
  'tokentype',
]);

export function sanitizeOutpatientParams(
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

/** Lỗi nghiệp vụ từ Sett.API — giữ msg + sub_code (vd OUTPATIENT_PHARMACY_WRITE_NOT_APPROVED). */
export class OutpatientPharmacyError extends Error {
  code: number | string;
  constructor(message: string, code: number | string) {
    super(message);
    this.code = code;
  }
}

export interface OutpatientOperator {
  organizeId?: string | null;
  topOrganizeId?: string | null;
  userCode?: string | null;
}

/** Envelope BFF {OrganizeId,user,paradata} — backend OutpatientPharmacyController nhận cả shape này lẫn body phẳng gốc. */
export function outpatientEnvelope(
  operator: OutpatientOperator,
  params: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    AppId: 'PDS',
    OrganizeId: operator.organizeId || operator.topOrganizeId || DEMO_ORGANIZE_ID,
    user: operator.userCode || '',
    paradata: sanitizeOutpatientParams(params),
  };
}

export async function callOutpatientPharmacy<T = unknown>(
  operator: OutpatientOperator,
  action: OutpatientPharmacyAction,
  params: Record<string, unknown> = {},
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const key = process.env.SETT_PARITY_KEY;
  if (key) headers['X-Parity-Key'] = key;
  const res = await fetch(`${settApiUrl()}/api/OutpatientPharmacy/${action}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(outpatientEnvelope(operator, params)),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) {
    throw new OutpatientPharmacyError(
      `Sett.API trả HTTP ${res.status} ở OutpatientPharmacy/${action}`,
      `HTTP_${res.status}`,
    );
  }
  const json = (await res.json()) as {
    code?: number;
    sub_code?: string | null;
    sub_msg?: string | null;
    msg?: string | null;
    data?: unknown;
  };
  if (json.code !== 10000) {
    throw new OutpatientPharmacyError(
      // dot-2110: sub_msg trắng/object chặn msg thật / thành '[object Object]'.
      (typeof json.sub_msg === 'string' && json.sub_msg.trim()
        ? json.sub_msg.trim()
        : typeof json.msg === 'string' && json.msg.trim()
          ? json.msg.trim()
          : `Sett.API lỗi mã ${json.code ?? 'không rõ'}`),
      json.sub_code || json.code || 'UNKNOWN',
    );
  }
  return json.data as T;
}

/** Nhãn fybz gốc (EnumFybz): 0=chưa xếp,1=đã xếp,2=đã phát,3=đã trả. */
export function fybzLabel(v: unknown): string {
  // dot-2056: chỉ mã scalar — mảng ['1'] trước đây khớp giả 'Đã xếp',
  // object/bool/Infinity/trắng thành '[object Object]'/'true'/trắng thô.
  const code =
    typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  switch (code) {
    case '0':
      return 'Chưa xếp';
    case '1':
      return 'Đã xếp';
    case '2':
      return 'Đã phát';
    case '3':
      return 'Đã trả';
    default:
      return code === '' ? '—' : code;
  }
}
