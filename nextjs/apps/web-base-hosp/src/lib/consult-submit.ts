/**
 * dot-2568 review vòng 90 slice 2 (X-22/X-23, họ Consult ghi
 * A045/A046 — họ PARTIAL tiếp theo sau ReportManagement
 * dot-2566): 2 action ghi Consult trong allowlist BFF
 * (Consult_CreateExpertConsult/Consult_CreateNormalConsult)
 * trước đây không có validator, đi đường generic của base-bff.
 * Đối chiếu gốc: ExpertForm.cshtml tick tree chuyên gia thuộc
 * khoa, submit expert=String(getCheckedNodes()) csv gh +
 * ksCode=keyValue khoa đã chọn ở Index; NormalForm.cshtml ksCode
 * ẩn required + Khoa/Tổ chức disabled nạp InitConsultInfo, zssl
 * required type=number, submit {ksCode, zssl}. HOSP.API
 * BaseController.Sys2.cs Consult_CreateExpertConsult chỉ chặn
 * expert rỗng (PList bỏ phần tử rỗng) và từng gh không thấy
 * nhân viên zt=1 thuộc Org(r) — ksCode vắng/rỗng/khoa không tồn
 * tại không kiểm, entity ksCode=null/rỗng/khoa ma vẫn Insert
 * xt_zs mồ côi không hiện ở lưới khoa nào; gh trùng lặng lẽ
 * continue theo zsCode, gh lạ ở giữa danh sách throw sau khi đã
 * Insert các gh trước (ghi dở, client chỉ thấy lỗi). Consult_
 * CreateNormalConsult zssl=PInt(r,"zssl")??0 chỉ chặn ngoài
 * 0..200 nên thiếu/rỗng/0 = Success giả 0 phòng khám được tạo
 * (UI Next consult.ts validateZssl ép 1..200 nhưng gọi thẳng
 * /api/base bỏ qua được); ksCode thiếu rơi lỗi "Không tìm thấy
 * khoa" chung chung. P/PList/PInt đọc Extra không phân biệt
 * hoa/thường, ExtraToken lấy khóa đầu nên ksCode+KSCODE (hay
 * expert/Expert, zssl/ZSSL) lệch giá trị là mơ hồ theo thứ tự
 * khóa JSON; P còn nhận mảng -> csv, bool -> "true"/"false".
 *
 * Audit/identity: SysConsultEntity (xt_zs) audit CreatorCode/
 * CreateTime/LastModifierCode/LastModifyTime + OrganizeId/zt/
 * zsCode/zsmc/ys/xh/py/px do API dựng từ staff/dept + Org(r)
 * (tổ chức phiên) + entity.Create() đóng — client không có
 * trường nào để khai; nhưng payload phẳng kèm entity{...}/zt/
 * zsCode/xh/orgId/orgName/ksmc/scopeOrganizeId/page/rows trước
 * đây lọt nguyên qua BFF tới API (sanitize toàn cục
 * dot-2547/2553 chỉ cắt audit/identity đã biết). Validator
 * allowlist đúng param gốc từng action ({expert,ksCode} /
 * {ksCode,zssl}), cắt phần còn lại fail-closed như tiền lệ
 * role-submit dot-2562; scopeOrganizeId bị cắt nên ghi luôn theo
 * tổ chức phiên, không đổi cơ sở qua marker đọc.
 *
 * Quy ước như tiền lệ validator họ khác: khóa khác hoa/thường
 * vẫn nhận như P/PList gốc nhưng hai khóa cùng trường lệch giá
 * trị đã chuẩn hóa = mơ hồ, chặn, khớp thì gộp về một khóa
 * canonical; ksCode chuỗi không trắng, không khoảng trắng bên
 * trong (mã khoa), trim tại chỗ; expert csv hoặc mảng chuỗi như
 * PList, từng gh chuỗi không trắng/không khoảng trắng bên trong,
 * phần tử rỗng chặn (thay vì PList bỏ lặng rồi ghi dở), trùng
 * dedupe giữ thứ tự (gốc continue theo zsCode nên kết quả cuối
 * như nhau), chuẩn hóa csv; zssl bắt buộc nguyên 1..200 (số
 * hoặc chuỗi số, chuẩn hóa số) — 0 chặn vì form gốc required +
 * UI 1..200, tạo 0 phòng mà báo thành công là thành công giả,
 * trần 200 giữ nguyên guard API. Hàm sửa payload đã sanitize,
 * trả lỗi tiếng Việt hoặc null khi hợp lệ; action ngoài họ trả
 * null, không sửa payload.
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

const KNOWN_LOWERS = new Set(['expert', 'kscode', 'zssl']);

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Mã không trắng, không khoảng trắng bên trong (ksCode/gh). */
function codeText(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  // dot-2662: phẩy/control/zero-width/'&nbsp;' cũng là mã
  // khoa/gh không thể tồn tại (gh mảng 'gh1,gh2' lọt trước).
  if (trimmed === '' || isBadKeyText(trimmed)) return null;
  return trimmed;
}

/**
 * ksCode bắt buộc: mọi khóa khác hoa/thường phải cùng một mã
 * (P gốc lấy khóa đầu, lệch nhau = mơ hồ). Gộp về khóa canonical.
 */
function requireKsCode(payload: Record<string, unknown>): string | null {
  let seen: string | null = null;
  for (const key of matchingKeys(payload, 'kscode')) {
    const code = codeText(payload[key]);
    if (code === null) return 'Vui lòng chọn khoa';
    if (seen !== null && seen !== code) return 'Khoa không hợp lệ';
    seen = code;
    if (key !== 'ksCode') delete payload[key];
  }
  if (seen === null) return 'Vui lòng chọn khoa';
  payload.ksCode = seen;
  return null;
}

/** Chuẩn hóa một giá trị expert (csv/mảng) thành csv dedupe; null khi lệch. */
function expertCsv(v: unknown): string | null {
  const parts: unknown[] =
    typeof v === 'string' ? v.split(',') : Array.isArray(v) ? v : [];
  if (parts.length === 0) return null;
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const gh = codeText(part);
    // Phần tử rỗng/sai kiểu: PList gốc bỏ lặng, API ghi dở các
    // gh trước rồi mới throw ở gh lạ — chặn từ BFF fail-closed.
    if (gh === null) return null;
    // dot-2688: trùng gh khác hoa/thường là cùng nhân viên
    // (SQL CI) — dedupe giữ đầu như auth-organize/core.
    if (!seen.has(gh.toLowerCase())) {
      seen.add(gh.toLowerCase());
      out.push(gh);
    }
  }
  return out.length > 0 ? out.join(',') : null;
}

function requireExpert(payload: Record<string, unknown>): string | null {
  let seen: string | null = null;
  for (const key of matchingKeys(payload, 'expert')) {
    const csv = expertCsv(payload[key]);
    if (csv === null) return 'Vui lòng chọn chuyên gia.';
    if (seen !== null && seen !== csv) {
      return 'Danh sách chuyên gia không hợp lệ';
    }
    seen = csv;
    if (key !== 'expert') delete payload[key];
  }
  if (seen === null) return 'Vui lòng chọn chuyên gia.';
  payload.expert = seen;
  return null;
}

/** zssl nguyên 1..200 từ số/chuỗi số (PInt gốc + UI 1..200). */
function zsslValue(v: unknown): number | null {
  const n =
    typeof v === 'number'
      ? v
      : typeof v === 'string' && /^[+-]?\d+$/.test(v.trim())
        ? Number(v.trim())
        : null;
  if (n === null || !Number.isInteger(n) || n < 1 || n > 200) return null;
  return n;
}

function requireZssl(payload: Record<string, unknown>): string | null {
  let seen: number | null = null;
  for (const key of matchingKeys(payload, 'zssl')) {
    const n = zsslValue(payload[key]);
    if (n === null) {
      return 'Số phòng khám phải là số nguyên từ 1 đến 200.';
    }
    if (seen !== null && seen !== n) return 'Số phòng khám không hợp lệ';
    seen = n;
    if (key !== 'zssl') delete payload[key];
  }
  if (seen === null) return 'Vui lòng nhập số phòng khám.';
  payload.zssl = seen;
  return null;
}

/** Cắt mọi khóa ngoài param gốc của action (audit/identity/entity-only). */
function prunePayload(
  payload: Record<string, unknown>,
  allowed: Set<string>,
): void {
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) delete payload[key];
  }
}

export function validateConsultWrite(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  // dot-2662 review121: alias gấp padded/fullwidth/zero-width
  // bị prune cắt lặng (mơ hồ expert/ksCode/zssl, audit alias
  // biến mất) — chặn tường minh như core/catalog dot-2656.
  if (
    (action === 'Consult_CreateExpertConsult' ||
      action === 'Consult_CreateNormalConsult') &&
    hasFoldedAliasKey(payload, KNOWN_LOWERS)
  ) {
    return 'Bản ghi không hợp lệ';
  }
  if (action === 'Consult_CreateExpertConsult') {
    const ksError = requireKsCode(payload);
    if (ksError) return ksError;
    const expertError = requireExpert(payload);
    if (expertError) return expertError;
    prunePayload(payload, new Set(['expert', 'ksCode']));
    return null;
  }
  if (action === 'Consult_CreateNormalConsult') {
    const ksError = requireKsCode(payload);
    if (ksError) return ksError;
    const zsslError = requireZssl(payload);
    if (zsslError) return zsslError;
    prunePayload(payload, new Set(['ksCode', 'zssl']));
    return null;
  }
  return null;
}
