import { createHash } from 'node:crypto';
import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { cisApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';
import { DEMO_ORGANIZE_ID } from './manage-api';
import { stripCisSensitive } from './cis-sensitive';
import { errorText, firstNonBlank } from './text-normalize';

/**
 * Client BFF gọi CIS.API 5334 — dot-76 (E4 + E5, chỉ đọc).
 *
 * Luồng xác thực (đã verify sống ở auth-probe, xem
 * apps/web-cis/tmp-dot76-probe/auth-probe.json):
 * - JWT AuthCenter KHÔNG dùng được cho CIS.API (A3 `TOKEN_TYPE_IS_REQUIRED`
 *   khi thiếu TokenType; A4 `TOKEN_IS_REQUIRED` — CIS.API không có Bearer
 *   filter, token phải nằm trong body). `GetTokenbyProxy` chết 20000
 *   (bảng `xt_accessregistor` thiếu trên demo DB).
 * - Đường dùng được: `Auth/GetToken` bằng tài khoản dịch vụ `svc-nextjs`
 *   (credential chỉ qua env `SVC_NEXTJS_*`, BFF tự MD5 mật khẩu lúc gọi;
 *   token GUID Redis, TTL 20 phút trượt — `TokenStore.SaveIdentity` +
 *   `GetIdentity` gia hạn mỗi lần dùng). Token CHỈ giữ trong bộ nhớ
 *   server-side (cache dưới đây), KHÔNG ghi file/log/commit, KHÔNG trả ra
 *   browser.
 * - Mỗi request nghiệp vụ bọc envelope `RequestBase`:
 *   `{Token, TokenType:"CIS", Timestamp ISO "yyyy-MM-ddTHH:mm:ss"}` — đúng
 *   format probe đã gọi thành công (Timestamp bắt buộc, thiếu → 40004
 *   `TIMESTAMP_IS_REQUIRED`; sai TokenType → 40004 `TOKEN_TYPE_NOT_MATCH`).
 * - ApiClient tự unwrap `{code, msg?, data}` và throw khi code != 10000
 *   (CIS.API trả `sub_code`/`sub_msg` kèm theo — zod strip, không ảnh hưởng).
 *
 * KHÔNG BUILD (probe-gate dot-76): E1/E2/E3 (`mz_yygh` + `xt_bespeakRegister`
 * rỗng toàn bảng demo) và E6 `GetBaShData` (không expose qua BFF — bản chất
 * gọi duyệt/ghi audit, chờ quyết luồng duyệt riêng).
 */

/** TokenType nhất quán giữa lúc cấp (GetToken) và lúc gọi (E4/E5). */
export const CIS_TOKEN_TYPE = 'CIS';
/** Tổ chức demo — fallback khi session thiếu TopOrganizeId (như manage-api.ts). */
export { DEMO_ORGANIZE_ID };

/**
 * Field hiển thị: string, nhưng dữ liệu thật có cả number/boolean
 * (đối chiếu live 2026-12-13: E4 `mjzbz`/`zjlx`/`jzzt` là int, `fzbz` là
 * bool; E5 `zybz` là int — probe rút gọn đã ép hết sang string nên che mất
 * kiểu thật). Coerce về string để UI hiển thị thống nhất; null giữ null.
 */
// dot-1767: field object/mảng từng ném vỡ cả danh sách E4/E5 vì
// 1 dòng (union chỉ string/number/boolean); sai kiểu thành null.
const nullableStr = z
  .unknown()
  .optional()
  // dot-1619: số không hữu hạn -> null (trước String(NaN)='NaN' hiện thô).
  // dot-1662: sex/zybz boolean thành 'true' nên nhãn hiện
  // 'Không rõ'/'Đang nằm (mã true)' thay thiếu như sexLabel.
  // dot-1775 (fix-forward verify dot-1767 FAIL): transform cũ chỉ
  // chặn null/boolean/NaN nên object/mảng lọt String() thành
  // '[object Object]'/'A'/''; chỉ chuỗi/số hữu hạn mới thành chuỗi.
  .transform((v): string | null =>
    typeof v === 'string' ||
    (typeof v === 'number' && Number.isFinite(v))
      ? String(v)
      : null,
  );

/**
 * 1 lượt khám ngoại trú — E4 `PatientTreatmentInfoQuery` (data là LIST).
 * Field khai đúng sample probe E4a/E4b (mzh 2410221410001 / 2410150920001,
 * BN A Binh / Khoa Noi / Tự chi trả); `.passthrough()` giữ field chưa khai
 * (`jz.*` + join `xt_xyzd`/`xt_zyzd` trả nhiều cột hơn sample rút gọn).
 * `zjh` (số giấy tờ) CÓ trong dữ liệu thô nhưng BFF strip trước khi trả
 * browser — xem `publicTreatmentInfo` (ẩn hẳn, không hiện cả dạng che).
 */
export const TreatmentInfoSchema = z
  .object({
    jzId: nullableStr,
    OrganizeId: nullableStr,
    mzh: nullableStr,
    mjzbz: nullableStr,
    blh: nullableStr,
    xm: nullableStr,
    xb: nullableStr,
    csny: nullableStr,
    brxzmc: nullableStr,
    zjlx: nullableStr,
    zjh: nullableStr,
    ghksmc: nullableStr,
    ghsj: nullableStr,
    jzks: nullableStr,
    jzysmc: nullableStr,
    nlshow: nullableStr,
    zyzdmc: nullableStr,
    xyzdmc: nullableStr,
    kh: nullableStr,
  })
  .passthrough();
export type TreatmentInfo = z.infer<typeof TreatmentInfoSchema>;

/**
 * 1 bệnh nhân nội trú — E5 `InpatientBaseInfo` (data là OBJECT hoặc null).
 * Field khai đúng sample probe E5a (zyh 01000 / A Binh); `sfzh` (số CCCD)
 * CÓ trong dữ liệu thô nhưng BFF strip trước khi trả browser — xem
 * `publicInpatientBaseInfo`. xm sai → code 10000 + data null (không tìm thấy,
 * KHÔNG phải lỗi).
 */
export const InpatientBaseInfoSchema = z
  .object({
    Id: nullableStr,
    OrganizeId: nullableStr,
    zyh: nullableStr,
    blh: nullableStr,
    xm: nullableStr,
    py: nullableStr,
    wb: nullableStr,
    sfzh: nullableStr,
    sex: nullableStr,
    birth: nullableStr,
    zybz: nullableStr,
    sfqj: nullableStr,
    DeptCode: nullableStr,
    WardCode: nullableStr,
    BedCode: nullableStr,
    ryrq: nullableStr,
    brxzmc: nullableStr,
    zdmc: nullableStr,
    cardno: nullableStr,
  })
  .passthrough();
export type InpatientBaseInfo = z.infer<typeof InpatientBaseInfoSchema>;

// dot-1607: token đệm trim, trắng bị chặn (trước qua min(1) rồi gửi envelope đệm/trắng).
const GetTokenDataSchema = z.object({ token: z.string().trim().min(1) }).passthrough();

let _cisClient: ApiClient | null = null;
function cisClient(): ApiClient {
  _cisClient ??= new ApiClient({ baseUrl: cisApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _cisClient;
}

/** Timestamp CIS.API: ISO local "yyyy-MM-ddTHH:mm:ss" (đúng format probe). */
export function formatCisTimestamp(d = new Date()): string {
  // dot-2050: Timestamp envelope là giờ tường naive (không múi giờ)
  // — gốc .NET gửi DateTime.Now trên server bệnh viện (ICT), backend
  // chỉ bắt buộc có Timestamp, không kiểm cửa sổ lệch giờ (mẫu Herp
  // dot-1693). Getter local trên container UTC lệch -7 giờ; nay quy
  // instant về Asia/Ho_Chi_Minh, giữ nguyên định dạng. Date invalid
  // fallback giờ hiện tại thay chuỗi NaN (mẫu Sett dot-1637).
  const safe = d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(safe).map((p) => [p.type, p.value]),
  );
  const hour = String(Number(parts.hour) % 24).padStart(2, '0');
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}`;
}

/** Envelope `RequestBase` gửi CIS.API (token GUID + TokenType + Timestamp). */
export function cisEnvelope<T>(data: T, token: string) {
  // dot-1607: token đệm trim trong envelope như schema GetToken.
  return { ...data, Token: token.trim(), TokenType: CIS_TOKEN_TYPE, Timestamp: formatCisTimestamp() };
}

const CIS_TOKEN_TTL_MS = 20 * 60 * 1000;
const CIS_TOKEN_REFRESH_BEFORE_MS = 60_000;
interface CachedCisToken {
  token: string;
  expiresAtMs: number;
}
let cachedCisToken: CachedCisToken | null = null;
let cisTokenInflight: Promise<string> | null = null;

/**
 * GUID token CIS.API qua tài khoản dịch vụ; tự xin lại khi sắp hết hạn
 * (xin lại trước 60s). Mỗi lần dùng thành công gia hạn cache theo đúng
 * TTL trượt 20 phút phía server (`TokenStore.GetIdentity` KeyExpire).
 * Mật khẩu chỉ MD5 trong bộ nhớ lúc gọi — không log, không lưu.
 */
export async function getCisToken(): Promise<string> {
  // dot-1767: prune token hết hạn ngay khi vào như catalog/manage.
  if (cachedCisToken && cachedCisToken.expiresAtMs <= Date.now()) cachedCisToken = null;
  if (cachedCisToken && cachedCisToken.expiresAtMs - Date.now() > CIS_TOKEN_REFRESH_BEFORE_MS) {
    cachedCisToken.expiresAtMs = Date.now() + CIS_TOKEN_TTL_MS;
    return cachedCisToken.token;
  }
  // dot-1619: gộp GetToken song song (trang chủ/workspace gọi cùng lúc
  // cache lạnh từng xin nhiều token GUID và ghi đè cache lẫn nhau).
  if (cisTokenInflight) return cisTokenInflight;
  cisTokenInflight = (async (): Promise<string> => {
    const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
    const res = await cisClient().post(
      '/api/Auth/GetToken',
      {
        Account: svcNextjsAccount(),
        Password: passwordMd5,
        TokenType: CIS_TOKEN_TYPE,
        Timestamp: formatCisTimestamp(),
      },
      GetTokenDataSchema,
    );
    cachedCisToken = { token: res.token, expiresAtMs: Date.now() + CIS_TOKEN_TTL_MS };
    return res.token;
  })();
  try {
    return await cisTokenInflight;
  } finally {
    cisTokenInflight = null;
  }
}

/** E4 — tra cứu thông tin điều trị ngoại trú theo mzh (trả list, thường 1 dòng). */
export async function getTreatmentInfo(mzh: string, organizeId: string): Promise<TreatmentInfo[]> {
  const token = await getCisToken();
  return cisClient().post(
    '/api/PatientSeekingInfo/PatientTreatmentInfoQuery',
    // dot-1619: trim mã ở tầng lib như các endpoint Manage/Sett.
    cisEnvelope({ mzh: mzh.trim(), OrganizeId: organizeId.trim() }, token),
    // Schema có .transform (input string|number|boolean → output string) nên
    // input/output khác nhau; ApiClient chỉ cần ZodType<Output> để safeParse.
    z.array(TreatmentInfoSchema) as unknown as z.ZodType<TreatmentInfo[]>,
  );
}

/** E5 — thông tin cơ bản nội trú theo zyh + xm (trả 1 object, null nếu không khớp). */
export async function getInpatientBaseInfo(
  zyh: string,
  xm: string,
  organizeId: string,
): Promise<InpatientBaseInfo | null> {
  const token = await getCisToken();
  return cisClient().post(
    '/api/PatInfo/InpatientBaseInfo',
    cisEnvelope({ zyh: zyh.trim(), xm: xm.trim(), OrganizeId: organizeId.trim() }, token),
    // Như getTreatmentInfo: schema có .transform nên cast về ZodType<Output>.
    // dot-1640: xm sai gốc trả code 10000 + data null (comment trên)
    // nhưng schema object thuần làm parse null vỡ thành 502 thay vì
    // found:false — nullable đúng hợp đồng E5.
    InpatientBaseInfoSchema.nullable() as unknown as z.ZodType<InpatientBaseInfo | null>,
  );
}

// ---------------------------------------------------------------------------
// Strip số giấy tờ / số thẻ nhạy cảm trước khi trả dữ liệu ra browser.
// - E4: `zjh` (số giấy tờ) + `kh` (số thẻ) — ẨN HẲN, không hiện cả dạng che.
// - E5: `sfzh` (số CCCD) + `cardno` (số thẻ, cùng giá trị với số giấy tờ)
//   — ẨN HẲN, không hiện cả dạng che.
// ---------------------------------------------------------------------------

/** Lượt khám ngoại trú đã bỏ `zjh` + `kh` + denylist (OrganizeId, passthrough
 * nhạy cảm — dot-1376) — dữ liệu trả browser. */
export function publicTreatmentInfo(row: TreatmentInfo): Omit<TreatmentInfo, 'zjh' | 'kh'> {
  const { zjh: _zjh, kh: _kh, ...rest } = row;
  void _zjh;
  void _kh;
  return stripCisSensitive(rest);
}

/** Bệnh nhân nội trú đã bỏ `sfzh` + `cardno` + denylist (OrganizeId,
 * passthrough nhạy cảm — dot-1376); giữ `birth` lâm sàng. */
export function publicInpatientBaseInfo(row: InpatientBaseInfo): Omit<InpatientBaseInfo, 'sfzh' | 'cardno'> {
  const { sfzh: _sfzh, cardno: _cardno, ...rest } = row;
  void _sfzh;
  void _cardno;
  return stripCisSensitive(rest);
}

/**
 * dot-531: bỏ identity/envelope client tự khai trong args invoke/write, đệ quy
 * mọi cấp object + mảng (kể cả mảng lồng mảng), không phân biệt hoa/thường.
 * Bằng chứng backend `CisController`: param identity cấp trên bị `Bind` ghi đè
 * từ identity session, nhưng entity lồng (`entity.OrganizeId/CreatorCode/...`)
 * chỉ được `FillIdentity` điền khi trống — giá trị client khai được giữ nguyên;
 * phần tử mảng còn không được điền/kiểm. Strip ở BFF để backend tự điền từ
 * session như controller .NET gốc. Chỉ khóa identity/envelope rõ; field nghiệp
 * vụ lồng sâu (kể cả khóa mơ hồ user/ys/kscode/yyys — có thể là dữ liệu chọn
 * thật) giữ nguyên, kể cả null/rỗng/0. Không mutate input.
 */
const CIS_INVOKE_IDENTITY_KEYS = new Set([
  'organizeid', 'toporganizeid', 'orgid',
  'usercode', 'creatorcode', 'lastmodifiercode', 'creatorname', 'lastmodifiername',
  'userid', 'account', 'operatorcode',
  'operatoraccount', 'operatoruserid', 'operatorusername', 'operatorrygh',
  'operatordepartmentcode', 'operatororganizeid',
  'token', 'tokentype', 'appid', '__proto__',
]);

function sanitizeCisInvokeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeCisInvokeValue);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      // dot-1607: khóa identity đệm ' OrganizeId ' cũng bị strip.
      if (CIS_INVOKE_IDENTITY_KEYS.has(k.trim().toLowerCase())) continue;
      out[k] = sanitizeCisInvokeValue(v);
    }
    return out;
  }
  return value;
}

export function sanitizeCisInvokeArgs(
  args: Record<string, unknown>,
): Record<string, unknown> {
  return sanitizeCisInvokeValue(args) as Record<string, unknown>;
}

/** dot-148: gọi domain gốc CIS qua CisController.Invoke (token svc-nextjs, envelope gốc). */
export interface CisOperatorIdentity {
  account?: string; userId?: string; userName?: string;
  rygh?: string; departmentCode?: string; organizeId?: string;
}

export async function invokeCis(
  service: string, method: string, args: Record<string, unknown>,
  operator?: CisOperatorIdentity,
): Promise<unknown> {
  const token = await getCisToken();
  let res: Response;
  try {
    res = await fetch(`${cisApiUrl()}/api/Cis/Invoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      Token: token, TokenType: CIS_TOKEN_TYPE, Timestamp: formatCisTimestamp(),
      // dot-531: args qua sanitize nested-identity trước khi tới backend.
      // dot-1619: service/method/identity đệm trim, identity trắng bỏ
      // như thiếu ở tầng lib (route đã trim nhưng caller trực tiếp thì chưa).
      Service: service.trim(), Method: method.trim(), Args: sanitizeCisInvokeArgs(args),
      // dot-149: identity người dùng thật từ session BFF (server-to-server).
      OperatorAccount: firstNonBlank(operator?.account) || undefined,
      OperatorUserId: firstNonBlank(operator?.userId) || undefined,
      OperatorUserName: firstNonBlank(operator?.userName) || undefined,
      OperatorRygh: firstNonBlank(operator?.rygh) || undefined,
      OperatorDepartmentCode: firstNonBlank(operator?.departmentCode) || undefined,
      OperatorOrganizeId: firstNonBlank(operator?.organizeId) || undefined,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(60000),
    });
  } catch {
    throw new Error('Không kết nối được API gốc (mất kết nối hoặc quá thời gian chờ), vui lòng thử lại');
  }
  // dot-1619: body không phải JSON (HTML lỗi proxy) từng ném SyntaxError
  // thô; HTTP lỗi kèm code 10000 từng báo thành công như CisWriteForm dot-463.
  const json = (await res.json().catch(() => null)) as
    | { code?: number; msg?: string; sub_msg?: string; data?: unknown }
    | null;
  if (!json) throw new Error(`Dịch vụ khám chữa bệnh trả dữ liệu không hợp lệ (HTTP ${res.status})`);
  // dot-1607: sub_msg trắng không chặn msg/fallback (trước đây hộp lỗi
  // trắng), đệm trim — như errorText phía client dot-1597.
  if (!res.ok || json.code !== 10000) {
    throw new Error(
      errorText(
        `Dịch vụ khám chữa bệnh trả mã ${json.code ?? `HTTP ${res.status}`}`,
        json.sub_msg,
        json.msg,
      ),
    );
  }
  // dot-1336: strip đệ quy cột nhạy cảm/kỹ thuật (OrganizeId/zjh/AppId/
  // RptHost/RptUrl/...) khỏi response trước khi bất kỳ route nào trả
  // browser — xem cis-sensitive.ts. Người dùng nội bộ duy nhất đọc
  // response là verifyConsultationStatusResult (chỉ sqzt), không ảnh hưởng.
  return stripCisSensitive(json.data);
}
