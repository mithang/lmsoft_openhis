import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import {
  BASE_FORBIDDEN_FIELDS,
  BASE_READ_ACTIONS,
  BASE_WRITE_ACTIONS,
  sanitizeBasePayload,
} from './base-actions';
import { callBase, identityFromOperator, type BaseCallContext } from './base-api';
import { invalidateMustChangePasswordCache } from './baseapi';
import {
  MUST_CHANGE_PASSWORD_ERROR,
  MUST_CHANGE_PASSWORD_KIND,
  PASSWORD_CHANGED_RELOGIN_ERROR,
  clearMustChangeSession,
  operatorMustChangePassword,
} from './must-change-password';
import { validatePersonalPasswordValue } from './personal-password';
import {
  clearSessionCookieHeader,
  getSession,
  SESSION_COOKIE,
  sessionCookieHeader,
  withSessionRefresh,
} from './session';
import { intParamOf } from './int-param';
import { BASE_JSON_MAX_BYTES, readJsonBody } from './json-body';
import { byteLimitError } from './utf8-byte-length';

/**
 * Khung BFF Base dot-147: GET /api/base?action=<đọc>&... , POST /api/base
 * {action:<ghi>,...}. Session 401, action ngoài allowlist 403, upstream 502,
 * trả {ok:true,data,count}. Identity + OrganizeId từ operator session —
 * client không khai được (sanitize bỏ trường cấm, envelope ghi đè).
 */

export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

/**
 * dot-3353: OrganizeId envelope /api/base = topOrganizeId, rồi
 * organizeId, thiếu/trắng cả hai mới dùng tổ chức demo đã probe
 * (hành vi fallback cũ). Trước đây `topOrganizeId ?? organizeId ??
 * DEMO` để lọt ''/' ' (không nullish) che organizeId thật và gửi
 * OrganizeId trắng lên HOSP.API cho mọi action ma trận dot-3343 ->
 * rỗng/lỗi giả; giá trị có khoảng trắng bao cũng gửi nguyên văn.
 * Nay trim 2 phía, trắng coi như thiếu (cùng họ dot-3348 catalog/
 * Manage, sót ở BFF chính này).
 */
export function resolveBaseOrganizeId(operator: {
  topOrganizeId?: string | null;
  organizeId?: string | null;
}): string {
  return operator.topOrganizeId?.trim() || operator.organizeId?.trim() || DEMO_ORGANIZE_ID;
}

export function baseContextFromSession(req: NextRequest): BaseCallContext | null {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return null;
  return {
    identity: identityFromOperator(operator),
    organizeId: resolveBaseOrganizeId(operator),
  };
}

/**
 * dot-3353: page/rows có mặt mà hỏng -> lỗi 400 tường minh, không
 * nuốt thành mặc định. dot-2097 chỉ chặn chuỗi không phải nguyên
 * thập phân thuần/trần int32 rồi lùi page 1/rows 20, và số POST
 * 1.5/-1/1e20/bool/mảng đi thẳng xuống bind Pagination int? gốc
 * (tràn/mặc định mờ) — client tưởng đang ở trang mình xin, dữ
 * liệu lại là trang khác (cùng họ fail-closed dot-3348 drug-usage,
 * dot-2088 chan-doan/thuoc). Vắng mặt giữ nguyên (backend Page()
 * mặc định page 1/rows 15, trần rows 500 do backend clamp như
 * gốc); chuỗi nguyên hợp lệ ép số như cũ. `pagination` lồng
 * {page,rows} backend cũng đọc (BaseController.Page) nên kiểm
 * cùng luật; pagination không phải đối tượng -> 400 thay vì bind
 * lỗi mờ phía vendor. Trả thông điệp lỗi hoặc null khi hợp lệ;
 * payload được chuẩn hóa tại chỗ.
 */
export function validateBasePagination(payload: Record<string, unknown>): string | null {
  // Vòng 80 S1: gom biến thể fold của page/rows/pagination như
  // foldIdentityKey vòng 78 — backend BaseRequest bind property
  // không phân biệt hoa-thường (Newtonsoft) nên {Page:-1} hay
  // {Pagination:{page hỏng}} trước đây lách chốt 400 này rồi bị
  // Page() phía backend lặng lẽ kẹp về mặc định. Biến thể trùng
  // lệch giá trị là mơ hồ (binder lấy biến thể ghi sau thắng)
  // nên lỗi tường minh; nhất quán gom về khóa canonical duy
  // nhất. Khóa gần giống (page2, pageSize) không gấp trùng nên
  // giữ nguyên, []/false/null/0 ngoài phân trang không đụng.
  const check = (box: Record<string, unknown>): boolean => {
    for (const canonical of ['page', 'rows'] as const) {
      const keys = Object.keys(box).filter(
        (k) => foldKeyMatches(k, canonical),
      );
      if (!keys.length) continue;
      let normalized: number | undefined;
      for (const k of keys) {
        const v = box[k];
        const n = typeof v === 'string' ? intParamOf(v, NaN) : typeof v === 'number' ? v : NaN;
        if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) return false;
        if (normalized !== undefined && normalized !== n) return false;
        normalized = n;
      }
      for (const k of keys) if (k !== canonical) delete box[k];
      box[canonical] = normalized;
    }
    return true;
  };
  if (!check(payload)) return 'Tham số truy vấn không hợp lệ';
  const paginationKeys = Object.keys(payload).filter(
    (k) => foldKeyMatches(k, 'pagination'),
  );
  if (paginationKeys.length) {
    let kept: Record<string, unknown> | undefined;
    for (const k of paginationKeys) {
      const pagination = payload[k];
      if (!pagination || typeof pagination !== 'object' || Array.isArray(pagination)) {
        return 'Tham số truy vấn không hợp lệ';
      }
      const box = pagination as Record<string, unknown>;
      if (!check(box)) return 'Tham số truy vấn không hợp lệ';
      if (kept && JSON.stringify(kept) !== JSON.stringify(box)) {
        return 'Tham số truy vấn không hợp lệ';
      }
      kept = box;
    }
    for (const k of paginationKeys) if (k !== 'pagination') delete payload[k];
    payload['pagination'] = kept;
  }
  return null;
}

/**
 * dot-3383 (vòng 7 slice 2/6): cắt identitySig/identityNonce do
 * client tự khai, mọi hoa-thường và mọi cấp lồng (payload/entity/
 * mảng lồng mảng), tại biên BFF trước khi dispatch — lớp thứ hai
 * sau BASE_FORBIDDEN_FIELDS của sanitizeBasePayload (base-actions),
 * theo mẫu web-base-hosp session-identity-guard/base-bff
 * (dot-2807/2813/2822). Backend .NET bind JSON không phân biệt
 * hoa-thường nên khóa giả cạnh identitySig thật BFF ký trong
 * envelope (slice 1 base-api/env) là mơ hồ, nonce giả còn có thể
 * bị dedupe phía backend dùng chặn envelope thật; chỉ chữ ký/nonce
 * của BFF trong envelope mới được đi upstream. Không đổi nghiệp vụ:
 * mọi khóa khác giữ nguyên giá trị/kiểu (kể cả null tường minh
 * entity.ParentId do sanitize giữ), không sửa tại chỗ input.
 * Trần sâu 64 như hosp: quá sâu cắt thành rỗng theo kiểu chứa
 * (fail-closed); WeakMap ghi nhớ object đã cắt nên cấu trúc vòng/
 * dùng chung tham chiếu (caller trực tiếp truyền, JSON dispatch
 * không tạo được) không đệ quy vô hạn hay bùng nổ hàm mũ theo số
 * đường tới cùng một object. `__proto__` cũng bỏ để gán khóa
 * không đổi prototype object kết quả (sanitize đã bỏ trước ở
 * đường dispatch).
 */
const MAX_STRIP_DEPTH = 64;

/**
 * Vòng 78 S1: residual vòng 77 — strip lớp hai này trước đây
 * chỉ fold hoa-thường thuần nên biến thể ngụy trang
 * identity-sig/identityS1g/identityN0nce/toàn chiều/ký tự vô
 * hình/đồng dạng sống sót tới callBase cạnh chữ ký thật. Nay
 * so khóa qua cùng chuẩn hóa đầy đủ vòng 74/76/77
 * (must-change-password foldKey, đồng bộ identity-sig.ts):
 * NFKC, hạ hoa-thường, bỏ ký tự định dạng vô hình/biến thể
 * và dấu phân cách, gấp đồng dạng Cyrillic/Hy Lạp về Latin,
 * bỏ dấu tổ hợp, gấp leet (0/1/3/4/5/7/@/$) và bỏ mọi dấu
 * phân cách còn lại. Khóa nghiệp vụ gần giống
 * (identitySignature, identitySig2, nonce) không gấp trùng
 * nên giữ nguyên, giá trị thật []/false/null/0 không đổi.
 *
 * Vòng 93 S1: residual vòng 92 — bốn fold phiên/danh tính
 * đã gấp thêm đồng dạng nhỏ-caps/script (ɑ/ɡ), leet mở
 * rộng 6/9 thành g và 1/!/| như l bên cạnh i, nhưng fold
 * này (strip lớp hai + phân trang/tên cách dùng/tự-cha/
 * trùng query vòng 80/81) vẫn dừng ở bản vòng 78 nên
 * 'identitySi9'/'ɪdentityNonce' sống sót cạnh chữ ký thật,
 * 'pa6e'/'ᴘagination' lách chốt phân trang, 'ᴘarentId'/
 * 'keyVa1ue' lách chốt tự-cha và ?keyValue=A&keyVa1ue=B
 * không bị coi trùng khóa. Nay gấp cùng họ vòng 92 qua
 * foldKeyMatches/foldsMatch ở dưới.
 */
const CONFUSABLE_TO_LATIN: Record<string, string> = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u043a': 'k',
  '\u043c': 'm', '\u043d': 'h', '\u0442': 't', '\u0432': 'b',
  '\u0455': 's', '\u0456': 'i', '\u0458': 'j', '\u04bb': 'h',
  '\u0501': 'd', '\u03b1': 'a', '\u03b5': 'e', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p',
  '\u03c4': 't', '\u03c5': 'u', '\u03c7': 'x', '\u03c9': 'w',
  '\u017f': 's', '\u0131': 'i', '\u0251': 'a', '\u0261': 'g',
  // Vòng 93 S1: chữ nhỏ-caps/script như helper vòng 89/92 S1.
  '\u1d00': 'a', '\u0299': 'b', '\u1d04': 'c', '\u1d05': 'd',
  '\u1d07': 'e', '\ua730': 'f', '\u0262': 'g', '\u029c': 'h',
  '\u026a': 'i', '\u1d0a': 'j', '\u1d0b': 'k', '\u029f': 'l',
  '\u1d0d': 'm', '\u0274': 'n', '\u1d0f': 'o', '\u1d18': 'p',
  '\u0280': 'r', '\ua731': 's', '\u1d1b': 't', '\u1d1c': 'u',
  '\u1d20': 'v', '\u1d21': 'w', '\u028f': 'y', '\u1d22': 'z',
};
const LEET_TO_LETTER: Record<string, string> = {
  '0': 'o', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '9': 'g',
  '@': 'a', '$': 's',
};
function foldIdentityKey(key: string): string {
  const normalized = [...key
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}_\-\s.]+/gu, '')]
    .map((ch) => CONFUSABLE_TO_LATIN[ch] ?? ch)
    .join('');
  return normalized
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '')
    // Vòng 93 S1: leet mở rộng 6/9 thành g như vòng 89/92;
    // 1/!/| đứng được cả i lẫn l nên gấp thành dấu mốc
    // riêng, helper khớp ở dưới xét từng vị trí
    // (identityS1g và keyVa1ue cùng một fold, không phải
    // chọn một phía).
    .replace(/[01345679@$!|]/g, (ch) =>
      ch === '1' || ch === '!' || ch === '|'
        ? '\u0001'
        : (LEET_TO_LETTER[ch] ?? ch),
    )
    // Vòng 95 S7: tách theo dấu mốc rồi lọc từng đoạn —
    // regex chứa ký tự điều khiển bị lint no-control-regex
    // chặn build; dấu mốc vẫn được giữ nguyên như cũ.
    .split('\u0001')
    .map((part) => part.replace(/[^\p{L}\p{N}]+/gu, ''))
    .join('\u0001');
}

/**
 * Vòng 93 S1: khóa có gấp trùng một fold canonical không —
 * dấu mốc leet 1/!/| khớp i hoặc l tại đúng vị trí đó, còn
 * lại so từng ký tự như fold vòng 78. Fold canonical không
 * chứa chữ số/@/$/!/| nên không mang dấu mốc. Mọi chốt
 * trong file (strip, phân trang, tên cách dùng, tự-cha)
 * so khóa qua helper này thay cho so fold trực tiếp.
 */
function foldKeyMatches(key: string, fold: string): boolean {
  const folded = foldIdentityKey(key);
  return (
    folded.length === fold.length &&
    [...folded].every(
      (ch, index) =>
        ch === fold[index] ||
        (ch === '\u0001' && (fold[index] === 'i' || fold[index] === 'l')),
    )
  );
}

/**
 * Vòng 93 S1: hai fold query có gấp trùng nhau không — dấu
 * mốc ở phía nào cũng khớp i/l ở phía kia ('keyValue' với
 * 'keyVa1ue', 'page' với 'pa6e' đã gấp sẵn thành 'page'),
 * còn lại so từng ký tự.
 */
function foldsMatch(a: string, b: string): boolean {
  return (
    a.length === b.length &&
    [...a].every(
      (ch, index) =>
        ch === b[index] ||
        (ch === '\u0001' && (b[index] === 'i' || b[index] === 'l')) ||
        (b[index] === '\u0001' && (ch === 'i' || ch === 'l')),
    )
  );
}

function isIdentitySigKey(key: string): boolean {
  return (
    foldKeyMatches(key, 'identitysig') ||
    foldKeyMatches(key, 'identitynonce')
  );
}

function stripIdentitySigValue(
  value: unknown,
  depth: number,
  seen: WeakMap<object, unknown>,
): unknown {
  if (Array.isArray(value)) {
    if (depth > MAX_STRIP_DEPTH) return [];
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    const out: unknown[] = [];
    seen.set(value, out);
    for (const item of value) out.push(stripIdentitySigValue(item, depth + 1, seen));
    return out;
  }
  if (value && typeof value === 'object') {
    if (depth > MAX_STRIP_DEPTH) return {};
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    const out: Record<string, unknown> = {};
    seen.set(value, out);
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      // Vòng 78 S1: fold mở rộng, không chỉ hoa-thường.
      if (isIdentitySigKey(k) || k === '__proto__') continue;
      out[k] = stripIdentitySigValue(v, depth + 1, seen);
    }
    return out;
  }
  return value;
}

export function stripClientIdentitySignature<T extends Record<string, unknown>>(
  payload: T,
): T {
  return stripIdentitySigValue(payload, 0, new WeakMap()) as T;
}

/**
 * Vòng 16 S2 (LC-039): chốt hợp đồng đầu vào AuthCancelAll tại
 * BFF trước thao tác xóa toàn bộ ủy quyền cơ sở của một ứng dụng.
 * Gốc Application/Organizes chỉ gửi keyValue; controller HOSP.API
 * đọc Key() = P("keyValue", "id") nên keyValue trắng vẫn lấy khóa
 * id dự phòng, số/mảng/bool bị ép chuỗi, khóa trùng khác
 * hoa-thường lấy khóa đầu tiên theo thứ tự JSON — yêu cầu mơ hồ
 * có thể hủy ủy quyền của ứng dụng khác với ý định hiển thị. Nay
 * chỉ nhận đúng một khóa keyValue (mọi hoa-thường) là chuỗi không
 * trắng, khác dấu "*" dùng chung SSO, không trường lạ; hợp lệ thì
 * chuẩn hóa tại chỗ về đúng {keyValue} đã cắt khoảng trắng bao
 * (backend P() cũng cắt). Trả thông điệp lỗi tiếng Việt hoặc null.
 */
export function validateAuthCancelAllPayload(
  payload: Record<string, unknown>,
): string | null {
  const keys = Object.keys(payload);
  const keyValueKeys = keys.filter((k) => k.toLowerCase() === 'keyvalue');
  if (keys.length !== 1 || keyValueKeys.length !== 1) {
    return 'Tham số hủy tất cả ủy quyền không hợp lệ, vui lòng chọn lại ứng dụng';
  }
  const value = payload[keyValueKeys[0]];
  if (typeof value !== 'string' || !value.trim()) {
    return 'Vui lòng chọn ứng dụng cần hủy tất cả ủy quyền cơ sở';
  }
  const keyValue = value.trim();
  if (keyValue === '*') {
    return 'Không thể hủy ủy quyền của mã ứng dụng đặc biệt';
  }
  for (const k of keys) delete payload[k];
  payload.keyValue = keyValue;
  return null;
}

/**
 * Vòng 21 S2 (LC-055): chặn tên cách dùng thuốc vượt cột
 * `xt_ypyf.yfmc` varchar(50) ngay tại BFF, trước khi gọi upstream
 * ghi. Trước đây tên 47 ký tự có dấu (>50 byte) lọt xuống backend,
 * lỗi cắt cụt bị DbErrorSanitizer báo sai thành "Không kết nối
 * được cơ sở dữ liệu" (live vòng 20). Backend Ent<T> chỉ đọc
 * `entity` và overlay không phân biệt hoa-thường, khóa trùng khác
 * hoa-thường ghi đè lẫn nhau, nên kiểm mọi khóa yfmc (mọi
 * hoa-thường) trong entity: bất kỳ giá trị chuỗi nào vượt 50 byte
 * UTF-8 đều chặn 400 với thông báo rõ giới hạn (lib
 * utf8-byte-length, dùng chung với form UI). Entity thiếu/không
 * phải đối tượng hoặc yfmc không phải chuỗi giữ nguyên đường cũ
 * (backend tự báo lỗi dữ liệu trống/binding như trước); giá trị
 * trong giới hạn không bị sửa, nghiệp vụ không đổi.
 */
export const DRUG_USAGE_NAME_MAX_BYTES = 50;

export function validateDrugUsageNameByteLimit(
  payload: Record<string, unknown>,
): string | null {
  // Vòng 80 S1: xét mọi hộp biến thể fold của `entity` (và
  // khóa yfmc fold mở rộng) — backend bind Entity/ENTITY vào
  // cùng property entity nên {Entity:{yfmc vượt byte}} trước
  // đây lách trần này, entity ngắn cạnh Entity dài cũng vậy
  // (binder lấy biến thể ghi sau thắng). Hộp không phải đối
  // tượng/yfmc không phải chuỗi giữ đường cũ như vòng 21.
  for (const [boxKey, entity] of Object.entries(payload)) {
    if (!foldKeyMatches(boxKey, 'entity')) continue;
    if (!entity || typeof entity !== 'object' || Array.isArray(entity)) {
      continue;
    }
    for (const [k, v] of Object.entries(entity as Record<string, unknown>)) {
      if (!foldKeyMatches(k, 'yfmc') || typeof v !== 'string') continue;
      const error = byteLimitError('Tên cách dùng', v, DRUG_USAGE_NAME_MAX_BYTES);
      if (error) return error;
    }
  }
  return null;
}

/**
 * Vòng 26 S1 (LC-019): chốt tự-cha tại BFF cho bốn action ghi
 * có cây cấp cha (Organize/Department/ChargeCategory/ItemsType).
 * Giao diện đã loại chính bản ghi + con cháu khỏi danh sách
 * chọn và chặn khi lưu, nhưng backend ItemsType_SubmitForm
 * (cùng Department/ChargeCategory) không chặn tự-cha nên gọi
 * thẳng BFF với ParentId bằng chính mã bản ghi vẫn ghi được
 * chu trình một nút. Nay ParentId (mọi hoa-thường, trong
 * entity hoặc cấp ngoài) trùng mã bản ghi đang sửa (keyValue/id
 * cấp ngoài hoặc Id/dlId trong entity; số dlId so theo chuỗi)
 * thì chặn 400 tiếng Việt trước khi gọi upstream. Tạo mới
 * (chưa có mã), ParentId rỗng/'0'/null (gốc) và action ngoài
 * bốn action trên giữ nguyên đường cũ. Chặn con cháu khi gọi
 * thẳng API cần cây phía backend — giao diện đã loại/chặn bằng
 * cây tươi (BaseCrudClient làm mới cây khi mở biểu mẫu).
 * Vòng 84 S1: giá trị mã cũng chuẩn hóa trước khi so (GUID
 * khác hoa-thường, dlId nguyên '012'/'+12'/12 là cùng một
 * bản ghi — xem selfParentIdValue).
 */
const SELF_PARENT_SUBMIT_LABELS: Record<string, string> = {
  Organize_SubmitForm: 'Cơ sở cha',
  Department_SubmitForm: 'Khoa cha',
  ChargeCategory_SubmitForm: 'Phân loại cha',
  ItemsType_SubmitForm: 'Loại cha',
};

function selfParentIdValue(v: unknown): string {
  // Vòng 84 S1: chuẩn hóa GIÁ TRỊ mã trước khi so, không chỉ
  // khóa (vòng 80) — Id GUID của Organize/Department/
  // ItemsType so ở DB không phân biệt hoa-thường (collation
  // CI, FindEntity tìm đúng bản ghi) nên ParentId viết hoa
  // thường ngược lại với keyValue/Id trước đây lọt chốt này
  // lẫn so sánh đúng từng ký tự phía backend (ItemsType
  // backend không tự chặn), ghi chu trình một nút theo ngữ
  // nghĩa DB. dlId/ParentId ChargeCategory là int: backend
  // KeyInt (int.TryParse) và Ent bind int nhận '012'/'+12'
  // thành 12 nên dạng nguyên thập phân (dấu +/-, số 0 dẫn
  // đầu, số nguyên JSON) gom về một dạng duy nhất, gốc
  // 0/'00'/'+0' vẫn là '0'. Mã khác thật, null/false/[] và
  // giá trị không phải chuỗi/số giữ nguyên đường cũ.
  if (typeof v === 'number' && Number.isFinite(v)) {
    return Number.isInteger(v) ? BigInt(v).toString() : String(v);
  }
  if (typeof v !== 'string') return '';
  const s = v.trim().toLowerCase();
  const intMatch = /^([+-]?)(\d+)$/.exec(s);
  if (!intMatch) return s;
  const digits = intMatch[2].replace(/^0+(?=\d)/, '');
  return digits === '0' ? '0' : `${intMatch[1] === '-' ? '-' : ''}${digits}`;
}

export function validateSelfParentSubmit(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const label = Object.hasOwn(SELF_PARENT_SUBMIT_LABELS, action)
    ? SELF_PARENT_SUBMIT_LABELS[action]
    : undefined;
  if (!label) return null;
  // Vòng 80 S1: xét mọi hộp biến thể fold của `entity` và
  // khóa keyValue/id/dlId/parentId fold mở rộng — backend
  // bind Entity/ENTITY vào cùng property entity và Ent
  // overlay không phân biệt hoa-thường nên {Entity:{Id,
  // ParentId trùng}} trước đây lách chốt tự-cha này, entity
  // hợp lệ cạnh Entity tự-cha cũng vậy (binder lấy biến thể
  // ghi sau thắng). Cha thật/gốc 0/null/false giữ đường cũ.
  const entities = Object.entries(payload)
    .filter(
      ([k, v]) =>
        foldKeyMatches(k, 'entity') &&
        v &&
        typeof v === 'object' &&
        !Array.isArray(v),
    )
    .map(([, v]) => v as Record<string, unknown>);
  const selfIds = new Set<string>();
  for (const [k, v] of Object.entries(payload)) {
    if (foldKeyMatches(k, 'keyvalue') || foldKeyMatches(k, 'id')) {
      const s = selfParentIdValue(v);
      if (s && s !== '0') selfIds.add(s);
    }
  }
  for (const entity of entities) {
    for (const [k, v] of Object.entries(entity)) {
      if (foldKeyMatches(k, 'id') || foldKeyMatches(k, 'dlid')) {
        const s = selfParentIdValue(v);
        if (s && s !== '0') selfIds.add(s);
      }
    }
  }
  if (!selfIds.size) return null;
  for (const box of [...entities, payload]) {
    for (const [k, v] of Object.entries(box)) {
      if (!foldKeyMatches(k, 'parentid')) continue;
      const parent = selfParentIdValue(v);
      if (parent && parent !== '0' && selfIds.has(parent)) {
        return `${label} không thể chọn chính bản ghi làm cấp cha, vui lòng chọn lại`;
      }
    }
  }
  return null;
}

export function baseResultCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === 'object') {
    const rows = (data as Record<string, unknown>).rows;
    if (Array.isArray(rows)) return rows.length;
    return 1;
  }
  // dot-3366: null thật (row không thấy bản ghi) count 0 giữ
  // nguyên; scalar/bool/undefined không thuộc shape nào của
  // contract typed (paged/rows/row/ack/any đều mảng/object/null)
  // nên count 1 cũ là tổng giả — ném lỗi để dispatch trả 502
  // tường minh thay vì {ok:true, count:1} cho payload lệch spec.
  if (data === null) return 0;
  throw new Error('Dữ liệu trả về không đúng định dạng');
}

async function dispatch(
  req: NextRequest,
  allowlist: Record<string, 'paged' | 'rows' | 'row' | 'ack' | 'any'>,
  action: string,
  rawInput: Record<string, unknown>,
  duplicateQueryKeys = false,
): Promise<NextResponse> {
  const ctx = baseContextFromSession(req);
  if (!ctx) {
    // Vòng 32 S5: 401 guard không qua withSessionRefresh nên
    // no-store tường minh như response auth khác.
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  // Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2865): phiên hạn
  // chế — tài khoản đang dùng mật khẩu tạm quản trị đặt lại (cờ DB
  // Sys_UserLogOn.MustChangePassword đi theo operator) chỉ được tự
  // đổi mật khẩu cá nhân qua dispatch này (đăng xuất/session ở
  // auth route riêng); mọi action đọc/ghi khác chặn 403 trước
  // allowlist/validator/upstream.
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (
    operatorMustChangePassword(operator) &&
    action !== 'User_SubmitPersonalPassword'
  ) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        {
          ok: false,
          kind: MUST_CHANGE_PASSWORD_KIND,
          mustChangePassword: true,
          error: MUST_CHANGE_PASSWORD_ERROR,
        },
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      ),
    );
  }
  // Vòng 81 S1: query GET trùng khóa (exact hoặc biến thể fold,
  // xem baseBffGet) là yêu cầu mơ hồ — chặn 400 sau guard
  // phiên/hạn chế ở trên, trước allowlist/upstream, như body
  // POST trùng khóa invalid ở json-body.
  if (duplicateQueryKeys) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: 'Tham số truy vấn bị trùng, vui lòng tải lại trang và thử lại' },
        { status: 400 },
      ),
    );
  }
  // dot-523 (CARRY dot-517 #1): hasOwn — action 'constructor'/'toString'/
  // '__proto__'... không được kế thừa truthy từ Object.prototype qua cổng 403.
  const kind = Object.hasOwn(allowlist, action) ? allowlist[action] : undefined;
  // dot-3395: mọi response SAU guard phiên (403/400/200/502) đồng bộ
  // cookie trượt throttle 60 giây — hoạt động qua /api/base (gồm
  // ClientsData LC-010) không bị trình duyệt xóa cookie ở phút 30.
  // 401 của guard ở trên không bọc refresh.
  if (!kind) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: `Thao tác không nằm trong danh sách được phép: ${action || '(thiếu mã thao tác)'}` },
        { status: 403 },
      ),
    );
  }
  try {
    // dot-3383: strip lớp hai sau sanitize, trước validator/
    // upstream — identitySig/identityNonce client không tới
    // callBase dù sanitize có hồi quy (mẫu hosp dot-2807).
    const payload = stripClientIdentitySignature(sanitizeBasePayload(rawInput, action));
    // Vòng 28 S2 (mẫu hosp dot-2396): backend
    // User_SubmitPersonalPassword không ép độ phức tạp — gọi thẳng
    // /api/base bỏ qua UI cũng phải qua validate gốc (6-16,
    // chữ+số) và chỉ gửi đúng {newpwd} đã trim, field lạ không lên
    // upstream. Đường UI chính: /api/doi-mat-khau.
    if (action === 'User_SubmitPersonalPassword') {
      const invalid = validatePersonalPasswordValue(payload.newpwd);
      if (invalid) {
        return withSessionRefresh(
          req,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
      payload.newpwd = (payload.newpwd as string).trim();
      for (const k of Object.keys(payload)) {
        if (k !== 'newpwd') delete payload[k];
      }
    }
    // Vòng 14 S3 (LC-036): Organize_GetAuthOrganizeList thiếu/trắng/
    // trùng appid thì chặn 400 tường minh, không gọi upstream —
    // backend thiếu appid rơi nhánh non-Areas trả tổ chức cấp cao
    // nhất với checkstate 0, UI sẽ hiện "chưa ủy quyền cơ sở nào"
    // giả rồi lưu đè ủy quyền thật. Chuẩn hóa về đúng khóa `appid`
    // đã trim (backend đọc P(r,"appid","appId") không phân biệt
    // hoa-thường, nhưng hai khóa cùng lúc là mơ hồ).
    if (action === 'Organize_GetAuthOrganizeList') {
      const appIdKeys = Object.keys(payload).filter(
        (k) => k.toLowerCase() === 'appid',
      );
      const appIdValue =
        appIdKeys.length === 1 ? payload[appIdKeys[0]] : undefined;
      if (typeof appIdValue !== 'string' || !appIdValue.trim()) {
        return withSessionRefresh(
          req,
          NextResponse.json(
            { ok: false, error: 'Vui lòng chọn ứng dụng cần xem ủy quyền cơ sở' },
            { status: 400 },
          ),
        );
      }
      for (const k of appIdKeys) delete payload[k];
      payload.appid = appIdValue.trim();
    }
    // Vòng 16 S2 (LC-039): AuthCancelAll sai hợp đồng keyValue ->
    // 400 tường minh, không gọi upstream (validateAuthCancelAllPayload
    // ở trên; sanitize đã bỏ null nên keyValue có mặt là giá trị
    // thật client gửi, khóa id dự phòng/trùng/trường lạ đều chặn).
    if (action === 'Application_AuthCancelAllOrganize') {
      const authCancelError = validateAuthCancelAllPayload(payload);
      if (authCancelError) {
        return withSessionRefresh(
          req,
          NextResponse.json({ ok: false, error: authCancelError }, { status: 400 }),
        );
      }
    }
    // Vòng 21 S2 (LC-055): tên cách dùng vượt yfmc varchar(50)
    // byte -> 400 rõ giới hạn, không gọi upstream ghi (trước đây
    // lỗi cắt cụt ở DB bị báo sai "Không kết nối được cơ sở dữ
    // liệu"). Chỉ đúng action ghi cách dùng thuốc; form UI chặn
    // sớm cùng thông báo, BFF là chốt cho caller gọi thẳng.
    if (action === 'SysMedicineUsage_SubmitForm') {
      const nameByteError = validateDrugUsageNameByteLimit(payload);
      if (nameByteError) {
        return withSessionRefresh(
          req,
          NextResponse.json({ ok: false, error: nameByteError }, { status: 400 }),
        );
      }
    }
    // Vòng 26 S1 (LC-019): tự-cha ở bốn action ghi có cây cấp
    // cha -> 400 rõ ràng, không gọi upstream ghi chu trình.
    const selfParentError = validateSelfParentSubmit(action, payload);
    if (selfParentError) {
      return withSessionRefresh(
        req,
        NextResponse.json({ ok: false, error: selfParentError }, { status: 400 }),
      );
    }
    // dot-3353: page/rows/pagination hỏng -> 400, không gọi upstream
    // (validateBasePagination ở trên; sanitize đã bỏ null nên khóa có
    // mặt là giá trị thật client gửi).
    const paginationError = validateBasePagination(payload);
    if (paginationError) {
      return withSessionRefresh(
        req,
        NextResponse.json({ ok: false, error: paginationError }, { status: 400 }),
      );
    }
    // Base Web là bản Areas: mục từ điển là danh mục dùng chung
    // OrganizeId="*" (backend BaseController.Catalog/Sys2) — BFF tự
    // truyền orgScope, client không khai được (sanitize đã bỏ).
    // Vòng 22 S2 (LC-070/071/072) + vòng 23 S1 (LC-090..094):
    // riêng lưới chẩn đoán SysDiagnosis_GetGridJson và lưới chứng
    // hậu Đông y SysTCMSyndrome_GetGridJson KHÔNG ép orgScope="*"
    // nữa. Ép "*" khiến API đi nhánh GetCommonPagintionList chỉ lọc
    // OrganizeId="*" nên lưới trống total=0 dù danh mục thật thuộc
    // tổ chức của phiên (chẩn đoán 37.781 dòng live vòng 21; chứng
    // hậu 1 hàng thật thuộc OrganizeId bệnh viện live vòng 22).
    // Không truyền orgScope thì API đi nhánh tổ chức phiên như
    // controller non-Areas gốc: envelope OrganizeId lấy từ session
    // (ctx.organizeId, client không khai được vì sanitize đã bỏ
    // organizeid/orgscope mọi hoa-thường), IsMedicalOrganize(org)
    // sai thì EmptyPaged (fail-closed, không lộ dữ liệu tổ chức
    // khác), đúng thì GetPagintionList(org) lọc OrganizeId="*"
    // hoặc đúng tổ chức phiên — không nới quyền sang tổ chức
    // khác. Các action còn lại giữ nguyên: SubmitForm vẫn
    // orgScope="*" như SubmitForm Base Web gốc
    // (entity.OrganizeId="*"), GetFormJson/Surgery không lọc theo
    // orgScope.
    if (
      action !== 'SysDiagnosis_GetGridJson' &&
      action !== 'SysTCMSyndrome_GetGridJson' &&
      /^(SysDiagnosis|SysTCMSyndrome|ItemsData)_/.test(action)
    ) {
      payload.orgScope = '*';
    }
    const data = await callBase(action, payload, ctx, kind);
    // Vòng 28 S2: tự đổi mật khẩu qua /api/base thành công đã xóa
    // cờ DB — xóa cờ session BFF + operator SSO Redis + cache
    // enrich để phiên hết hạn chế ngay, không chờ đăng nhập lại.
    // Vòng 32 S5: cùng lúc xoay id phiên như /api/doi-mat-khau —
    // đường dispatch không được là cửa sau giữ id cũ sống; response
    // phát cookie id mới + no-store tường minh, không qua
    // withSessionRefresh theo cookie cũ đã chết. Xoay không được
    // (phiên chết lúc chờ upstream) thì 401 fail-closed + xóa
    // cookie, mật khẩu đã đổi thật nên bắt đăng nhập lại.
    if (action === 'User_SubmitPersonalPassword') {
      const rotated = operator
        ? await clearMustChangeSession(req, operator)
        : null;
      if (operator) invalidateMustChangePasswordCache(operator);
      if (!rotated) {
        return NextResponse.json(
          {
            ok: false,
            error: PASSWORD_CHANGED_RELOGIN_ERROR,
            mustChangePassword: false,
          },
          {
            status: 401,
            headers: {
              'Cache-Control': 'no-store',
              'Set-Cookie': clearSessionCookieHeader(),
            },
          },
        );
      }
      return NextResponse.json(
        { ok: true, data, count: baseResultCount(data) },
        {
          headers: {
            'Cache-Control': 'no-store',
            'Set-Cookie': sessionCookieHeader(rotated.id, rotated.expiresAt),
          },
        },
      );
    }
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: true, data, count: baseResultCount(data) }),
    );
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
        { status: 502 },
      ),
    );
  }
}

export async function baseBffGet(req: NextRequest): Promise<NextResponse> {
  // Vòng 81 S1: Object.fromEntries nuốt trùng khóa exact theo
  // khóa ghi sau thắng, còn trùng biến thể fold đi nguyên hai
  // khóa lên upstream nơi backend lấy khóa đầu tiên — cùng một
  // query mỗi lớp hiểu một giá trị (?keyValue=idA&keyValue=idB,
  // ?action=A&Action=B). Body POST trùng khóa đã invalid
  // (json-body vòng 70–72 S4) nên query GET cũng fail-closed:
  // hai khóa gấp trùng theo foldIdentityKey vòng 78 (NFKC/toàn
  // chiều, ký tự vô hình, dấu phân cách, đồng dạng, dấu tổ
  // hợp, leet) thì dispatch trả 400 sau guard phiên/hạn chế,
  // không gọi upstream. Chỉ đếm khóa sống sót qua sanitize:
  // trường cấm client tự khai (orgScope/OrganizeId/identitySig
  // mọi biến thể, __proto__) bị cắt trước upstream nên trùng
  // biến thể của chúng không mơ hồ và giữ hành vi cũ; ngoại lệ
  // appid của Organize_GetAuthOrganizeList sống sót nên vẫn
  // đếm. Khóa đơn giữ nguyên kể cả giá trị ''/'0'/'false'/
  // 'null' thật; giao diện chỉ gửi Record<string,string> nên
  // không có đường hợp lệ trùng khóa.
  const entries = [...req.nextUrl.searchParams.entries()];
  const params = Object.fromEntries(entries);
  const { action, ...rest } = params;
  const seenFolds: string[] = [];
  let duplicateQueryKeys = false;
  for (const [key] of entries) {
    const fold = foldIdentityKey(key);
    // Vòng 93 S1: trường cấm cũng so qua foldKeyMatches —
    // biến thể leet l/nhỏ-caps của trường cấm (vd
    // 'identitySi9', 'ᴛoken') bị strip trước upstream nên
    // trùng biến thể của chúng vẫn không mơ hồ như cũ.
    const stripped =
      key === '__proto__' ||
      ([...BASE_FORBIDDEN_FIELDS].some((field) =>
        foldKeyMatches(key, field),
      ) &&
        !(
          action === 'Organize_GetAuthOrganizeList' &&
          key.toLowerCase() === 'appid'
        ));
    if (stripped) continue;
    if (seenFolds.some((seen) => foldsMatch(seen, fold))) {
      duplicateQueryKeys = true;
    }
    seenFolds.push(fold);
  }
  return dispatch(req, BASE_READ_ACTIONS, action ?? '', rest, duplicateQueryKeys);
}

export async function baseBffPost(req: NextRequest): Promise<NextResponse> {
  // dot-523 (CARRY dot-517 #5): guard session trước khi parse body — unauth
  // trả 401 ngay, không chạm body (không lộ 400/403, không parse thừa).
  if (!baseContextFromSession(req)) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  // Vòng 47 S4: trần body 1MiB (lib/json-body.ts) — sanitize
  // kẹp từng chuỗi/mảng nhưng tổng body trước đây vô hạn, một
  // payload ghi khổng lồ bị đệm/parse nguyên khối rồi mới bị
  // cắt. Quá trần 413 sau guard qua withSessionRefresh như 400
  // vòng 34 S1; JSON hỏng giữ thông điệp 400 cũ.
  const parsedBody = await readJsonBody(req, BASE_JSON_MAX_BYTES);
  if (!parsedBody.ok) {
    if (parsedBody.reason === 'too-large') {
      return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên quá lớn' }, { status: 413 }));
    }
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên không đúng định dạng)' }, { status: 400 }));
  }
  const body: unknown = parsedBody.value;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    // Vòng 34 S1: 400 sau guard qua withSessionRefresh (no-store).
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' }, { status: 400 }));
  }
  const { action, ...rest } = body as Record<string, unknown>;
  return dispatch(req, BASE_WRITE_ACTIONS, typeof action === 'string' ? action : '', rest);
}
