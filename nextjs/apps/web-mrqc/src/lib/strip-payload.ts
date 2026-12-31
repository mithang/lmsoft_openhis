/**
 * dot-1361 — strip payload BFF MRQC trước khi trả browser.
 *
 * Bối cảnh: schema zod `.passthrough()` trong manage-api/mrqc-api/baseapi
 * giữ mọi field thừa backend trả về (kể cả field kỹ thuật/credential nếu
 * vendor một ngày trả thêm) và route trả nguyên cho browser. Helper này
 * loại đệ quy các field kỹ thuật/credential chắc chắn, KHÔNG phân biệt
 * hoa/thường và bỏ qua dấu `_`/`-` khi so khớp (vd `access_token`,
 * `UserPassword`, `userSecretkey` đều bị loại). mrqc r7 s4: credential
 * đồng bộ secret-guard vòng 5-6 (chứa mảnh bí mật sau chuẩn hóa Unicode
 * NFKD — apiKey/authorization/cookie/sessionId/privateKey/bearer/jwt/
 * passphrase/hmac/*Key... đều bị loại, kể cả key toàn-width/có dấu).
 *
 * Ranh giới:
 * - CHỈ áp cho response ĐỌC (và data của response ghi, vd SysConfigSubmit)
 *   ở tầng lib/route BFF. KHÔNG áp cho request gửi upstream: envelope
 *   `{AppId, OrganizeId, Token...}` và form ghi (CreatorCode khi gửi tin,
 *   item hạng mục, entity chấm điểm) giữ nguyên hợp đồng gốc.
 * - KHÔNG áp cho luồng auth nội bộ server-side (CheckPwd/
 *   BuildLoginStatusOpr/session) — các hàm đó cần TopOrganizeId để dựng
 *   phiên và không trả nguyên payload ra browser (route auth tự thu hẹp).
 * - Cột nghiệp vụ tường minh mà UI đang hiển thị được GIỮ qua `preserve`
 *   theo từng endpoint (vd OrganizeId ở loại/mẫu bệnh án nhãn "Tổ chức",
 *   AppId/CreatorCode ở thông báo, LastModifierCode ở cài đặt,
 *   organizeId/topOrganizeId ở người dùng). `Sfzh`/`HealthCardNo` không
 *   nằm trong denylist nên luôn được giữ (chính sách hiển thị riêng).
 * - Field credential/`__proto__` KHÔNG bao giờ được preserve, kể cả khi
 *   caller lỡ truyền vào `preserve`.
 * - dot-1375: chuỗi JSON lồng (`ContentData`/`DefaultContentData`) được
 *   strip ngay trong chuỗi qua `stripJsonString` — bản parsed đã strip
 *   (dot-1361) không đủ vì chuỗi gốc vẫn trả browser.
 * - dot-1387 (ghi chú verify dot-1375): key có khoảng trắng (`" Token "`)
 *   vẫn khớp denylist/credential khi so khớp (key nghiệp vụ/preserve được
 *   giữ nguyên văn khi trả về), và chuỗi JSON lồng hai lớp trở lên
 *   (double-encoded, cả trong ContentData/DefaultContentData lẫn mọi field
 *   chuỗi của payload đọc) được strip đệ quy vào lớp trong, giới hạn
 *   {@link MAX_JSON_STRING_DEPTH} lớp mã hóa — vượt giới hạn thì null hóa
 *   chuỗi đó (fail-closed, không trả nguyên văn chưa kiểm chứng được).
 */

/** Field kỹ thuật: strip mặc định, chỉ giữ khi caller preserve tường minh. */
const TECHNICAL_FIELDS = new Set([
  'organizeid',
  'toporganizeid',
  'appid',
  'creatorcode',
  'lastmodifiercode',
]);

/**
 * mrqc r7 s4: nguồn duy nhất cho mảnh key bí mật + chuẩn hóa key +
 * quét bí mật non-null (thuần, không zod — client validator
 * code-match/sso-admin-grid dùng được; secret-guard.ts re-export
 * cho họ schema). Trước đây strip giữ tập credential khớp tuyệt
 * đối hẹp (token/pwd/password/secret...) không đồng bộ vòng 5-6
 * nên apiKey/authorization/cookie/sessionId/client_secret/
 * privateKey/credential/bearer/jwt/passphrase/hmac/signingKey/
 * encryptionKey/masterKey/authKey/accessKey qua strip nguyên vẹn;
 * nay credential = key chuẩn hóa CHỨA một mảnh dưới đây, strip
 * tuyệt đối không preserve được (publicKey/author/footprint/
 * shipping/monkey không chứa các mảnh này nên không strip oan).
 * `__proto__` không nằm ở đây vì normalize bỏ `_` (thành `proto`,
 * trùng field nghiệp vụ `Proto`); nó được kiểm riêng theo key đã
 * trim/chuẩn hóa Unicode.
 */
export const SECRET_KEY_PARTS = [
  'password', 'passwd', 'pwd', 'passphrase', 'secret', 'token', 'apikey', 'accesskey',
  'privatekey', 'authorization', 'cookie', 'credential', 'session',
  'bearer', 'jwt', 'hmac', 'signingkey', 'encryptionkey', 'masterkey', 'authkey',
] as const;

/**
 * Chuẩn hóa key CHỈ để so khớp bí mật/denylist/preserve: Unicode
 * NFKD + bỏ dấu tổ hợp (key toàn-width/có dấu ａｐｉＫｅｙ/pässword
 * không lách), thường hóa, bỏ mọi ký tự không phải chữ-số (vd
 * `" Token "`, `access_token`, `client-secret` đều khớp). Key được
 * giữ (nghiệp vụ/preserve) trả về nguyên văn, không đổi tên theo
 * bản chuẩn hóa này.
 */
export function normalizeSecretKey(key: string): string {
  return key
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const normalizeKey = normalizeSecretKey;

/**
 * mrqc r8 s4: fold biến thể khóa bí mật trước khi so mảnh — leet
 * (p4ssw0rd/p@ssword/pa$$word/t0ken/s3cr3t/ap1key/c00kie/
 * s3ssion/b34rer/hm4c/jw7), small-caps (ᴘᴀssword/ᴛᴏᴋᴇɴ — NFKD
 * không phân rã) và homoglyph Cyrillic/Greek nhìn giống Latin
 * (pаssword/tοken/сookie/ѕession) từng không khớp mảnh nào nên
 * qua mọi schema passthrough/strip/validator nguyên vẹn. Chỉ áp
 * cho nhận diện credential; normalizeSecretKey (kỹ thuật/
 * preserve) giữ nguyên để không đổi hợp đồng preserve. Khóa lành
 * tính publicKey/author/footprint/shipping/monkey/auth không
 * chứa mảnh sau fold nên không chặn oan.
 */
const SECRET_KEY_FOLD: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b',
  '@': 'a', $: 's', '!': 'i',
  // Small-caps + modifier letters.
  'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ꜰ': 'f', 'ɢ': 'g',
  'ʜ': 'h', 'ɪ': 'i', 'ᴊ': 'j', 'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm', 'ɴ': 'n',
  'ᴏ': 'o', 'ᴘ': 'p', 'ꞯ': 'q', 'ʀ': 'r', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u',
  'ᴠ': 'v', 'ᴡ': 'w', 'ʏ': 'y', 'ᴢ': 'z', 'ˣ': 'x',
  'ᵃ': 'a', 'ᵇ': 'b', 'ᶜ': 'c', 'ᵈ': 'd', 'ᵉ': 'e', 'ᶠ': 'f', 'ᵍ': 'g',
  'ʰ': 'h', 'ⁱ': 'i', 'ʲ': 'j', 'ᵏ': 'k', 'ˡ': 'l', 'ᵐ': 'm', 'ⁿ': 'n',
  'ᵒ': 'o', 'ᵖ': 'p', 'ʳ': 'r', 'ˢ': 's', 'ᵗ': 't', 'ᵘ': 'u', 'ᵛ': 'v',
  'ʷ': 'w', 'ʸ': 'y', 'ᶻ': 'z',
  // Homoglyph Cyrillic (theo hình Latin).
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x',
  'ѕ': 's', 'і': 'i', 'ј': 'j', 'һ': 'h', 'ԁ': 'd', 'к': 'k', 'т': 't',
  'в': 'b', 'н': 'h', 'м': 'm',
  // Homoglyph Greek (theo hình Latin).
  'α': 'a', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ο': 'o', 'ρ': 'p',
  'τ': 't', 'υ': 'u', 'χ': 'x', 'ω': 'w',
  // mrqc r10 s4: IPA/Greek/Armenian/Cherokee còn sót (pɑssword/
  // tɔken/sǝcret/ʇoken/paσσword/ϲookie/cօօkie/Ꮲassword/Ꮤoken).
  'ɑ': 'a', 'ɔ': 'o', 'ǝ': 'e', 'ə': 'e', 'ɛ': 'e', 'ʇ': 't', 'ɡ': 'g',
  'ʃ': 's', 'ʒ': 'z', 'ɖ': 'd', 'ʈ': 't', 'ɲ': 'n', 'ŋ': 'n', 'ɱ': 'm',
  'ʋ': 'v', 'ɥ': 'y', 'ʉ': 'u', 'ɯ': 'u', 'ɵ': 'o', 'ɸ': 'p',
  'σ': 's', 'ς': 's', 'ϲ': 'c', 'Ϲ': 'c', 'ϰ': 'k', 'β': 'b', 'η': 'n', 'μ': 'u',
  'π': 'n', 'ϱ': 'r',
  'օ': 'o', 'տ': 't', 'ո': 'n', 'ե': 'e', 'կ': 'k', 'պ': 'p', 'ր': 'r',
  'հ': 'h', 'մ': 'm', 'ն': 'n',
  'Ꮲ': 'p', 'Ꮤ': 't',
};

function foldSecretKey(key: string): string {
  // mrqc r10 s4: fold trên khóa gốc trước NFKD rồi fold lại sau
  // thường hóa — NFKD đổi ϲ thành ς (fold s) nên fold sau NFKD
  // một lượt sẽ sót ϲookie.
  const fold = (s: string) => [...s].map((ch) => SECRET_KEY_FOLD[ch] ?? ch).join('');
  return fold(
    fold(key).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase(),
  ).replace(/[^a-z0-9]+/g, '');
}

function isCredentialKey(key: string): boolean {
  const norm = foldSecretKey(key);
  return SECRET_KEY_PARTS.some((p) => norm.includes(p));
}

/**
 * Số lớp chuỗi JSON lồng tối đa được parse/strip đệ quy (ContentData là
 * lớp 1, double-encoded là lớp 2...). 5 lớp thừa xa hợp đồng thật
 * (MsgSendVo là field scalar); chuỗi JSON hợp lệ lồng sâu hơn bị null hóa
 * thay vì giữ nguyên văn, để credential ở lớp sâu không lọt qua giới hạn.
 */
const MAX_JSON_STRING_DEPTH = 5;

/**
 * mrqc r10 s4: độ sâu lồng object/mảng/container tối đa được quét/
 * strip đệ quy. Payload thật sâu dưới 10 cấp; vượt giới hạn fail-
 * closed (guard báo bí mật, strip null hóa nhánh) thay vì đệ quy
 * tràn stack RangeError không kiểm soát.
 */
const MAX_OBJECT_DEPTH = 64;

/**
 * mrqc r10 s4: quét khóa bí mật ngay trên VĂN BẢN JSON (đã parse
 * hợp lệ) để bắt khóa trùng {"token":"x","token":null} — bản parse
 * chỉ còn null nên quét object sẽ sót trong khi chuỗi gốc vẫn mang
 * bí mật. Tokenizer bỏ qua trọn token chuỗi nên mẫu "token": "x"
 * nằm trong giá trị chuỗi lành tính không bị báo oan. Khóa bí mật
 * có giá trị khác null (kể cả ""/0/false/[]) -> true.
 */
function jsonTextHasSecretKey(text: string): boolean {
  let i = 0;
  while (i < text.length) {
    if (text[i] !== '"') {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < text.length && text[j] !== '"') {
      if (text[j] === '\\') j += 1;
      j += 1;
    }
    const token = text.slice(i, j + 1);
    let k = j + 1;
    while (k < text.length && /\s/.test(text[k])) k += 1;
    if (text[k] === ':') {
      let key: unknown;
      try {
        key = JSON.parse(token);
      } catch {
        key = null;
      }
      let v = k + 1;
      while (v < text.length && /\s/.test(text[v])) v += 1;
      const isNull =
        text.startsWith('null', v) && !/[A-Za-z0-9_$]/.test(text[v + 4] ?? '');
      if (typeof key === 'string' && !isNull && isCredentialKey(key)) return true;
    }
    i = j + 1;
  }
  return false;
}

/**
 * Có field bí mật non-null ở bất kỳ cấp nào không — quét đệ quy
 * object/mảng/chuỗi JSON lồng tối đa 5 lớp mã hóa (vượt giới hạn
 * fail-closed như strip). Bí mật null/thiếu và []/0/null/false
 * nghiệp vụ thật không tính; extra lành tính không tính.
 * `allowTopKeys` chỉ dành cho schema token/danh tính (Token/
 * TokenType/MustChangePassword cấp trên cùng là field gốc hợp lệ
 * duy nhất); bí mật lồng cấp sâu hơn vẫn tính.
 */
export function hasNonNullSecretField(
  value: unknown,
  allowTopKeys: readonly string[] = [],
): boolean {
  const allow = new Set(allowTopKeys);
  const walk = (
    v: unknown,
    seen: WeakSet<object>,
    jsonDepth: number,
    isTop: boolean,
    depth: number,
  ): boolean => {
    if (typeof v === 'string') {
      // mrqc r10 s4: trimStart bỏ cả BOM đầu chuỗi — JSON có BOM
      // từng parse lỗi và bị coi như text thường, giữ nguyên bí mật.
      const text = v.trimStart();
      const first = text.charAt(0);
      if (first !== '{' && first !== '[' && first !== '"') return false;
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return false;
      }
      const nested =
        (parsed !== null && typeof parsed === 'object') ||
        (typeof parsed === 'string' && ['{', '[', '"'].includes(parsed.trimStart().charAt(0)));
      if (!nested) return false;
      if (jsonDepth >= MAX_JSON_STRING_DEPTH) return true;
      // Khóa trùng bí mật-trước-null chỉ thấy trên văn bản gốc.
      return jsonTextHasSecretKey(text) || walk(parsed, seen, jsonDepth + 1, false, depth);
    }
    if (v === null || typeof v !== 'object') return false;
    if (depth > MAX_OBJECT_DEPTH) return true;
    if (seen.has(v)) return false;
    seen.add(v);
    // mrqc r10 s4: quét mọi own-key (kể cả Symbol/non-enumerable và
    // thuộc tính gắn thêm trên mảng) thay Object.entries; Map/Set/
    // String wrapper quét cả phần tử/giá trị bọc bên trong.
    const ownSecret = Reflect.ownKeys(v).some((key) => {
      let val: unknown;
      try {
        val = (v as Record<PropertyKey, unknown>)[key];
      } catch {
        return true;
      }
      const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
      if (
        val !== null &&
        val !== undefined &&
        !(isTop && allow.has(keyName)) &&
        isCredentialKey(keyName)
      ) {
        return true;
      }
      return walk(val, seen, jsonDepth, false, depth + 1);
    });
    if (ownSecret) return true;
    if (v instanceof Map) {
      return [...v.entries()].some(([key, val]) => {
        const keyName =
          typeof key === 'string'
            ? key
            : typeof key === 'symbol'
              ? (key.description ?? '')
              : null;
        if (keyName !== null && val !== null && val !== undefined && isCredentialKey(keyName)) {
          return true;
        }
        return (
          walk(key, seen, jsonDepth, false, depth + 1) ||
          walk(val, seen, jsonDepth, false, depth + 1)
        );
      });
    }
    if (v instanceof Set) {
      return [...v.values()].some((item) => walk(item, seen, jsonDepth, false, depth + 1));
    }
    if (v instanceof String) return walk(v.valueOf(), seen, jsonDepth, false, depth);
    return false;
  };
  return walk(value, new WeakSet<object>(), 0, true, 0);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/** Chuỗi có thể là JSON object/array, hoặc JSON string bọc thêm một lớp. */
function looksLikeJsonContainerOrString(value: string): boolean {
  const first = value.trimStart().charAt(0);
  return first === '{' || first === '[' || first === '"';
}

function createStripper(preserve: readonly string[]) {
  const keep = new Set(preserve.map(normalizeKey));
  // Chu trình tham chiếu giữ nguyên cấu trúc; tách theo độ sâu lớp JSON
  // vì cùng một object xuất hiện ở độ sâu khác nhau phải strip theo đúng
  // ngân sách lớp còn lại của vị trí đó.
  const seen = new WeakMap<object, Map<string, unknown>>();

  /**
   * Strip một field chuỗi của payload đọc. Chỉ chuỗi parse được thành
   * JSON object/array (hoặc JSON string bọc JSON object/array — double-
   * encoded) mới xét tiếp; scalar/text thường (xm/jzh/fknr của MsgSendVo,
   * mẫu `{0}`, chuỗi không phải JSON hợp lệ) giữ nguyên văn. Chuỗi JSON
   * không chứa field phải strip cũng giữ nguyên văn (không reformat dữ
   * liệu nghiệp vụ/display); chỉ khi có field bị loại mới stringify lại.
   * `jsonDepth` = số lớp chuỗi JSON đã bọc quanh chuỗi này.
   */
  function walkString(value: string, jsonDepth: number, depth = 0): string | null {
    if (!looksLikeJsonContainerOrString(value)) return value;
    let parsed: unknown;
    try {
      // mrqc r10 s4: bỏ BOM/khoảng trắng đầu trước parse như guard.
      parsed = JSON.parse(value.trimStart());
    } catch {
      return value;
    }
    if (Array.isArray(parsed) || isPlainObject(parsed)) {
      if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
      const stripped = walk(parsed, jsonDepth + 1, depth + 1);
      return JSON.stringify(stripped) === JSON.stringify(parsed) ? value : JSON.stringify(stripped);
    }
    if (typeof parsed === 'string' && looksLikeJsonContainerOrString(parsed)) {
      // Lớp bọc string: giữ nguyên số lớp mã hóa, chỉ strip lớp trong.
      const inner = walkString(parsed, jsonDepth + 1, depth + 1);
      if (inner === parsed) return value;
      if (inner === null) return null;
      return JSON.stringify(inner);
    }
    return value;
  }

  function walk(v: unknown, jsonDepth: number, depth = 0): unknown {
    if (typeof v === 'string') return walkString(v, jsonDepth, depth);
    if (v === null || typeof v !== 'object') return v;
    // mrqc r10 s4: lồng cực sâu null hóa nhánh, không tràn stack.
    if (depth > MAX_OBJECT_DEPTH) return null;
    const cacheKey = `${jsonDepth}:${depth}`;
    if (Array.isArray(v)) {
      let byDepth = seen.get(v);
      if (byDepth?.has(cacheKey)) return byDepth.get(cacheKey);
      const out: unknown[] = [];
      if (!byDepth) {
        byDepth = new Map();
        seen.set(v, byDepth);
      }
      byDepth.set(cacheKey, out);
      for (const item of v) out.push(walk(item, jsonDepth, depth + 1));
      return out;
    }
    if (isPlainObject(v)) {
      let byDepth = seen.get(v);
      if (byDepth?.has(cacheKey)) return byDepth.get(cacheKey);
      const out: Record<string, unknown> = {};
      if (!byDepth) {
        byDepth = new Map();
        seen.set(v, byDepth);
      }
      byDepth.set(cacheKey, out);
      for (const [key, val] of Object.entries(v)) {
        const norm = normalizeKey(key);
        if (key.trim().normalize('NFKD') === '__proto__' || isCredentialKey(key)) continue;
        if (TECHNICAL_FIELDS.has(norm) && !keep.has(norm)) continue;
        out[key] = walk(val, jsonDepth, depth + 1);
      }
      return out;
    }
    // mrqc r10 s4: container không plain (Map/Set/Date/String
    // wrapper/instance) lành tính giữ nguyên; chứa bí mật non-null
    // mọi cấp thì null hóa fail-closed thay vì trả nguyên.
    return hasNonNullSecretField(v) ? null : v;
  }

  /**
   * dot-1375/1387 — strip field kỹ thuật/credential BÊN TRONG chuỗi JSON
   * lồng (`ContentData` của MsgNoticeQueue, `DefaultContentData` của nhóm
   * thông báo) trước khi trả browser, giữ nguyên field/shape chuỗi để
   * consumer hiện tại không vỡ: FE chỉ dùng bản `parsed` của ContentData
   * (TinNhanClient) hoặc không dùng chuỗi gốc (tin đã gửi/chưa đọc/chờ xử
   * lý), còn DefaultContentData được hiển thị nguyên chuỗi ở NoticeGroups
   * ("Dữ liệu mẫu") nên phải giữ field dạng chuỗi parse được.
   *
   * - JSON object/array hợp lệ → `JSON.stringify(stripPayload(parsed))`,
   *   cùng `preserve` theo endpoint như tầng ngoài; credential/`__proto__`
   *   vẫn strip tuyệt đối. Field nghiệp vụ (xm/jzh/fknr...) giữ nguyên.
   *   Field chuỗi JSON lồng bên trong (double-encoded) strip đệ quy qua
   *   `walkString`; chuỗi con không phải JSON hợp lệ giữ nguyên văn như
   *   scalar nghiệp vụ (chỉ chuỗi gốc ContentData mới null hóa, dưới đây).
   * - Double-encoded ở gốc (chuỗi JSON bọc chuỗi JSON object/array) giữ
   *   nguyên số lớp mã hóa, strip lớp trong cùng `preserve`/`onInvalid`.
   * - JSON nguyên thủy (`123`, `"abc"`, `true`) không có field để lộ →
   *   giữ nguyên văn, không reformat.
   * - null/undefined/'' giữ nguyên.
   * - Không phải JSON hợp lệ: theo `onInvalid`. Mặc định 'keep' giữ nguyên
   *   văn — dành cho DefaultContentData, nơi chuỗi có thể là mẫu hiển thị
   *   ngoài hợp đồng JSON và việc xóa sẽ làm trắng cột "Dữ liệu mẫu" của
   *   dữ liệu hợp lệ (residual đã ghi nhận: chuỗi ngoài hợp đồng JSON
   *   không strip theo field được). 'null' dành cho ContentData: hợp đồng
   *   ghi là `JSON.stringify(sendvo)`, FE không dùng chuỗi gốc và bản
   *   `parsed` vốn đã null khi parse lỗi, nên null hóa không đổi hành vi
   *   hiển thị mà đóng luôn đường rò qua chuỗi malformed.
   * - Vượt {@link MAX_JSON_STRING_DEPTH} lớp mã hóa: null bất kể
   *   `onInvalid` (fail-closed; khác invalid-JSON ở chỗ chuỗi này chắc
   *   chắn là JSON lồng sâu bất thường, không phải mẫu hiển thị).
   */
  function stripJsonStringTop(
    value: string | null | undefined,
    onInvalid: 'keep' | 'null',
    jsonDepth: number,
  ): string | null | undefined {
    if (value === null || value === undefined || value.trim() === '') return value;
    let parsed: unknown;
    try {
      parsed = JSON.parse(value.trimStart());
    } catch {
      return onInvalid === 'null' ? null : value;
    }
    if (Array.isArray(parsed) || isPlainObject(parsed)) {
      if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
      return JSON.stringify(walk(parsed, jsonDepth + 1));
    }
    if (typeof parsed === 'string' && looksLikeJsonContainerOrString(parsed)) {
      const inner = stripJsonStringTop(parsed, onInvalid, jsonDepth + 1);
      if (inner === parsed) return value;
      if (inner === null || inner === undefined) return null;
      return JSON.stringify(inner);
    }
    return value;
  }

  return { walk, stripJsonStringTop };
}

/**
 * Trả bản sao đã strip (không sửa input). Mảng/object lồng nhau được xử lý
 * đệ quy; field chuỗi là JSON object/array (kể cả double-encoded) được
 * strip đệ quy trong chuỗi (dot-1387, xem `walkString`); giá trị nguyên
 * thủy còn lại và object không phải plain-object (Date...) giữ nguyên.
 * Chuỗi JSON lồng vượt giới hạn lớp bị null hóa (fail-closed).
 */
export function stripPayload<T>(value: T, preserve: readonly string[] = []): T {
  return createStripper(preserve).walk(value, 0) as T;
}

export function stripJsonString(
  value: string | null | undefined,
  preserve: readonly string[] = [],
  onInvalid: 'keep' | 'null' = 'keep',
): string | null | undefined {
  return createStripper(preserve).stripJsonStringTop(value, onInvalid, 0);
}
