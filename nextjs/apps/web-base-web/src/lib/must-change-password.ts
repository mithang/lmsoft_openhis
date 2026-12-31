import type { OperatorModel } from '@his-next/shared-types';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, SSO_COOKIE } from './cookies';
import { destroySession, rotateSessionId, withSessionRefresh } from './session';
import { clearSsoMustChangePassword } from './sso-adopt';

/**
 * Vòng 28 S2: phiên hạn chế buộc đổi mật khẩu cho web-base-web,
 * đối chiếu web-base-hosp dot-2865/2878/2887 (X-26,
 * decisions-vn-group34 mục 2) và SSO gốc. Nguồn thật là cột DB
 * Sys_UserLogOn.MustChangePassword; cờ đi theo operator vào session
 * BFF qua ba đường: CheckPwd khi đăng nhập trực tiếp (BaseAPI
 * SysUserVDmnService đọc cờ DB), OperatorModel Redis khi nhận
 * phiên SSO (BuildLoginStatusOpr ghi cờ vào operator), và enrich
 * authoritative BuildLoginStatusOpr khi snapshot thiếu cờ
 * (lib/baseapi resolveMustChangePasswordFlag). OperatorModelSchema
 * dùng chung chưa khai field này (passthrough giữ nguyên) nên
 * đọc/ghi qua helper này thay vì sửa package dùng chung 11 cổng —
 * chỉ đúng boolean true mới là cờ bật, rác/thiếu = không ép (không
 * khóa oan phiên cũ trước deploy). Khác hosp: base-web không có
 * session-adopt/revalidate nên không có merge khi revalidate; hợp
 * nhất chỉ ở lúc mint phiên (login/sso-adopt).
 *
 * Vòng 65 S1: lớp guard gom mọi khóa fold trùng hoa-thường của
 * cờ, như enrich vòng 55/normalizeOperator vòng 56/enrich menu
 * vòng 64 — operator lưu vào phiên là bản sao passthrough giữ
 * nguyên khóa lạ (copyOperator ở lib/session.ts) và phía .NET
 * bind JSON không phân biệt hoa-thường, nên biến thể
 * `MustChangePassword: true` cạnh `mustChangePassword: false`
 * trước đây lọt qua mọi guard như phiên không hạn chế. Một
 * biến thể boolean true là cờ bật (fail-closed), ghi cờ xóa
 * hết biến thể chỉ còn khóa canonical để biến thể stale không
 * sống sót qua xoay phiên sau tự đổi mật khẩu; false/0/null
 * thật và cờ rác/thiếu giữ nguyên hành vi cũ.
 *
 * Vòng 76 S1: residual vòng 75 — sso-adopt/biên store
 * session (vòng 73) đã gom biến thể fold mở rộng (dấu phân
 * cách/ký tự vô hình/toàn chiều/NFKC) nhưng lớp guard này
 * vẫn chỉ fold hoa-thường thuần, nên operator trình trực
 * tiếp mang {'must-change-password': true} cạnh canonical
 * false lọt qua guard như phiên không hạn chế (fail-open),
 * ghi cờ để biến thể mở rộng true sống sót qua xoay phiên,
 * và ack biến thể mở rộng bị báo thành chưa ép. Nay mọi
 * khóa ở file này so qua cùng chuẩn hóa mở rộng vòng
 * 73/75 (foldKey dưới đây): lệch giá trị một biến thể
 * boolean true là cờ bật (fail-closed), []/false/null thật
 * và cờ rác/thiếu giữ nguyên hành vi cũ.
 */

export const MUST_CHANGE_PASSWORD_KIND = 'MUST_CHANGE_PASSWORD';
export const MUST_CHANGE_PASSWORD_ERROR =
  'Tài khoản đang dùng mật khẩu tạm do quản trị đặt lại. Vui lòng đổi mật khẩu cá nhân trước khi tiếp tục.';
export const MUST_CHANGE_PASSWORD_PATH = '/doi-mat-khau';

/**
 * Vòng 76 S1: chuẩn hóa khóa vượt fold hoa-thường — NFKC
 * (toàn chiều), hạ hoa-thường, bỏ ký tự định dạng vô
 * hình/biến thể và dấu phân cách _- khoảng trắng . Cùng
 * chính sách biên store session vòng 73 và sso-adopt vòng
 * 75, nay áp cho lớp guard/ack ở file này.
 */
// Vòng 77 S1: gấp ký tự đồng dạng Cyrillic/Hy Lạp về Latin
// như chuẩn hóa đầy đủ vòng 74 S4 (envelope-strip/baseapi) —
// NFKC không gấp các dạng này (mustCh\u0430ngePassword,
// t\u043eken) nên trước đây chúng lọt mọi chốt phiên trong
// khi đầu đọc S4 đã coi là cùng trường.
const CONFUSABLE_TO_LATIN: Record<string, string> = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u043a': 'k',
  '\u043c': 'm', '\u043d': 'h', '\u0442': 't', '\u0432': 'b',
  '\u0455': 's', '\u0456': 'i', '\u0458': 'j', '\u04bb': 'h',
  '\u0501': 'd', '\u03b1': 'a', '\u03b5': 'e', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p',
  '\u03c4': 't', '\u03c5': 'u', '\u03c7': 'x', '\u03c9': 'w',
  '\u017f': 's', '\u0131': 'i', '\u0251': 'a', '\u0261': 'g',
  // Vòng 92 S1: chữ nhỏ-caps/script như helper vòng 89 S1.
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
function foldKey(key: string): string {
  // Vòng 77 S1: chuẩn hóa đầy đủ như foldSecretKey(
  // normalizeScanKey) vòng 74/76 S4 — thêm gấp đồng dạng,
  // bỏ dấu tổ hợp (mustChangeP\u00e1ssword), gấp leet
  // (mustChangePassw0rd, user1d, isR00t) và bỏ mọi dấu phân
  // cách còn lại (mustChange/password). Tên trường canonical
  // không chứa chữ số/@/$ nên fold của chính nó không đổi;
  // passthrough không gấp trùng trường đã biết giữ nguyên.
  const normalized = [...key
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}_\-\s.]+/gu, '')]
    .map((ch) => CONFUSABLE_TO_LATIN[ch] ?? ch)
    .join('');
  return normalized
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '')
    // Vòng 92 S1: leet mở rộng 6/9 thành g như vòng 89;
    // 1/!/| đứng được cả i lẫn l nên gấp thành dấu mốc
    // riêng, helper khớp ở dưới xét từng vị trí (ro1eIdList
    // và user1d cùng một fold, không phải chọn một phía).
    .replace(/[01345679@$!|]/g, (ch) =>
      ch === '1' || ch === '!' || ch === '|'
        ? '\u0001'
        : (LEET_TO_LETTER[ch] ?? ch),
    )
    // Vòng 93 S7: tách theo dấu mốc rồi lọc từng đoạn —
    // regex chứa ký tự điều khiển bị lint no-control-regex
    // chặn build; dấu mốc vẫn được giữ nguyên như cũ.
    .split('\u0001')
    .map((part) => part.replace(/[^\p{L}\p{N}]+/gu, ''))
    .join('\u0001');
}

/**
 * Vòng 92 S1: khóa có gấp trùng một fold canonical không —
 * dấu mốc leet 1/!/| khớp i hoặc l tại đúng vị trí đó, còn
 * lại so từng ký tự như fold vòng 77. Fold canonical không
 * chứa chữ số/@/$/!/| nên không mang dấu mốc.
 */
function keyMatchesFold(key: string, fold: string): boolean {
  const folded = foldKey(key);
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
 * Vòng 65 S1: giá trị mọi khóa fold trùng một tên trường
 * (kể cả khóa riêng không liệt kê được; khóa kế thừa từ
 * prototype không tính — bản sao lưu phiên chỉ giữ thuộc
 * tính riêng, vòng 63 S1). Mỗi khóa đọc đúng một lần.
 * Vòng 76 S1: fold mở rộng như foldKey ở trên, không chỉ
 * hoa-thường.
 */
function foldedValues(record: object, canonical: string): unknown[] {
  const fold = foldKey(canonical);
  const values: unknown[] = [];
  for (const key of Reflect.ownKeys(record)) {
    if (typeof key === 'string' && keyMatchesFold(key, fold)) {
      values.push((record as Record<string, unknown>)[key]);
    }
  }
  return values;
}

export function operatorMustChangePassword(
  operator: OperatorModel | null | undefined,
): boolean {
  if (!operator || typeof operator !== 'object') return false;
  return foldedValues(operator, 'mustChangePassword').some(
    (value) => value === true,
  );
}

export function withMustChangePassword(
  operator: OperatorModel,
  mustChangePassword: boolean,
): OperatorModel {
  const out: Record<string, unknown> = { ...operator };
  for (const key of Reflect.ownKeys(out)) {
    // Vòng 76 S1: xóa cả biến thể fold mở rộng, không chỉ
    // hoa-thường — biến thể true còn sót cạnh canonical
    // false vừa ghi sẽ hạn chế oan phiên đã xoay id.
    if (typeof key === 'string' && keyMatchesFold(key, 'mustchangepassword')) {
      delete out[key];
    }
  }
  out.mustChangePassword = mustChangePassword;
  return out as OperatorModel;
}

/**
 * Cờ tường minh của operator: một biến thể true -> true,
 * còn lại có biến thể false -> false, absent/rác -> undefined.
 */
export function operatorMustChangeFlag(
  operator: OperatorModel | null | undefined,
): boolean | undefined {
  if (!operator || typeof operator !== 'object') return undefined;
  const values = foldedValues(operator, 'mustChangePassword');
  if (values.some((value) => value === true)) return true;
  if (values.some((value) => value === false)) return false;
  return undefined;
}

type CookieReader = {
  cookies?: { get(name: string): { value: string } | undefined };
};

/**
 * Chặn phiên hạn chế ở route BFF dữ liệu (mẫu hosp dot-2878).
 * Route gọi ngay sau guard 401 của nó, trước validate query/body và
 * trước upstream: cờ bật -> 403 MUST_CHANGE_PASSWORD + no-store,
 * bọc withSessionRefresh để cookie trượt vẫn đồng bộ mà vào được
 * /doi-mat-khau/đăng xuất; không cờ -> null, route chạy như cũ.
 * Exempt (auth/*, health, doi-mat-khau) không gọi helper; dispatch
 * /api/base chặn theo action trong lib/base-bff. Audit test vòng
 * 28 S2 phân loại toàn bộ route — route dữ liệu mới chưa gắn guard
 * làm test đỏ.
 */
export function mustChangeForbidden(
  req: CookieReader,
  operator: OperatorModel | null | undefined,
): NextResponse | null {
  if (!operatorMustChangePassword(operator)) return null;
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

/**
 * Ack HOSP.API {result:{message,mustChangeEnforced}} (mẫu hosp
 * dot-2865): chỉ true tường minh mới là cờ đã ép thật trong DB;
 * thiếu ack (backend cũ/chưa chạy DDL) = false trung thực.
 * Vòng 65 S1: nhận mọi biến thể hoa-thường của khóa ack (cấp
 * ngoài lẫn trong result, kể cả khóa Result) như lớp guard ở
 * trên — ack PascalCase trước đây bị báo thành chưa ép dù DB
 * đã ép thật; false/0/null thật vẫn false. Vòng 76 S1: cả
 * biến thể fold mở rộng của mustChangeEnforced/result.
 *
 * Vòng 82 S1: cực tính ack ngược cờ hạn chế — true ở đây là
 * khẳng định DB đã ép thật, nên luật "một biến thể true là
 * bật" của guard (vòng 65/76/77) thành bảo đảm giả khi áp
 * cho ack: {mustChangeEnforced:false, biến thể:true} cấp
 * ngoài/trong result hay hai biến thể result lệch nhau trước
 * đây báo đã ép dù một phía tường minh nói chưa ép. Backend
 * thật chỉ phát một khóa canonical duy nhất; lệch nhau là
 * payload mơ hồ không chứng minh được như cờ lệch ở
 * normalizeOperator vòng 56. Nay chỉ true khi có ít nhất một
 * giá trị ack và mọi giá trị ack gom được đều đúng boolean
 * true; lệch nhau (kể cả null/0/'true'/[] cạnh true) ->
 * false trung thực. Ack true nhất quán, false/0/null thật
 * và thiếu ack giữ nguyên.
 *
 * Vòng 83 S1: biến thể fold của result không phải object
 * (null/mảng/chuỗi/số/boolean) trước đây bị bỏ qua lặng lẽ
 * khi gom ack, nên {result:null, Result:{ack:true}} hay
 * {ack:true, result:[]} vẫn báo đã ép dù một biến thể
 * result tường minh không mang hình dạng result của
 * backend và phía bind không phân biệt hoa-thường có thể
 * hiểu chính biến thể hỏng đó. Nay mọi biến thể result có
 * mặt phải là object không-mảng mới xét ack; result hỏng
 * cạnh ack true -> false trung thực như thiếu ack. Không
 * result kèm ack cấp ngoài true và result object chỉ mang
 * message kèm ack cấp ngoài true (khóa vòng 82) giữ nguyên.
 */
export function ackMustChangeEnforced(data: unknown): boolean {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const ackValues = foldedValues(data, 'mustChangeEnforced');
  for (const result of foldedValues(data, 'result')) {
    if (!result || typeof result !== 'object' || Array.isArray(result)) {
      return false;
    }
    ackValues.push(...foldedValues(result, 'mustChangeEnforced'));
  }
  return ackValues.length > 0 && ackValues.every((value) => value === true);
}

/**
 * Tự đổi mật khẩu thành công (DB đã xóa cờ): xóa cờ ở session BFF
 * hiện hành + bản operator SSO Redis (compare-and-set trong
 * sso-adopt, không hồi sinh phiên SIDELINED). Vòng 32 S5: đồng
 * thời XOAY id phiên BFF (rotateSessionId, giữ trần tuyệt đối 12
 * giờ) — id cũ chết ngay, caller phải phát cookie của id mới
 * trong cùng response, không qua withSessionRefresh theo cookie
 * cũ đã chết. Xoay không được (phiên chết trong lúc chờ upstream)
 * thì hủy nốt id trình kèm fail-closed và trả null: caller trả
 * 401 bắt đăng nhập lại bằng mật khẩu mới, không báo thành công
 * trên phiên không còn sống, không hồi sinh. Cờ SSO Redis vẫn
 * xóa bất kể kết quả xoay vì DB đã xóa cờ thật, nhưng vòng 50 S1
 * chỉ khi bản Redis thuộc đúng người vừa đổi mật khẩu (cookie SSO
 * có thể của người khác trên máy dùng chung). Cache enrich
 * authoritative do caller xóa qua
 * invalidateMustChangePasswordCache (lib/baseapi) — tách để tránh
 * vòng import must-change-password <-> baseapi.
 */
export async function clearMustChangeSession(
  req: CookieReader,
  operator: OperatorModel,
): Promise<{ id: string; expiresAt: number } | null> {
  const presented = req.cookies?.get(SESSION_COOKIE)?.value;
  const rotated = rotateSessionId(
    presented,
    withMustChangePassword(operator, false),
  );
  if (!rotated) destroySession(presented);
  const ssoToken = req.cookies?.get(SSO_COOKIE)?.value;
  if (ssoToken?.trim()) {
    // Vòng 50 S1: chỉ xóa cờ trên bản Redis thuộc đúng người vừa
    // đổi mật khẩu — cookie SSO trình kèm có thể của người khác
    // trên máy dùng chung, cờ hạn chế của họ phải giữ nguyên.
    await clearSsoMustChangePassword(ssoToken, undefined, {
      userId: operator.userId,
      userCode: operator.userCode,
    }).catch(() => false);
  }
  return rotated;
}

/** Thông điệp khi mật khẩu đã đổi nhưng phiên không xoay được. */
export const PASSWORD_CHANGED_RELOGIN_ERROR =
  'Mật khẩu đã đổi nhưng phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng mật khẩu mới.';
