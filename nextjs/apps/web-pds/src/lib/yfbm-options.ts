/**
 * dot-1487 — kho/nhà thuốc (yfbm) động theo phiên, bỏ hardcode demo
 * 00000018–00000021 khắp web-pds.
 *
 * Gốc PDS Web: đăng nhập (LoginController.OprBeforeSave, Is_UserYfbmRelated=true)
 * lấy GetYfbmCodeListByUserId(userId, organizeId) vào phiên và đặt
 * Constants.CurrentYfbm = phần tử ĐẦU danh sách (FirstOrDefault); người dùng
 * chuyển kho trong danh sách của mình (Home/SetUserPharmacy, kiểm tra code
 * thuộc danh sách user). Vì vậy:
 * - options = danh sách kho user được gán, KHÔNG phải catalog toàn tổ chức;
 * - mặc định "kho hiện tại" = phần tử đầu danh sách (defaultFirstOption);
 * - kho đích/nhận/xuất không có mặc định gốc — người dùng phải chọn.
 *
 * Endpoint đã có sẵn trong allowlist BFF từ dot-151:
 * POST /api/PharmacyDrugStorage/PharmacyDepartmentList
 *   -> GetUserPharmacyDepartmentList(OrganizeId, userId)
 *   -> [{ yfbmCode, yfbmmc }] (Sys_UserYfbm zt=1 + xt_yfbm zt=1, đúng org).
 * BFF tự chèn userId từ session (client không lái được, xem pds-parity.ts).
 * Danh sách rỗng = tài khoản chưa được gán kho: select rỗng trung thực,
 * trường bắt buộc chặn gửi — đúng gốc khi CurrentYfbm trống, không bịa kho.
 */
import { identityText } from './identity-text';

export const YFBM_OPTIONS_ENDPOINT = '/api/PharmacyDrugStorage/PharmacyDepartmentList';

/** Props dùng chung cho field/filter kho trong ParityPanel/StockActionPanel. */
export const YFBM_OPTIONS = {
  optionsEndpoint: YFBM_OPTIONS_ENDPOINT,
  idField: 'yfbmCode',
  textField: 'yfbmmc',
} as const;

export interface SelectOption {
  value: string;
  label: string;
}

/**
 * Chuẩn hóa rows lookup [{idField, textField}] thành options: bỏ dòng thiếu
 * mã, khử trùng mã (giữ dòng đầu — thứ tự backend quyết định mặc định),
 * nhãn thiếu thì dùng chính mã (không bịa tên kho).
 */
export function toSelectOptions(
  data: unknown,
  idField = 'id',
  textField = 'text',
): SelectOption[] {
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const out: SelectOption[] = [];
  for (const row of data as Record<string, unknown>[]) {
    // dot-2063: mã kho rác bỏ dòng — mảng ['0001'] không thành kho
    // thật chọn/gửi được, object không thành '[object Object]'.
    const value = identityText(row?.[idField]);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    const label = identityText(row?.[textField]);
    out.push({ value, label: label || value });
  }
  return out;
}

/** Gọi BFF parity lấy options; cache theo endpoint+params trong vòng đời trang
 * (một trang có nhiều panel kho — chỉ gọi danh sách kho một lần). Lỗi thì
 * xóa cache để lần thử sau gọi lại thật. */
const optionsCache = new Map<string, Promise<SelectOption[]>>();

export function fetchParityOptions(
  endpoint: string,
  params: Record<string, unknown> = {},
  idField = 'id',
  textField = 'text',
): Promise<SelectOption[]> {
  const key = `${endpoint}|${JSON.stringify(params)}|${idField}|${textField}`;
  let cached = optionsCache.get(key);
  if (!cached) {
    cached = (async () => {
      const res = await fetch('/api/pds/parity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint, params }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; data?: unknown; error?: string }
        | null;
      if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
      return toSelectOptions(json.data, idField, textField);
    })();
    optionsCache.set(key, cached);
    cached.catch(() => optionsCache.delete(key));
  }
  return cached;
}

/** Danh sách kho của user đăng nhập (options + mặc định phần tử đầu). */
export function fetchYfbmOptions(): Promise<SelectOption[]> {
  return fetchParityOptions(YFBM_OPTIONS_ENDPOINT, {}, YFBM_OPTIONS.idField, YFBM_OPTIONS.textField);
}
