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
  // mrqc r13 s4: Armenian/Coptic/Cherokee thường/Cyrillic/IPA/
  // Latin-stroke còn sót (pաssword/ⲧoken/ꭺpiKey/sєcret/apıkey/
  // paßword từng không khớp mảnh nào). Chữ hoa qua toLowerCase
  // rồi fold lượt hai nên chỉ cần dạng thường.
  'ա': 'a', 'բ': 'b', 'գ': 'g', 'դ': 'd', 'զ': 'z', 'է': 'e',
  'թ': 't', 'ի': 'i', 'լ': 'l', 'խ': 'x', 'յ': 'y', 'ջ': 'j',
  'ռ': 'r', 'ս': 's', 'վ': 'v', 'ւ': 'w', 'փ': 'p', 'ֆ': 'f', 'ք': 'q',
  'ⲁ': 'a', 'ⲃ': 'b', 'ⲅ': 'g', 'ⲇ': 'd', 'ⲉ': 'e', 'ⲍ': 'z',
  'ⲏ': 'h', 'ⲓ': 'i', 'ⲕ': 'k', 'ⲗ': 'l', 'ⲙ': 'm', 'ⲛ': 'n',
  'ⲟ': 'o', 'ⲡ': 'p', 'ⲣ': 'p', 'ⲥ': 'c', 'ⲧ': 't', 'ⲩ': 'u',
  'ⲭ': 'x', 'ⲱ': 'w',
  'ꭰ': 'd', 'ꭱ': 'r', 'ꭲ': 'i', 'ꭳ': 'o', 'ꭴ': 'u', 'ꭵ': 'i',
  'ꭶ': 'g', 'ꭺ': 'a', 'ꭻ': 'j', 'ꭼ': 'e', 'ꮋ': 'h', 'ꮁ': 'p',
  'ꮇ': 'm', 'ꮎ': 'o', 'ꮑ': 'n', 'ꮓ': 'z', 'ꮐ': 'g', 'ꮜ': 'u',
  'ꮝ': 's', 'ꮟ': 'b', 'ꮦ': 't', 'ꮩ': 'v', 'ꮮ': 'l', 'ꮯ': 'c',
  'ꮲ': 'p', 'ꮤ': 't', 'ꮶ': 'k', 'ꮹ': 'w', 'ꮿ': 'y',
  'є': 'e', 'г': 'r', 'л': 'n', 'п': 'n', 'я': 'r', 'э': 'e',
  'д': 'd', 'з': 'z', 'ш': 'w', 'ц': 'u', 'ф': 'p', 'ь': 'b',
  'ѵ': 'v', 'ѡ': 'w', 'ґ': 'r', 'ӏ': 'i', 'ԥ': 'p', 'ю': 'io',
  'ı': 'i', 'ĸ': 'k', 'ƒ': 'f', 'ʛ': 'g', 'ʞ': 'k',
  'ʗ': 'c', 'ʊ': 'u', 'ʌ': 'v', 'ʍ': 'w', 'ʎ': 'y', 'ɐ': 'a',
  'ɘ': 'e', 'ʚ': 'e', 'ƀ': 'b', 'ƈ': 'c', 'ɗ': 'd', 'ɓ': 'b',
  'ɇ': 'e', 'æ': 'ae', 'œ': 'oe', 'ß': 'ss', 'ø': 'o', 'ð': 'd',
  'þ': 'p', 'ł': 'l', 'đ': 'd', 'ħ': 'h', 'ŧ': 't', 'ɣ': 'r',
  'ɟ': 'j', 'ʄ': 'j', 'ƙ': 'k', 'ƚ': 'l', 'ɬ': 'l', 'ɳ': 'n',
  'ƞ': 'n', 'ɼ': 'r', 'ɽ': 'r', 'ɹ': 'r', 'ʂ': 's', 'ƨ': 's',
  'ƭ': 't', 'Ʊ': 'u', 'Ʋ': 'v', 'ƴ': 'y', 'ɨ': 'i', 'ɩ': 'i',
  'ʅ': 'l', 'ʩ': 'f', 'ɒ': 'a', 'ɷ': 'w', 'ʘ': 'o',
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

/** mrqc r13 s4: HTML entity named/numeric, kể cả thiếu dấu ; cuối. */
const HTML_ENTITY_NAMED: Record<string, string> = {
  quot: '"', amp: '&', lt: '<', gt: '>', apos: "'",
  tab: '\t', newline: '\n', colon: ':', sol: '/', bsol: '\\',
  comma: ',', period: '.', semi: ';', equals: '=', lpar: '(',
  rpar: ')', lsqb: '[', rsqb: ']', lcub: '{', rcub: '}',
  excl: '!', num: '#', dollar: '$', percnt: '%', ast: '*',
  plus: '+', hyphen: '-', lowbar: '_', grave: '`', vert: '|',
  tilde: '~', circ: '^', quest: '?', commat: '@',
};

function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(#\d+|#x[0-9A-Fa-f]+|[A-Za-z]+);?/g,
    (whole, body: string) => {
      if (body.startsWith('#')) {
        const code = body[1] === 'x' || body[1] === 'X'
          ? Number.parseInt(body.slice(2), 16)
          : Number.parseInt(body.slice(1), 10);
        return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
      }
      return HTML_ENTITY_NAMED[body.toLowerCase()] ?? whole;
    },
  );
}

function rot13Text(value: string): string {
  return value.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

/**
 * mrqc r13 s4: khóa mã hóa — &#116;oken/tok%65n/tok\u0065n literal/
 * base64-hex của token/rot13 gbxra/đảo ngược nekot từng không khớp
 * mảnh bí mật nào sau fold nên qua guard/strip nguyên vẹn. Giải mã
 * ứng viên của chính khóa rồi fold so mảnh; khóa lành tính mã hóa
 * (&#97;uthor/YXV0aG9y/nhgube/rohtua) giải ra author nên không
 * chặn oan. Base64/hex chỉ xét khi giải ra UTF-8 dạng tên field.
 */
function decodedKeyVariants(key: string): string[] {
  const out: string[] = [rot13Text(key), [...key].reverse().join('')];
  if (key.includes('&')) out.push(decodeHtmlEntities(key));
  if (/%[0-9A-Fa-f]{2}/.test(key)) {
    try {
      out.push(decodeURIComponent(key));
    } catch {
      // % không hợp lệ: không phải lớp mã hóa.
    }
  }
  if (/%u[0-9A-Fa-f]{4}/i.test(key)) {
    out.push(key.replace(/%u([0-9A-Fa-f]{4})/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16))));
  }
  if (/\\(u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2})/.test(key)) {
    out.push(decodeEscapes(key));
  }
  const compact = key.trim();
  const fieldName = /^[A-Za-z][A-Za-z0-9 _-]*$/;
  if (
    compact.length >= 4 &&
    compact.length % 4 !== 1 &&
    /^[A-Za-z0-9+/=_-]+$/.test(compact)
  ) {
    try {
      const normalized = compact.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
      const decoded = bytesToUtf8(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
      if (decoded !== null && fieldName.test(decoded)) out.push(decoded);
    } catch {
      // Không phải base64 hợp lệ.
    }
  }
  if (compact.length >= 6 && compact.length % 2 === 0 && /^[0-9A-Fa-f]+$/.test(compact)) {
    const bytes = new Uint8Array(compact.length / 2);
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Number.parseInt(compact.slice(i * 2, i * 2 + 2), 16);
    }
    const decoded = bytesToUtf8(bytes);
    if (decoded !== null && fieldName.test(decoded)) out.push(decoded);
  }
  return out;
}

function isCredentialKey(key: string): boolean {
  const norm = foldSecretKey(key);
  if (SECRET_KEY_PARTS.some((p) => norm.includes(p))) return true;
  return decodedKeyVariants(key).some((variant) => {
    const folded = foldSecretKey(variant);
    return SECRET_KEY_PARTS.some((p) => folded.includes(p));
  });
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

/** mrqc r12 s4: trần phần tử mảng khi quét/snapshot (Proxy length giả). */
const MAX_ARRAY_LENGTH = 5_000_000;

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
 * mrqc r12 s4: JSON một-nháy/malformed — {'token':'x'}, {token:'x'},
 * {"token":'x',}, thiếu ngoặc đóng, comment, giá trị trần, Python
 * True/False/None, smart-quote/backtick — strict JSON.parse lỗi nên
 * guard từng coi như text thường, strip giữ nguyên văn chứa bí mật.
 * Parser lỏng dưới đây chỉ nhận container có ít nhất một cặp
 * key:value hoàn chỉnh (hoặc container rỗng đóng đúng), ghi lại mọi
 * cặp key/value mọi cấp để bắt khóa trùng bí mật-trước-null như
 * jsonTextHasSecretKey; text lành tính có dấu nháy/{0} không thành
 * container nên giữ nguyên văn. Lồng quá sâu -> overflow fail-closed
 * như MAX_OBJECT_DEPTH thay vì tràn stack.
 */
interface LooseJsonParse {
  value: unknown;
  end: number;
  entries: number;
  pairs: Array<{ key: string; value: unknown }>;
  overflow: boolean;
}

const LOOSE_QUOTE_CLOSE: Record<string, string> = {
  '"': '"', "'": "'", '`': '`', '“': '”', '‘': '’',
};

function parseLooseJson(text: string, start = 0): LooseJsonParse | null {
  let i = start;
  const pairs: Array<{ key: string; value: unknown }> = [];
  let overflow = false;

  const skipWs = () => {
    for (;;) {
      while (i < text.length && /[\s\ufeff]/.test(text[i])) i += 1;
      if (text.startsWith('//', i)) {
        const nl = text.indexOf('\n', i);
        i = nl === -1 ? text.length : nl + 1;
      } else if (text.startsWith('/*', i)) {
        const close = text.indexOf('*/', i + 2);
        i = close === -1 ? text.length : close + 2;
      } else {
        return;
      }
    }
  };

  const parseString = (): string | null => {
    const quote = text[i];
    const close = LOOSE_QUOTE_CLOSE[quote];
    if (!close) return null;
    i += 1;
    let out = '';
    while (i < text.length) {
      const ch = text[i];
      if (ch === '\\' && i + 1 < text.length) {
        const next = text[i + 1];
        const simple: Record<string, string> = {
          n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0',
        };
        if (next === 'u' && /^[0-9A-Fa-f]{4}$/.test(text.slice(i + 2, i + 6))) {
          out += String.fromCharCode(Number.parseInt(text.slice(i + 2, i + 6), 16));
          i += 6;
        } else if (next === 'x' && /^[0-9A-Fa-f]{2}$/.test(text.slice(i + 2, i + 4))) {
          out += String.fromCharCode(Number.parseInt(text.slice(i + 2, i + 4), 16));
          i += 4;
        } else if (next === '\n') {
          i += 2;
        } else {
          out += simple[next] ?? next;
          i += 2;
        }
        continue;
      }
      if (ch === close) {
        // Nháy đơn nhân đôi kiểu SQL ('it''s') là nháy thoát khi
        // ký tự sau cặp nháy còn tiếp tục từ; còn lại là đóng chuỗi.
        if (
          quote === "'" &&
          text[i + 1] === "'" &&
          /[A-Za-z0-9_]/.test(text[i + 2] ?? '')
        ) {
          out += "'";
          i += 2;
          continue;
        }
        i += 1;
        return out;
      }
      out += ch;
      i += 1;
    }
    // Chuỗi thiếu nháy đóng ở cuối: lấy phần đã đọc (bí mật bị cắt
    // cụt vẫn phải lộ diện để fail-closed).
    return out;
  };

  const resync = () => {
    // Bỏ tới dấu phân cách cùng cấp để cặp lành tính/bí mật phía
    // sau một cặp malformed vẫn được xét.
    while (i < text.length && !',;}]'.includes(text[i])) {
      if (LOOSE_QUOTE_CLOSE[text[i]]) parseString();
      else i += 1;
    }
  };

  const parseValue = (depth: number): { ok: boolean; value: unknown } => {
    skipWs();
    if (i >= text.length) return { ok: false, value: null };
    if (depth > MAX_OBJECT_DEPTH) {
      overflow = true;
      return { ok: false, value: null };
    }
    const ch = text[i];
    if (ch === '{') return parseObject(depth);
    if (ch === '[') return parseArray(depth);
    if (LOOSE_QUOTE_CLOSE[ch]) {
      const s = parseString();
      return s === null ? { ok: false, value: null } : { ok: true, value: s };
    }
    const rest = text.slice(i);
    const num = /^[+-]?(?:0[xX][0-9A-Fa-f]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/.exec(rest);
    if (num && /[0-9]/.test(num[0])) {
      i += num[0].length;
      return { ok: true, value: Number(num[0]) };
    }
    // Giá trị trần (bare): True/False/None/undefined hoặc từ tự do
    // tới dấu phân cách, vd {token: SECRETVAL}, {xm: Nguyễn Văn A}.
    let j = i;
    while (j < text.length && !',;}]'.includes(text[j])) j += 1;
    const bare = text.slice(i, j).trim();
    if (bare === '') return { ok: false, value: null };
    i = j;
    const literals: Record<string, unknown> = {
      true: true, True: true, false: false, False: false,
      null: null, None: null, undefined: null, nil: null,
      NaN: null, Infinity: null,
    };
    return { ok: true, value: bare in literals ? literals[bare] : bare };
  };

  const parseObject = (depth: number): { ok: boolean; value: unknown } => {
    i += 1; // {
    const obj: Record<string, unknown> = {};
    let entries = 0;
    let sawContent = false;
    for (;;) {
      skipWs();
      if (i >= text.length) break;
      if (text[i] === '}') {
        i += 1;
        return entries > 0 || !sawContent
          ? { ok: true, value: obj }
          : { ok: false, value: null };
      }
      if (text[i] === ',' || text[i] === ';') {
        i += 1;
        continue;
      }
      sawContent = true;
      let key: string | null;
      if (LOOSE_QUOTE_CLOSE[text[i]]) {
        key = parseString();
      } else {
        const m = /^[^\s:,}\]{[;=\/]+/.exec(text.slice(i));
        key = m ? m[0] : null;
        if (m) i += m[0].length;
      }
      skipWs();
      if (key === null || (text[i] !== ':' && text[i] !== '=')) {
        resync();
        continue;
      }
      i += 1; // : hoặc =
      const val = parseValue(depth + 1);
      if (!val.ok) {
        if (overflow) return { ok: false, value: null };
        resync();
        continue;
      }
      // defineProperty: khóa __proto__ là dữ liệu, không đổi proto.
      Object.defineProperty(obj, key, {
        value: val.value,
        writable: true,
        enumerable: true,
        configurable: true,
      });
      pairs.push({ key, value: val.value });
      entries += 1;
      skipWs();
      if (text[i] === ',' || text[i] === ';') i += 1;
      // Thiếu dấu phẩy giữa hai cặp: vòng lặp tự xét cặp tiếp theo.
    }
    // Thiếu ngoặc đóng ở cuối: chỉ tính khi đã có cặp hoàn chỉnh.
    return entries > 0 ? { ok: true, value: obj } : { ok: false, value: null };
  };

  const parseArray = (depth: number): { ok: boolean; value: unknown } => {
    i += 1; // [
    const arr: unknown[] = [];
    let sawContent = false;
    for (;;) {
      skipWs();
      if (i >= text.length) break;
      if (text[i] === ']') {
        i += 1;
        return arr.length > 0 || !sawContent
          ? { ok: true, value: arr }
          : { ok: false, value: null };
      }
      if (text[i] === ',' || text[i] === ';') {
        i += 1;
        continue;
      }
      sawContent = true;
      const val = parseValue(depth + 1);
      if (!val.ok) {
        if (overflow) return { ok: false, value: null };
        resync();
        continue;
      }
      arr.push(val.value);
      skipWs();
      if (text[i] === ',' || text[i] === ';') i += 1;
    }
    return arr.length > 0 ? { ok: true, value: arr } : { ok: false, value: null };
  };

  skipWs();
  const result = parseValue(0);
  if (overflow) return { value: null, end: i, entries: 0, pairs, overflow: true };
  if (!result.ok) return null;
  const isContainer = result.value !== null && typeof result.value === 'object';
  return {
    value: result.value,
    end: i,
    entries: isContainer
      ? Array.isArray(result.value)
        ? result.value.length
        : Object.keys(result.value as object).length
      : 0,
    pairs,
    overflow: false,
  };
}

/** Parse lỏng toàn chuỗi: phần còn lại chỉ được là trắng/comment/; */
function parseLooseJsonWhole(text: string): LooseJsonParse | null {
  const trimmed = text.trimStart();
  const parsed = parseLooseJson(trimmed);
  if (!parsed) return null;
  if (parsed.overflow) return parsed;
  const rest = trimmed.slice(parsed.end).trim();
  if (rest !== '' && rest !== ';') return null;
  return parsed;
}

function loosePairsHaveSecret(pairs: LooseJsonParse['pairs']): boolean {
  return pairs.some(
    (p) => p.value !== null && p.value !== undefined && isCredentialKey(p.key),
  );
}

/**
 * mrqc r11 s4: lớp mã hóa chuỗi ngoài JSON gốc — URL-encode, HTML
 * entity, base64/base64url, hex, escape \uXXXX — từng không parse
 * được ở gốc nên guard coi như text thường, strip giữ nguyên văn
 * chứa bí mật. Giải mã ứng viên rồi quét/strip đệ quy như một lớp
 * JSON (tính vào giới hạn lớp, vượt thì fail-closed); mã hóa lành
 * tính giữ nguyên văn, bản đã strip mã hóa lại cùng dạng. Base64/
 * hex chỉ xét khi giải ra UTF-8 hợp lệ mở đầu như JSON container/
 * string nên mã/ảnh lành tính không bị đụng.
 */
interface DecodedCandidate {
  decoded: string;
  encode: (stripped: string) => string;
  /** rot13/đảo ngược là cách đọc khác của cùng lớp, không lồng thêm. */
  sameLayer?: 'rot13' | 'reversed';
}

function bytesToUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** mrqc r13 s4: giải escape \uXXXX/\u{XXXX}/\xXX/octal trong chuỗi. */
function decodeEscapes(value: string): string {
  return value.replace(
    /\\(u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2}|[0-7]{3})/g,
    (whole, body: string) => {
      if (body.startsWith('u{')) {
        const code = Number.parseInt(body.slice(2, -1), 16);
        return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
      }
      if (body.startsWith('u')) {
        return String.fromCharCode(Number.parseInt(body.slice(1), 16));
      }
      if (body.startsWith('x')) {
        return String.fromCharCode(Number.parseInt(body.slice(1), 16));
      }
      return String.fromCharCode(Number.parseInt(body, 8));
    },
  );
}

function bytesToUtf16(bytes: Uint8Array, littleEndian: boolean): string | null {
  if (bytes.length % 2 !== 0) return null;
  try {
    return new TextDecoder(littleEndian ? 'utf-16le' : 'utf-16be', { fatal: true })
      .decode(bytes);
  } catch {
    return null;
  }
}

function utf16ToBytes(text: string, littleEndian: boolean): Uint8Array {
  const bytes = new Uint8Array(text.length * 2);
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    bytes[i * 2] = littleEndian ? code & 0xff : code >> 8;
    bytes[i * 2 + 1] = littleEndian ? code >> 8 : code & 0xff;
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array, urlSafe: boolean, padded: boolean): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  let out = btoa(binary);
  if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_');
  if (!padded) out = out.replace(/=+$/, '');
  return out;
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function decodeBase32(compact: string): Uint8Array | null {
  const core = compact.replace(/=+$/, '').toUpperCase();
  if (![0, 2, 4, 5, 7].includes(core.length % 8)) return null;
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of core) {
    const digit = BASE32_ALPHABET.indexOf(ch);
    if (digit === -1) return null;
    value = (value << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Uint8Array.from(bytes);
}

function encodeBase32(text: string, padded: boolean, lower: boolean): string {
  const bytes = new TextEncoder().encode(text);
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  if (padded) out = out.padEnd(Math.ceil(out.length / 8) * 8, '=');
  return lower ? out.toLowerCase() : out;
}

function decodeCandidates(value: string): DecodedCandidate[] {
  const out: DecodedCandidate[] = [];
  if (/%[0-9A-Fa-f]{2}/.test(value)) {
    try {
      const decoded = decodeURIComponent(value);
      if (decoded !== value) {
        out.push({ decoded, encode: (s) => encodeURIComponent(s) });
      }
    } catch {
      // % không hợp lệ trong text thường: không phải lớp mã hóa.
    }
  }
  // mrqc r13 s4: %uXXXX (unicode URL-encode kiểu cũ).
  if (/%u[0-9A-Fa-f]{4}/i.test(value)) {
    const decoded = value.replace(/%u([0-9A-Fa-f]{4})/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)));
    if (decoded !== value) {
      out.push({
        decoded,
        encode: (s) => s.split('').map((ch) =>
          (/[^\x20-\x7e]/.test(ch) || '"\\{}[]'.includes(ch)
            ? `%u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`
            : ch)).join(''),
      });
    }
  }
  // mrqc r13 s4: HTML entity named mở rộng + thiếu dấu ; cuối.
  if (/&(#\d+|#x[0-9A-Fa-f]+|quot|amp|lt|gt|apos|tab|newline|colon|sol|bsol|comma|period|semi|equals|lpar|rpar|lsqb|rsqb|lcub|rcub|excl|num|dollar|percnt|ast|plus|hyphen|lowbar|grave|vert|tilde|circ|quest|commat);?/i.test(value)) {
    const decoded = decodeHtmlEntities(value);
    if (decoded !== value) {
      out.push({
        decoded,
        encode: (s) => s
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;'),
      });
    }
  }
  // mrqc r13 s4: escape \xXX/\u{XXXX}/octal ngoài \uXXXX vòng 11.
  if (/\\(u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2}|[0-7]{3})/.test(value)) {
    const decoded = decodeEscapes(value);
    if (decoded !== value) {
      out.push({
        decoded,
        encode: (s) => [...s]
          .map((ch) => (/[^\x20-\x7e]/.test(ch) || ch === '"' || ch === '\\'
            ? `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`
            : ch))
          .join(''),
      });
    }
  }
  // mrqc r13 s4: quoted-printable (=7B=22token...) và chuỗi lồng
  // NUL kiểu UTF-16 đọc như UTF-8 ({\0"token"\0...}).
  if (/(^|[^=])=[0-9A-Fa-f]{2}/.test(value)) {
    const bytes: number[] = [];
    for (let i = 0; i < value.length; i += 1) {
      if (value[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(value.slice(i + 1, i + 3))) {
        bytes.push(Number.parseInt(value.slice(i + 1, i + 3), 16));
        i += 2;
      } else if (value[i] === '=' && (value[i + 1] === '\n' || value[i + 1] === '\r')) {
        while (value[i + 1] === '\n' || value[i + 1] === '\r') i += 1;
      } else {
        for (const byte of new TextEncoder().encode(value[i])) bytes.push(byte);
      }
    }
    const decoded = bytesToUtf8(Uint8Array.from(bytes));
    if (
      decoded !== null &&
      (looksLikeJsonContainerOrString(decoded) ||
        embeddedJsonSegments(decoded).segments.length > 0)
    ) {
      out.push({
        decoded,
        encode: (s) => [...new TextEncoder().encode(s)]
          .map((byte) => `=${byte.toString(16).toUpperCase().padStart(2, '0')}`)
          .join(''),
      });
    }
  }
  if (value.includes('\0')) {
    const decoded = value.replace(/\0/g, '');
    if (decoded !== value && looksLikeJsonContainerOrString(decoded)) {
      out.push({
        decoded,
        encode: (s) => (s === '' ? s : `${s.split('').join('\0')}\0`),
      });
    }
  }
  // mrqc r13 s4: rot13/đảo ngược của JSON — ứng viên chỉ khi bản
  // giải mở đầu như JSON; vòng ping-pong rot13/đảo ngược chặn bằng
  // tập chuỗi tổ tiên ở guard/strip, không đệ quy vô hạn.
  const rot13Decoded = rot13Text(value);
  if (rot13Decoded !== value && looksLikeJsonContainerOrString(rot13Decoded)) {
    out.push({ decoded: rot13Decoded, encode: (s) => rot13Text(s), sameLayer: 'rot13' });
  }
  const reversedDecoded = [...value].reverse().join('');
  if (reversedDecoded !== value && looksLikeJsonContainerOrString(reversedDecoded)) {
    out.push({
      decoded: reversedDecoded,
      encode: (s) => [...s].reverse().join(''),
      sameLayer: 'reversed',
    });
  }
  const compact = value.trim().replace(/\s+/g, '');
  // mrqc r13 s4: byte base64/hex còn có thể là UTF-16LE/BE của JSON
  // (kiểu .NET/PowerShell) — ưu tiên bản UTF-16 khi bản UTF-8 chứa
  // NUL, tránh strip nhầm trên bản đọc UTF-8 của cùng byte.
  const pushByteCandidates = (
    bytes: Uint8Array,
    encodeBytes: (bytes: Uint8Array) => string,
  ) => {
    let utf16Found = false;
    for (const littleEndian of [true, false]) {
      const decoded = bytesToUtf16(bytes, littleEndian);
      if (decoded !== null && looksLikeJsonContainerOrString(decoded)) {
        utf16Found = true;
        out.push({
          decoded,
          encode: (s) => encodeBytes(utf16ToBytes(s, littleEndian)),
        });
      }
    }
    const decoded = bytesToUtf8(bytes);
    if (
      decoded !== null &&
      looksLikeJsonContainerOrString(decoded) &&
      !(utf16Found && decoded.includes('\0'))
    ) {
      out.push({
        decoded,
        encode: (s) => encodeBytes(new TextEncoder().encode(s)),
      });
    }
  };
  if (
    compact.length >= 12 &&
    compact.length <= 4_000_000 &&
    /^[A-Za-z0-9+/=_-]+$/.test(compact) &&
    compact.length % 4 !== 1
  ) {
    try {
      const urlSafe = /[-_]/.test(compact);
      const padded = compact.endsWith('=');
      const normalized = compact.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
      const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
      pushByteCandidates(bytes, (b) => bytesToBase64(b, urlSafe, padded));
    } catch {
      // Không phải base64 hợp lệ: text thường.
    }
  }
  if (
    compact.length >= 24 &&
    compact.length <= 4_000_000 &&
    compact.length % 2 === 0 &&
    /^[0-9A-Fa-f]+$/.test(compact)
  ) {
    const bytes = new Uint8Array(compact.length / 2);
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Number.parseInt(compact.slice(i * 2, i * 2 + 2), 16);
    }
    pushByteCandidates(bytes, (b) =>
      [...b].map((byte) => byte.toString(16).padStart(2, '0')).join(''));
  }
  // mrqc r13 s4: base32 (RFC 4648, hoa/thường, có/không padding).
  if (
    compact.length >= 16 &&
    compact.length <= 4_000_000 &&
    /^[A-Za-z2-7]+={0,6}$/.test(compact)
  ) {
    const bytes = decodeBase32(compact);
    if (bytes !== null) {
      const decoded = bytesToUtf8(bytes);
      if (decoded !== null && looksLikeJsonContainerOrString(decoded)) {
        const padded = compact.endsWith('=');
        const lower = compact === compact.toLowerCase();
        out.push({ decoded, encode: (s) => encodeBase32(s, padded, lower) });
      }
    }
  }
  return out;
}

/**
 * mrqc r11 s4: JSON nhúng trong text tự do (`log {...} hết`, JSON
 * gốc kèm rác phía sau) từng parse lỗi ở gốc nên lọt nguyên văn.
 * Quét một lượt ngăn xếp ngoặc (hai lượt: tôn trọng chuỗi JSON bên
 * trong ngoặc, và đếm ngoặc thuần cho text có dấu ngoặc kép văn
 * xuôi) lấy đoạn cân bằng parse được thành container; đoạn lành
 * tính giữ nguyên văn. Text/đoạn vượt trần quét thì fail-closed
 * khi còn dấu hiệu khóa bí mật, không đệ quy/quét vô hạn.
 */
const MAX_EMBEDDED_TEXT_LENGTH = 1_000_000;
const MAX_EMBEDDED_SEGMENTS = 2048;

interface EmbeddedSegment {
  start: number;
  end: number;
  text: string;
  parsed: unknown;
  /** Cặp key/value parser lỏng ghi lại (bắt khóa trùng); strict = []. */
  pairs: LooseJsonParse['pairs'];
}

function embeddedJsonSegments(
  text: string,
): { segments: EmbeddedSegment[]; overflow: boolean } {
  if (!text.includes('{') && !text.includes('[')) {
    return { segments: [], overflow: false };
  }
  if (text.length > MAX_EMBEDDED_TEXT_LENGTH) {
    return { segments: [], overflow: true };
  }
  const closed: Array<{ start: number; end: number }> = [];
  const unmatched: number[] = [];
  let overflow = false;
  for (const stringAware of [true, false]) {
    const stack: Array<{ ch: string; at: number }> = [];
    // mrqc r12 s4: tôn trọng cả nháy đơn/backtick/smart-quote trong
    // ngoặc — } nằm trong chuỗi một-nháy không đóng đoạn sớm.
    let inStringClose: string | null = null;
    let escaped = false;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (stringAware && stack.length > 0 && inStringClose !== null) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === inStringClose) inStringClose = null;
        continue;
      }
      if (stringAware && stack.length > 0 && LOOSE_QUOTE_CLOSE[ch]) {
        inStringClose = LOOSE_QUOTE_CLOSE[ch];
        continue;
      }
      if (ch === '{' || ch === '[') {
        stack.push({ ch, at: i });
      } else if (ch === '}' || ch === ']') {
        const top = stack[stack.length - 1];
        if (top && ((top.ch === '{' && ch === '}') || (top.ch === '[' && ch === ']'))) {
          stack.pop();
          if (closed.length >= MAX_EMBEDDED_SEGMENTS) overflow = true;
          else closed.push({ start: top.at, end: i + 1 });
        } else {
          // Ngoặc đóng lệch trong văn xuôi: bỏ ngăn xếp hiện tại để
          // đoạn JSON thật phía sau vẫn tìm được.
          stack.length = 0;
          inStringClose = null;
        }
      }
    }
    for (const open of stack) unmatched.push(open.at);
  }
  // Đoạn ngoài cùng trước (start nhỏ, dài hơn trước); đoạn lồng
  // trong đoạn đã nhận không xét riêng vì bản parse đệ quy đã quét.
  closed.sort((a, b) => a.start - b.start || b.end - a.end);
  const segments: EmbeddedSegment[] = [];
  let coveredUntil = -1;
  for (const seg of closed) {
    if (seg.start < coveredUntil) continue;
    const segText = text.slice(seg.start, seg.end);
    let parsed: unknown;
    let pairs: LooseJsonParse['pairs'] = [];
    try {
      parsed = JSON.parse(segText);
    } catch {
      // mrqc r12 s4: đoạn cân bằng nhưng một-nháy/malformed —
      // parse lỏng toàn đoạn thay vì bỏ qua nguyên văn.
      const loose = parseLooseJsonWhole(segText);
      if (!loose) continue;
      if (loose.overflow) {
        overflow = true;
        continue;
      }
      parsed = loose.value;
      pairs = loose.pairs;
    }
    if (parsed === null || typeof parsed !== 'object') continue;
    segments.push({ ...seg, text: segText, parsed, pairs });
    coveredUntil = seg.end;
  }
  // mrqc r12 s4: đoạn cụt thiếu ngoặc đóng ở cuối text
  // (`lỗi {"token":"x"`) không có đoạn cân bằng — parse lỏng từ
  // ngoặc mở chưa đóng sau vùng đã phủ, chỉ nhận khi có cặp hoàn
  // chỉnh nên văn xuôi có { dở dang lành tính không bị đụng.
  const tailStarts = [...new Set(unmatched)]
    .filter((at) => at >= coveredUntil)
    .sort((a, b) => a - b)
    .slice(0, 64);
  for (const at of tailStarts) {
    const loose = parseLooseJson(text, at);
    if (!loose) continue;
    if (loose.overflow) {
      overflow = true;
      break;
    }
    if (
      loose.entries > 0 &&
      loose.pairs.length > 0 &&
      loose.value !== null &&
      typeof loose.value === 'object'
    ) {
      segments.push({
        start: at,
        end: text.length,
        text: text.slice(at),
        parsed: loose.value,
        pairs: loose.pairs,
      });
      break;
    }
  }
  return { segments, overflow };
}

/** Dấu hiệu khóa bí mật trong text vượt trần quét nhúng (fail-closed). */
function textHasSecretKeyHint(text: string): boolean {
  const folded = foldSecretKey(text.slice(0, MAX_EMBEDDED_TEXT_LENGTH));
  return SECRET_KEY_PARTS.some((part) => folded.includes(part));
}

/**
 * mrqc r14 s4: container mờ không quét được nội dung bằng own-key
 * — Promise/thenable (bí mật chỉ lộ khi consumer await sau kiểm),
 * WeakMap/WeakSet/WeakRef/FinalizationRegistry (internal slot, WeakRef
 * còn trỏ tới object sửa được sau kiểm). Snapshot/strip vòng 12
 * đã fail-closed Promise/WeakMap/WeakSet, nhưng guard đơn lẻ từng
 * trả false và thenable plain-object/WeakRef còn qua schema/strip
 * nguyên vẹn. Nay mọi cửa cùng hợp đồng: không kiểm chứng được
 * thì fail-closed. `then` dữ liệu không phải hàm (chuỗi/0/null/
 * []) không phải thenable nên giữ nguyên; đọc `then` ném lỗi
 * (Proxy/getter) để caller fail-closed như các trap khác.
 *
 * mrqc r15 s4: cùng họ mờ qua giao thức iterator — generator/
 * async-generator object, iterator tự khai {next()}, iterable tự
 * khai {[Symbol.iterator]/[Symbol.asyncIterator]}, iterator
 * built-in (Map.entries()/Array iterator...) và container mờ
 * iterable (URLSearchParams/FormData...) chứa bí mật trong
 * closure/internal slot, không own-key nào để quét, chỉ lộ khi
 * consumer iterate/next() sau kiểm; snapshot từng sao chép nguyên
 * `next`/Symbol.iterator nên schema passthrough cũng lọt. Không
 * tiêu thụ (consume có side-effect, iterator một-lần) để kiểm
 * được nên fail-closed như thenable. Ngoại lệ duy nhất: iterator
 * built-in của container đã được quét phần tử (Array/Map/Set/
 * String wrapper/TypedArray, kể cả subclass không override và
 * arguments mượn Array iterator — phần tử là own-key đã quét);
 * mảng/Map gắn đè Symbol.iterator hoặc gắn `next` hàm, subclass
 * override iterator đều mờ. `next` dữ liệu không phải hàm
 * (chuỗi/0/null/false/[]) giữ nguyên như `then` dữ liệu.
 */
const BUILTIN_ITERATORS: ReadonlySet<unknown> = new Set([
  Array.prototype[Symbol.iterator],
  Map.prototype[Symbol.iterator],
  Set.prototype[Symbol.iterator],
  String.prototype[Symbol.iterator],
  Object.getPrototypeOf(Uint8Array.prototype)[Symbol.iterator],
]);

function isOpaqueContainerOrThenable(value: object): boolean {
  if (
    value instanceof Promise ||
    value instanceof WeakMap ||
    value instanceof WeakSet ||
    (typeof WeakRef !== 'undefined' && value instanceof WeakRef) ||
    (typeof FinalizationRegistry !== 'undefined' &&
      value instanceof FinalizationRegistry) ||
    // mrqc r16 s4: Blob/File + stream — nội dung nằm trong
    // internal slot, chỉ lộ khi consumer text()/đọc stream sau
    // kiểm, own-key không quét được nên mờ như Promise.
    (typeof Blob !== 'undefined' && value instanceof Blob) ||
    (typeof ReadableStream !== 'undefined' && value instanceof ReadableStream) ||
    (typeof WritableStream !== 'undefined' && value instanceof WritableStream) ||
    (typeof TransformStream !== 'undefined' && value instanceof TransformStream)
  ) {
    return true;
  }
  const record = value as Record<PropertyKey, unknown>;
  if (typeof record.then === 'function') return true;
  // mrqc r15 s4: giao thức iterator mờ (xem khối chú thích trên).
  if (typeof record.next === 'function') return true;
  if (typeof record[Symbol.asyncIterator] === 'function') return true;
  const iterator = record[Symbol.iterator];
  return typeof iterator === 'function' && !BUILTIN_ITERATORS.has(iterator);
}

/**
 * mrqc r16 s4: Proxy ownKeys nói dối — Reflect.ownKeys là cửa
 * liệt kê duy nhất guard/snapshot dùng, nên ownKeys trap giấu
 * khóa credential khỏi danh sách trong khi get/descriptor/has
 * vẫn lộ bí mật khi consumer đọc trực tiếp theo tên sau kiểm
 * (guard đơn lẻ từng trả false; schema/strip/snapshot chỉ loại
 * thầm field giấu thay vì fail-closed đồng bộ). Không API liệt
 * kê nào bypass được ownKeys trap, nên đối chiếu bằng probe trực
 * tiếp các tên credential phổ biến (kể cả Symbol.for) không nằm
 * trong danh sách đã liệt kê + chỉ số mảng bị giấu: own descriptor
 * tồn tại mà không được liệt kê (kể cả token:null — liệt kê nói
 * dối về khóa credential thì lần đọc sau không kiểm chứng được,
 * khác token:null liệt kê trung thực), credential ảo chỉ get lộ,
 * hoặc phần tử mảng giấu chứa bí mật đều fail-closed. Method tên
 * credential trên prototype (session()/refreshSession) và bí mật
 * null kế thừa/vắng mặt giữ nguyên như cũ; `allowTopKeys` cấp
 * trên cùng (Token hợp lệ) được bỏ qua đúng khóa đó. Residual
 * không đóng được mà vẫn giữ proxy lành tính: khóa tên lành tính
 * bị giấu chứa bí mật lồng, tên credential ngoài danh sách probe,
 * trap đếm lần đọc/ownKeys lật sau mọi lần đối chiếu — snapshot/
 * strip vẫn chốt bản sao nên consumer của hai cửa đó không giữ
 * tham chiếu proxy gốc.
 */
const HIDDEN_CREDENTIAL_PROBE_BASE = [
  'password', 'passwd', 'pwd', 'passphrase', 'secret', 'secretKey',
  'clientSecret', 'token', 'accessToken', 'refreshToken', 'idToken',
  'authToken', 'userToken', 'sessionToken', 'apiKey', 'accessKey',
  'privateKey', 'signingKey', 'encryptionKey', 'masterKey', 'authKey',
  'authorization', 'cookie', 'credential', 'credentials', 'session',
  'sessionId', 'sessionKey', 'bearer', 'jwt', 'hmac', 'userPassword',
  'currentPassword', 'newPassword',
] as const;

const HIDDEN_CREDENTIAL_PROBE_KEYS: readonly (string | symbol)[] = (() => {
  const keys = new Set<string | symbol>(SECRET_KEY_PARTS);
  for (const base of HIDDEN_CREDENTIAL_PROBE_BASE) {
    keys.add(base);
    keys.add(base.charAt(0).toUpperCase() + base.slice(1));
    keys.add(base.toUpperCase());
    keys.add(base.toLowerCase());
    keys.add(Symbol.for(base));
  }
  for (const snake of [
    'access_token', 'refresh_token', 'id_token', 'auth_token',
    'api_key', 'secret_key', 'client_secret', 'private_key',
    'session_id', 'user_password', 'access-key', 'api-key',
  ]) {
    keys.add(snake);
  }
  keys.add('APIKey');
  return [...keys];
})();

function enumerationHidesSecret(
  value: object,
  enumerated: ReadonlySet<string | symbol>,
  opts: {
    allowTopKeys?: ReadonlySet<string>;
    isTop?: boolean;
    isAltNullish?: (val: unknown) => boolean;
  } = {},
): boolean {
  const record = value as Record<PropertyKey, unknown>;
  // Khóa đã liệt kê nhưng descriptor lệch get: credential bịa
  // không descriptor, descriptor chứa bí mật nhưng get trả
  // null/lành tính (hoặc ngược lại) — snapshot/guard không được
  // chốt theo một mặt rồi để mặt kia lộ bí mật cho consumer.
  for (const key of enumerated) {
    const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
    const credential =
      isCredentialKey(keyName) &&
      !(opts.isTop && opts.allowTopKeys?.has(keyName));
    const desc = Object.getOwnPropertyDescriptor(value, key);
    if (!desc) {
      if (credential) return true;
      continue;
    }
    if ('value' in desc) {
      const val = record[key];
      if (desc.value !== val) {
        if (
          credential &&
          desc.value !== null && desc.value !== undefined &&
          !opts.isAltNullish?.(desc.value)
        ) {
          return true;
        }
        if (hasNonNullSecretField(desc.value) || hasNonNullSecretField(val)) {
          return true;
        }
      }
    }
  }
  for (const name of HIDDEN_CREDENTIAL_PROBE_KEYS) {
    if (enumerated.has(name)) continue;
    if (opts.isTop && typeof name === 'string' && opts.allowTopKeys?.has(name)) {
      continue;
    }
    // Own descriptor mà ownKeys không liệt kê: liệt kê nói dối.
    if (Object.getOwnPropertyDescriptor(value, name)) return true;
    const val = record[name];
    if (val === null || val === undefined || opts.isAltNullish?.(val)) continue;
    // Method trên prototype không phải field bí mật (như quét
    // prototype bỏ qua method); get lệch method gốc thì không.
    let owner: object | null = Object.getPrototypeOf(value) as object | null;
    const seenOwners = new Set<object>();
    let isMethod = false;
    while (owner !== null && !seenOwners.has(owner)) {
      seenOwners.add(owner);
      const desc = Object.getOwnPropertyDescriptor(owner, name);
      if (desc) {
        isMethod = 'value' in desc && typeof desc.value === 'function' && val === desc.value;
        break;
      }
      owner = Object.getPrototypeOf(owner) as object | null;
    }
    if (!isMethod) return true;
  }
  if (Array.isArray(value)) {
    const length = value.length;
    if (length > MAX_ARRAY_LENGTH) return true;
    for (let index = 0; index < length; index += 1) {
      const key = String(index);
      if (enumerated.has(key)) continue;
      const desc = Object.getOwnPropertyDescriptor(value, key);
      if (desc) {
        // Chỉ số giấu accessor lật giá trị được; phần tử dữ liệu
        // lành tính bị giấu giữ nguyên, chứa bí mật thì chặn.
        if (desc.get || desc.set) return true;
        if (hasNonNullSecretField(desc.value)) return true;
        continue;
      }
      const val = record[key];
      if (val !== undefined && hasNonNullSecretField(val)) return true;
    }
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
    ancestors: ReadonlySet<string> = new Set(),
    altState: 'rot13' | 'reversed' | 'both' | null = null,
  ): boolean => {
    // mrqc r13 s4: trong cách đọc rot13/đảo ngược, literal
    // null/false/true biến đổi theo (ahyy/snyfr/gehr, llun/eslaf/
    // eurt) vẫn là null/false/true — JSON lành tính {"token":null}
    // không bị báo oan qua cách đọc thay thế.
    const altLiteral = (word: string): string =>
      altState === 'rot13'
        ? rot13Text(word)
        : altState === 'reversed'
          ? [...word].reverse().join('')
          : altState === 'both'
            ? [...rot13Text(word)].reverse().join('')
            : word;
    const isAltNullish = (val: unknown): boolean =>
      altState !== null &&
      typeof val === 'string' &&
      [
        'null', 'false', 'true', 'None', 'False', 'True',
        'undefined', 'nil', 'NaN', 'Infinity',
      ].some((word) => val === altLiteral(word));
    const looseSecret = (pairs: LooseJsonParse['pairs']): boolean =>
      pairs.some(
        (pair) =>
          pair.value !== null &&
          pair.value !== undefined &&
          !isAltNullish(pair.value) &&
          isCredentialKey(pair.key),
      );
    if (typeof v === 'string') {
      // mrqc r13 s4: chuỗi đã là tổ tiên thì khung ngoài đang xét
      // chính nó — không đệ quy lại (tránh tăng lớp giả).
      if (ancestors.has(v)) return false;
      // mrqc r13 s4: ứng viên mã hóa xét cả khi chuỗi parse được ở
      // gốc (rot13 JSON {"gbxra":...} parse thành khóa lành tính);
      // tập tổ tiên chặn ping-pong rot13/đảo ngược vô hạn.
      const encodedCandidateSecret = (): boolean => {
        const candidates = decodeCandidates(v).filter(
          (c) => !ancestors.has(c.decoded),
        );
        if (jsonDepth >= MAX_JSON_STRING_DEPTH) {
          return candidates.some(
            (c) =>
              !c.sameLayer &&
              (looksLikeJsonContainerOrString(c.decoded) ||
                embeddedJsonSegments(c.decoded).segments.length > 0),
          ) || candidates.some(
            (c) =>
              c.sameLayer &&
              walk(
                c.decoded, seen, jsonDepth, false, depth,
                new Set(ancestors).add(v),
                altState === null ? c.sameLayer
                  : altState === c.sameLayer ? null : 'both',
              ),
          );
        }
        const nextAncestors = new Set(ancestors).add(v);
        return candidates.some((candidate) =>
          walk(
            candidate.decoded,
            seen,
            jsonDepth + (candidate.sameLayer ? 0 : 1),
            false,
            depth,
            nextAncestors,
            candidate.sameLayer
              ? altState === null
                ? candidate.sameLayer
                : altState === candidate.sameLayer
                  ? null
                  : 'both'
              : null,
          ),
        );
      };
      const embeddedSecret = (): boolean => {
        const embedded = embeddedJsonSegments(v);
        if (jsonDepth >= MAX_JSON_STRING_DEPTH) return embedded.segments.length > 0;
        if (embedded.overflow && textHasSecretKeyHint(v)) return true;
        const nextAncestors = new Set(ancestors).add(v);
        return embedded.segments.some(
          (segment) =>
            (altState === null && jsonTextHasSecretKey(segment.text)) ||
            looseSecret(segment.pairs) ||
            // Quét chính văn bản đoạn (không chỉ bản parse) để lớp
            // mã hóa trong đoạn (rot13...) cũng bị xét.
            walk(segment.text, seen, jsonDepth, false, depth, nextAncestors, altState),
        );
      };
      // mrqc r10 s4: trimStart bỏ cả BOM đầu chuỗi — JSON có BOM
      // từng parse lỗi và bị coi như text thường, giữ nguyên bí mật.
      const text = v.trimStart();
      const first = text.charAt(0);
      if (first === '{' || first === '[' || LOOSE_QUOTE_CLOSE[first]) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = undefined;
        }
        const nested =
          (parsed !== null && typeof parsed === 'object') ||
          (typeof parsed === 'string' &&
            looksLikeJsonContainerOrString(parsed));
        if (nested) {
          if (jsonDepth >= MAX_JSON_STRING_DEPTH) return true;
          // Khóa trùng bí mật-trước-null chỉ thấy trên văn bản gốc.
          return (
            (altState === null
              ? jsonTextHasSecretKey(text)
              : looseSecret(parseLooseJsonWhole(text)?.pairs ?? [])) ||
            walk(parsed, seen, jsonDepth + 1, false, depth, ancestors, altState) ||
            encodedCandidateSecret()
          );
        }
        // mrqc r12 s4: JSON một-nháy/malformed toàn chuỗi — parse
        // lỏng rồi quét như một lớp JSON; cặp key/value parser ghi
        // lại bắt khóa trùng bí mật-trước-null. Chuỗi bọc container
        // ('{"token":...}') quét tiếp lớp trong.
        const loose = parseLooseJsonWhole(text);
        if (loose?.overflow) return true;
        if (loose) {
          const looseNested =
            (loose.value !== null && typeof loose.value === 'object') ||
            (typeof loose.value === 'string' &&
              looksLikeJsonContainerOrString(loose.value));
          if (looseNested) {
            if (jsonDepth >= MAX_JSON_STRING_DEPTH) return true;
            return (
              looseSecret(loose.pairs) ||
              walk(loose.value, seen, jsonDepth + 1, false, depth, ancestors, altState) ||
              encodedCandidateSecret()
            );
          }
        }
      }
      // mrqc r11/r13 s4: chuỗi mã hóa và JSON nhúng trong text tự
      // do không parse được ở gốc — giải mã/trích đoạn rồi quét như
      // một lớp JSON nữa, vượt giới hạn lớp thì fail-closed thay vì
      // giữ nguyên văn chưa kiểm chứng.
      return encodedCandidateSecret() || embeddedSecret();
    }
    // mrqc r16 s4: quét own-key rồi tái liệt kê đối chiếu —
    // getter/trap thêm khóa trong lúc quét (mutation) hoặc ownKeys
    // luân phiên giấu/hiện khóa từng lọt vì danh sách khóa chụp
    // một lần. Khóa mới xuất hiện được quét như khóa gốc; getter
    // lazy thêm field lành tính một lần rồi ổn định giữ nguyên,
    // liệt kê vẫn đổi ở lần đối chiếu thứ hai thì fail-closed.
    const scanEnumerated = (
      target: object,
      scan: (keys: readonly (string | symbol)[]) => boolean,
    ): { secret: boolean; enumerated: ReadonlySet<string | symbol> } => {
      const enumerated = new Set<string | symbol>();
      const initial = Reflect.ownKeys(target);
      initial.forEach((key) => enumerated.add(key));
      if (scan(initial)) return { secret: true, enumerated };
      for (let round = 0; round < 2; round += 1) {
        const added = Reflect.ownKeys(target).filter((key) => !enumerated.has(key));
        if (added.length === 0) return { secret: false, enumerated };
        added.forEach((key) => enumerated.add(key));
        if (scan(added)) return { secret: true, enumerated };
        if (round === 1) return { secret: true, enumerated };
      }
      return { secret: false, enumerated };
    };
    // mrqc r13 s4: bí mật gắn trên function (fn.token/fn.meta) và
    // Symbol description là JSON bí mật từng không được quét vì
    // typeof không phải object. Function không sao chép snapshot
    // được nên accessor own (getter lật giá trị TOCTOU) fail-closed.
    if (typeof v === 'function') {
      if (depth > MAX_OBJECT_DEPTH) return true;
      if (seen.has(v)) return false;
      seen.add(v);
      try {
        // mrqc r14 s4: function thenable lộ bí mật khi await.
        if (isOpaqueContainerOrThenable(v)) return true;
        const scanned = scanEnumerated(v, (keys) =>
          keys.some((key) => {
            if (key === 'length' || key === 'name') return false;
            const desc = Object.getOwnPropertyDescriptor(v, key);
            if (desc && (desc.get || desc.set)) return true;
            const val = (v as unknown as Record<PropertyKey, unknown>)[key];
            const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
            const credential = key !== 'prototype' && isCredentialKey(keyName);
            // mrqc r16 s4: khóa credential bịa không descriptor,
            // hoặc descriptor chứa bí mật nhưng get trả null.
            if (credential && !desc) return true;
            if (
              credential &&
              ((val !== null && val !== undefined) ||
                (desc && 'value' in desc && desc.value !== null && desc.value !== undefined))
            ) {
              return true;
            }
            if (
              desc && 'value' in desc && desc.value !== val &&
              walk(desc.value, seen, jsonDepth, false, depth + 1, ancestors, altState)
            ) {
              return true;
            }
            return walk(val, seen, jsonDepth, false, depth + 1, ancestors, altState);
          }),
        );
        if (scanned.secret) return true;
        return enumerationHidesSecret(v, scanned.enumerated, { isAltNullish });
      } catch {
        return true;
      }
    }
    if (typeof v === 'symbol') {
      return walk(v.description ?? '', seen, jsonDepth, false, depth, ancestors, altState);
    }
    if (v === null || typeof v !== 'object') return false;
    if (depth > MAX_OBJECT_DEPTH) return true;
    if (seen.has(v)) return false;
    seen.add(v);
    // mrqc r12 s4: Proxy revoked/trap ném lỗi (ownKeys/
    // getPrototypeOf/instanceof/Map-Set-String nội bộ) fail-closed
    // true thay vì throw ra caller.
    try {
    // mrqc r14 s4: Promise/thenable/WeakMap/WeakSet/WeakRef mờ —
    // nội dung không quét được nên fail-closed như snapshot/strip.
    if (isOpaqueContainerOrThenable(v)) return true;
    if (Array.isArray(v) && v.length > MAX_ARRAY_LENGTH) return true;
    // mrqc r10 s4: quét mọi own-key (kể cả Symbol/non-enumerable và
    // thuộc tính gắn thêm trên mảng) thay Object.entries; Map/Set/
    // String wrapper quét cả phần tử/giá trị bọc bên trong.
    // mrqc r16 s4: đối chiếu descriptor với get (descriptor chứa
    // bí mật nhưng get trả null/lành tính, khóa credential bịa
    // không descriptor), tái liệt kê bắt mutation/ownKeys luân
    // phiên, rồi probe tên credential/chỉ số mảng bị giấu.
    const scanned = scanEnumerated(v, (keys) =>
      keys.some((key) => {
        const desc = Object.getOwnPropertyDescriptor(v, key);
        let val: unknown;
        try {
          val = (v as Record<PropertyKey, unknown>)[key];
        } catch {
          return true;
        }
        const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
        const credential =
          isCredentialKey(keyName) && !(isTop && allow.has(keyName));
        if (credential && !desc) return true;
        if (
          credential &&
          ((val !== null && val !== undefined && !isAltNullish(val)) ||
            (desc && 'value' in desc && desc.value !== null &&
              desc.value !== undefined && !isAltNullish(desc.value)))
        ) {
          return true;
        }
        if (
          desc && 'value' in desc && desc.value !== val &&
          walk(desc.value, seen, jsonDepth, false, depth + 1, ancestors, altState)
        ) {
          return true;
        }
        return walk(val, seen, jsonDepth, false, depth + 1, ancestors, altState);
      }),
    );
    if (scanned.secret) return true;
    if (
      enumerationHidesSecret(v, scanned.enumerated, {
        allowTopKeys: allow, isTop, isAltNullish,
      })
    ) {
      return true;
    }
    // mrqc r11 s4: bí mật kế thừa qua prototype (Object.create/
    // getter trên prototype class) từng sót vì chỉ quét own-key,
    // strip trả nguyên container không plain. Quét chuỗi prototype
    // tới Object.prototype, đọc giá trị qua instance (own lành tính
    // che được prototype), bỏ qua method (data descriptor hàm như
    // refreshSession) để không chặn oan; getter ném lỗi fail-closed.
    let proto: object | null = Object.getPrototypeOf(v) as object | null;
    const protoSeen = new Set<object>();
    while (proto !== null && proto !== Object.prototype && !protoSeen.has(proto)) {
      protoSeen.add(proto);
      const protoSecret = Reflect.ownKeys(proto).some((key) => {
        if (key === 'constructor') return false;
        const desc = Object.getOwnPropertyDescriptor(proto, key);
        if (!desc) return false;
        if ('value' in desc && typeof desc.value === 'function') return false;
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
          !isAltNullish(val) &&
          !(isTop && allow.has(keyName)) &&
          isCredentialKey(keyName)
        ) {
          return true;
        }
        return walk(val, seen, jsonDepth, false, depth + 1, ancestors, altState);
      });
      if (protoSecret) return true;
      proto = Object.getPrototypeOf(proto) as object | null;
    }
    // mrqc r13 s4: subclass built-in override hook liệt kê/serialize
    // (EvilMap.entries/EvilSet.values/EvilDate.toJSON/EvilString.
    // valueOf) che dữ liệu thật khỏi lần quét thường — fail-closed;
    // subclass lành tính không override vẫn qua như cũ.
    const builtinProto =
      v instanceof Map ? Map.prototype
      : v instanceof Set ? Set.prototype
      : v instanceof Date ? Date.prototype
      : v instanceof String ? String.prototype
      : v instanceof Number ? Number.prototype
      : v instanceof Boolean ? Boolean.prototype
      : v instanceof RegExp ? RegExp.prototype
      : null;
    if (builtinProto !== null && Object.getPrototypeOf(v) !== builtinProto) {
      const hooks: PropertyKey[] = [
        'toJSON', Symbol.toPrimitive, Symbol.iterator, 'entries',
        'values', 'keys', 'get', 'has', 'forEach', 'valueOf',
        'toString', 'getTime', 'exec',
      ];
      let owner: object | null = Object.getPrototypeOf(v) as object | null;
      const seenOwners = new Set<object>();
      while (owner !== null && owner !== builtinProto && !seenOwners.has(owner)) {
        seenOwners.add(owner);
        if (hooks.some((hook) => Object.getOwnPropertyDescriptor(owner, hook))) {
          return true;
        }
        owner = Object.getPrototypeOf(owner) as object | null;
      }
    }
    // mrqc r13 s4: byte JSON bí mật trong TypedArray/ArrayBuffer/
    // DataView (UTF-8/UTF-16) — own-key chỉ là chỉ số nên từng sót;
    // byte lành tính không chứa field bí mật vẫn qua. Vượt trần
    // quét byte thì fail-closed như giới hạn lớp JSON.
    if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) {
      const bytes = ArrayBuffer.isView(v)
        ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength)
        : new Uint8Array(v);
      if (bytes.byteLength > 4_000_000) return true;
      const texts = [
        bytesToUtf8(bytes),
        bytesToUtf16(bytes, true),
        bytesToUtf16(bytes, false),
      ];
      if (
        texts.some(
          (text) =>
            text !== null &&
            looksLikeJsonContainerOrString(text) &&
            walk(text, seen, jsonDepth, false, depth + 1, ancestors, altState),
        )
      ) {
        return true;
      }
    }
    // mrqc r13 s4: đọc Map/Set/String bằng method nội bộ, không qua
    // override của subclass/Proxy; Map key String-wrapper/mảng tên
    // khóa (new String('token')/['token']) cũng là khóa bí mật.
    if (v instanceof Map) {
      return [...Map.prototype.entries.call(v)].some(([key, val]) => {
        const keyName =
          typeof key === 'string'
            ? key
            : typeof key === 'symbol'
              ? (key.description ?? '')
              : key instanceof String
                ? String.prototype.valueOf.call(key)
                : Array.isArray(key) && key.every((part) => typeof part === 'string')
                  ? key.join('')
                  : null;
        if (keyName !== null && val !== null && val !== undefined && !isAltNullish(val) && isCredentialKey(keyName)) {
          return true;
        }
        return (
          walk(key, seen, jsonDepth, false, depth + 1, ancestors, altState) ||
          walk(val, seen, jsonDepth, false, depth + 1, ancestors, altState)
        );
      });
    }
    if (v instanceof Set) {
      return [...Set.prototype.values.call(v)].some((item) =>
        walk(item, seen, jsonDepth, false, depth + 1, ancestors, altState),
      );
    }
    if (v instanceof String) {
      return walk(String.prototype.valueOf.call(v), seen, jsonDepth, false, depth, ancestors, altState);
    }
    return false;
    } catch {
      return true;
    }
  };
  return walk(value, new WeakSet<object>(), 0, true, 0);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/**
 * Chuỗi có thể là JSON object/array, hoặc JSON string bọc thêm một
 * lớp (kể cả bọc một-nháy/backtick/smart-quote, mrqc r12 s4).
 */
function looksLikeJsonContainerOrString(value: string): boolean {
  const first = value.trimStart().charAt(0);
  return first === '{' || first === '[' || Boolean(LOOSE_QUOTE_CLOSE[first]);
}

/**
 * mrqc r11 s4: object có getter/setter own hoặc trên prototype
 * không phải built-in (Map.size/Date... của prototype gốc không
 * tính, class kế thừa built-in mà tự khai getter thì tính).
 */
function hasForeignAccessor(value: object): boolean {
  let owner: object | null = value;
  const seenOwners = new Set<object>();
  while (owner !== null && owner !== Object.prototype && !seenOwners.has(owner)) {
    seenOwners.add(owner);
    const ctor = (owner as { constructor?: unknown }).constructor;
    const isBuiltinProto =
      owner !== value &&
      typeof ctor === 'function' &&
      (ctor as { prototype?: unknown }).prototype === owner &&
      /\[native code\]/.test(Function.prototype.toString.call(ctor));
    if (!isBuiltinProto) {
      for (const key of Reflect.ownKeys(owner)) {
        const desc = Object.getOwnPropertyDescriptor(owner, key);
        if (desc && (desc.get || desc.set)) return true;
      }
    }
    owner = Object.getPrototypeOf(owner) as object | null;
  }
  return false;
}

/**
 * mrqc r12 s4: chốt snapshot dữ liệu — Proxy get-trap/getter đếm
 * lần đọc trả null/lành tính suốt mọi lần kiểm rồi mới lộ bí mật
 * khi consumer đọc sau (TOCTOU), nên kiểm lại output không đủ:
 * output phải là bản sao dữ liệu đọc đúng một lần mỗi key. Plain/
 * array/class sao own-key thành data property (prototype class
 * giữ, getter trên prototype được đọc một lần rồi che bằng data
 * property cùng tên); Map/Set/Date/RegExp/wrapper thật dựng lại
 * cùng kiểu với phần tử đã snapshot; Proxy bọc built-in không có
 * internal slot nên ném lỗi để caller fail-closed. Chu trình giữ
 * cấu trúc, lồng quá MAX_OBJECT_DEPTH ném lỗi. Hàm chỉ giữ tham
 * chiếu khi own-prop nguyên thủy lành tính (mrqc r13 s4).
 */
const snapshotObjects = new WeakSet<object>();

export function snapshotPayloadValue(value: unknown): unknown {
  const seen = new WeakMap<object, unknown>();

  const snap = (v: unknown, depth: number): unknown => {
    // mrqc r13 s4: function không sao chép được nên chỉ giữ tham
    // chiếu khi own-prop là dữ liệu nguyên thủy lành tính; accessor
    // (getter lật giá trị), khóa bí mật (kể cả null — tham chiếu
    // dùng chung bị sửa sau parse), prop object/function lồng hoặc
    // chuỗi chứa bí mật đều ném lỗi fail-closed cho schema.
    if (typeof v === 'function') {
      for (const key of Reflect.ownKeys(v)) {
        if (key === 'length' || key === 'name') continue;
        const desc = Object.getOwnPropertyDescriptor(v, key);
        if (desc && (desc.get || desc.set)) {
          throw new Error('dữ liệu không snapshot được');
        }
        const raw = (v as unknown as Record<PropertyKey, unknown>)[key];
        if (key === 'prototype') {
          if (hasNonNullSecretField(raw)) throw new Error('dữ liệu không snapshot được');
          continue;
        }
        const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
        if (
          isCredentialKey(keyName) ||
          (raw !== null && (typeof raw === 'object' || typeof raw === 'function')) ||
          hasNonNullSecretField(raw)
        ) {
          throw new Error('dữ liệu không snapshot được');
        }
      }
      // mrqc r16 s4: ownKeys giấu credential trên function —
      // snapshot giữ nguyên tham chiếu nên phải ném lỗi như guard.
      if (enumerationHidesSecret(v, new Set(Reflect.ownKeys(v)))) {
        throw new Error('dữ liệu không snapshot được');
      }
      return v;
    }
    if (v === null || typeof v !== 'object') return v;
    if (depth > MAX_OBJECT_DEPTH) {
      throw new Error('dữ liệu lồng quá sâu');
    }
    if (snapshotObjects.has(v)) return v;
    if (seen.has(v)) return seen.get(v);

    const copyOwn = (out: object, skipExisting: boolean) => {
      const copied = new Set<PropertyKey>();
      const copyKeys = (keys: readonly PropertyKey[]) => {
        for (const key of keys) {
          copied.add(key);
          if (skipExisting && key in out) continue;
          const desc = Object.getOwnPropertyDescriptor(v, key);
          const raw = (v as Record<PropertyKey, unknown>)[key];
          // toJSON/Symbol.toPrimitive hàm tự khai được serialize/
          // ép kiểu gọi sau snapshot — bỏ, chỉ giữ dữ liệu.
          if ((key === 'toJSON' || key === Symbol.toPrimitive) && typeof raw === 'function') {
            continue;
          }
          Object.defineProperty(out, key, {
            value: snap(raw, depth + 1),
            writable: true,
            enumerable: desc?.enumerable ?? true,
            configurable: true,
          });
        }
      };
      copyKeys(Reflect.ownKeys(v));
      // mrqc r16 s4: getter/trap thêm khóa trong lúc sao chép —
      // khóa mới chứa bí mật thì ném lỗi fail-closed thay vì bỏ
      // thầm, khóa lành tính (lazy) được sao chép giữ nguyên;
      // liệt kê vẫn đổi ở lần đối chiếu thứ hai thì ném lỗi.
      for (let round = 0; round < 2; round += 1) {
        const added = Reflect.ownKeys(v).filter((key) => !copied.has(key));
        if (added.length === 0) return;
        if (round === 1) throw new Error('dữ liệu không snapshot được');
        for (const key of added) {
          const desc = Object.getOwnPropertyDescriptor(v, key);
          const raw = (v as Record<PropertyKey, unknown>)[key];
          const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
          if (
            (isCredentialKey(keyName) && raw !== null && raw !== undefined) ||
            (desc && 'value' in desc && desc.value !== raw &&
              hasNonNullSecretField(desc.value)) ||
            hasNonNullSecretField(raw)
          ) {
            throw new Error('dữ liệu không snapshot được');
          }
        }
        copyKeys(added);
      }
    };
    const register = (out: object): object => {
      seen.set(v, out);
      snapshotObjects.add(out);
      return out;
    };

    // mrqc r14/r15 s4: container mờ (Promise/thenable/Weak*/iterator/
    // generator) không snapshot được nội dung — ném lỗi fail-closed
    // thay vì sao chép nguyên `then`/`next`/Symbol.iterator cho
    // consumer await/iterate ra bí mật sau kiểm; đặt trước mọi
    // nhánh built-in để mảng/Map gắn đè iterator/next cũng bị chặn.
    if (isOpaqueContainerOrThenable(v)) {
      throw new Error('dữ liệu không snapshot được');
    }
    // mrqc r16 s4: ownKeys giấu credential/chỉ số mảng chứa bí
    // mật — ném lỗi fail-closed đồng bộ guard thay vì sao chép
    // bản thiếu field giấu (loại thầm). Chỉ số mảng lành tính bị
    // giấu vẫn được sao chép ở nhánh mảng dưới đây.
    if (enumerationHidesSecret(v, new Set(Reflect.ownKeys(v)))) {
      throw new Error('dữ liệu không snapshot được');
    }
    if (v instanceof Date) {
      const out = register(new Date(Date.prototype.getTime.call(v)));
      copyOwn(out, true);
      return out;
    }
    if (v instanceof Map) {
      const out = register(new Map<unknown, unknown>());
      for (const [key, val] of Map.prototype.entries.call(v)) {
        (out as Map<unknown, unknown>).set(snap(key, depth + 1), snap(val, depth + 1));
      }
      copyOwn(out, true);
      return out;
    }
    if (v instanceof Set) {
      const out = register(new Set<unknown>());
      for (const item of Set.prototype.values.call(v)) {
        (out as Set<unknown>).add(snap(item, depth + 1));
      }
      copyOwn(out, true);
      return out;
    }
    if (v instanceof String) {
      const out = register(new String(String.prototype.valueOf.call(v)));
      copyOwn(out, true);
      return out;
    }
    if (v instanceof Number) {
      const out = register(new Number(Number.prototype.valueOf.call(v)));
      copyOwn(out, true);
      return out;
    }
    if (v instanceof Boolean) {
      const out = register(new Boolean(Boolean.prototype.valueOf.call(v)));
      copyOwn(out, true);
      return out;
    }
    if (v instanceof RegExp) {
      const source = Object.getOwnPropertyDescriptor(RegExp.prototype, 'source')
        ?.get?.call(v) as string;
      const flags = Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags')
        ?.get?.call(v) as string;
      const out = register(new RegExp(source, flags)) as RegExp;
      out.lastIndex = v.lastIndex;
      copyOwn(out, true);
      return out;
    }
    if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) {
      // Typed array/DataView/ArrayBuffer thật clone được; Proxy bọc
      // chúng structuredClone ném lỗi -> caller fail-closed.
      const out = register(structuredClone(v) as object);
      copyOwn(out, true);
      return out;
    }
    if (
      v instanceof Promise ||
      v instanceof WeakMap ||
      v instanceof WeakSet
    ) {
      // Nội dung không đọc snapshot được: fail-closed.
      throw new Error('dữ liệu không snapshot được');
    }
    if (Array.isArray(v)) {
      const length = v.length;
      if (length > MAX_ARRAY_LENGTH) throw new Error('mảng quá lớn');
      const out = register([]) as unknown[];
      const copied = new Set<PropertyKey>(['length']);
      for (let index = 0; index < length; index += 1) {
        copied.add(String(index));
        if (Object.getOwnPropertyDescriptor(v, String(index))) {
          out[index] = snap(v[index], depth + 1);
        } else {
          // Phần tử ảo lành tính (descriptor giấu, get lộ) giữ
          // nguyên; lỗ thưa thật get undefined nên vẫn là lỗ.
          const virtual = v[index];
          if (virtual !== undefined) out[index] = snap(virtual, depth + 1);
        }
      }
      out.length = length;
      const copyExtra = (keys: readonly PropertyKey[]) => {
        for (const key of keys) {
          copied.add(key);
          if (key === 'length') continue;
          if (typeof key === 'string' && /^(0|[1-9]\d*)$/.test(key) && Number(key) < length) {
            continue;
          }
          const desc = Object.getOwnPropertyDescriptor(v, key);
          Object.defineProperty(out, key, {
            value: snap((v as unknown as Record<PropertyKey, unknown>)[key], depth + 1),
            writable: true,
            enumerable: desc?.enumerable ?? true,
            configurable: true,
          });
        }
      };
      copyExtra(Reflect.ownKeys(v));
      // mrqc r16 s4: mutation thêm khóa trong lúc sao chép mảng
      // như copyOwn — bí mật ném lỗi, lành tính sao chép giữ.
      for (let round = 0; round < 2; round += 1) {
        const added = Reflect.ownKeys(v).filter((key) => !copied.has(key));
        if (added.length === 0) break;
        if (round === 1) throw new Error('dữ liệu không snapshot được');
        for (const key of added) {
          const raw = (v as unknown as Record<PropertyKey, unknown>)[key];
          const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
          if (
            (isCredentialKey(keyName) && raw !== null && raw !== undefined) ||
            hasNonNullSecretField(raw)
          ) {
            throw new Error('dữ liệu không snapshot được');
          }
        }
        copyExtra(added);
      }
      return out;
    }
    const proto = Object.getPrototypeOf(v) as object | null;
    const out = register(Object.create(proto));
    copyOwn(out, false);
    // Getter trên prototype (class/Proxy giả prototype): đọc một
    // lần qua instance rồi che bằng data property, lần đọc sau của
    // consumer không gọi lại getter/trap nữa.
    let owner: object | null = proto;
    const seenOwners = new Set<object>();
    while (owner !== null && owner !== Object.prototype && !seenOwners.has(owner)) {
      seenOwners.add(owner);
      for (const key of Reflect.ownKeys(owner)) {
        if (key === 'constructor' || key in out) continue;
        const desc = Object.getOwnPropertyDescriptor(owner, key);
        if (!desc || (!desc.get && !desc.set)) continue;
        Object.defineProperty(out, key, {
          value: snap((v as Record<PropertyKey, unknown>)[key], depth + 1),
          writable: true,
          enumerable: desc.enumerable,
          configurable: true,
        });
      }
      owner = Object.getPrototypeOf(owner) as object | null;
    }
    // Hook serialize/ép kiểu trên prototype class cũng bị che:
    // consumer stringify snapshot chỉ thấy dữ liệu đã chốt.
    for (const key of ['toJSON', Symbol.toPrimitive] as const) {
      if (typeof (out as Record<PropertyKey, unknown>)[key] === 'function') {
        Object.defineProperty(out, key, {
          value: undefined,
          writable: true,
          enumerable: false,
          configurable: true,
        });
      }
    }
    return out;
  };

  return snap(value, 0);
}

/**
 * mrqc r12 s4: container lạ có ổn định để trả nguyên tham chiếu
 * không — Map/Set/Date/class thật với dữ liệu thường thì ổn định
 * (giữ nguyên tham chiếu như vòng 10-11); Proxy (structuredClone
 * ném lỗi/internal slot thiếu), getter lạ, hoặc phần tử lồng
 * không ổn định thì không, caller chốt snapshot thay vì trả nguyên.
 */
function isStableValue(
  value: unknown,
  seen: Set<object> = new Set(),
  depth = 0,
): boolean {
  if (value === null || typeof value !== 'object') return true;
  if (snapshotObjects.has(value)) return true;
  if (depth > MAX_OBJECT_DEPTH) return false;
  if (seen.has(value)) return true;
  seen.add(value);
  try {
    if (hasForeignAccessor(value)) return false;
    // Hook toJSON/Symbol.toPrimitive tự khai (own/prototype ngoài
    // built-in) được gọi khi serialize/ép kiểu sau kiểm — không
    // ổn định, phải snapshot để che hook.
    let owner: object | null = value;
    const seenOwners = new Set<object>();
    while (owner !== null && owner !== Object.prototype && !seenOwners.has(owner)) {
      seenOwners.add(owner);
      const ctor = (owner as { constructor?: unknown }).constructor;
      const isBuiltinProto =
        owner !== value &&
        typeof ctor === 'function' &&
        (ctor as { prototype?: unknown }).prototype === owner &&
        /\[native code\]/.test(Function.prototype.toString.call(ctor));
      if (!isBuiltinProto) {
        for (const key of ['toJSON', Symbol.toPrimitive] as const) {
          if (Object.getOwnPropertyDescriptor(owner, key)) return false;
        }
      }
      owner = Object.getPrototypeOf(owner) as object | null;
    }
    if (
      value instanceof Promise ||
      value instanceof WeakMap ||
      value instanceof WeakSet
    ) {
      return false;
    }
    // mrqc r13 s4: subclass built-in (Map/Set/Date/String/Number/
    // Boolean/RegExp/TypedArray) có thể override hook liệt kê/
    // serialize che dữ liệu thật — không trả nguyên tham chiếu,
    // chốt snapshot dựng lại kiểu gốc rồi strip bản snapshot.
    const builtinProto =
      value instanceof Map ? Map.prototype
      : value instanceof Set ? Set.prototype
      : value instanceof Date ? Date.prototype
      : value instanceof String ? String.prototype
      : value instanceof Number ? Number.prototype
      : value instanceof Boolean ? Boolean.prototype
      : value instanceof RegExp ? RegExp.prototype
      : null;
    if (builtinProto !== null && Object.getPrototypeOf(value) !== builtinProto) {
      return false;
    }
    if (
      ArrayBuffer.isView(value) &&
      Object.getPrototypeOf(value) !==
        (value.constructor as { prototype?: unknown }).prototype
    ) {
      return false;
    }
    if (value instanceof Map) Map.prototype.has.call(value, undefined);
    if (value instanceof Set) Set.prototype.has.call(value, undefined);
    if (value instanceof Date) Date.prototype.getTime.call(value);
    if (value instanceof String) String.prototype.valueOf.call(value);
    if (value instanceof Number) Number.prototype.valueOf.call(value);
    if (value instanceof Boolean) Boolean.prototype.valueOf.call(value);
    // Proxy mọi cấp trong graph enumerable làm clone ném lỗi; hàm/
    // symbol enumerable cũng vậy — cả hai đều đi đường snapshot.
    structuredClone(value);
    for (const key of Reflect.ownKeys(value)) {
      const desc = Object.getOwnPropertyDescriptor(value, key);
      if (desc && (desc.get || desc.set)) return false;
      if (!isStableValue((value as Record<PropertyKey, unknown>)[key], seen, depth + 1)) {
        return false;
      }
    }
    if (value instanceof Map) {
      for (const [key, val] of Map.prototype.entries.call(value)) {
        if (!isStableValue(key, seen, depth + 1)) return false;
        if (!isStableValue(val, seen, depth + 1)) return false;
      }
    }
    if (value instanceof Set) {
      for (const item of Set.prototype.values.call(value)) {
        if (!isStableValue(item, seen, depth + 1)) return false;
      }
    }
    return true;
  } catch {
    return false;
  }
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
  function walkString(
    value: string,
    jsonDepth: number,
    depth = 0,
    ancestors: ReadonlySet<string> = new Set(),
  ): string | null {
    // mrqc r13 s4: chuỗi tổ tiên đang được khung ngoài strip —
    // lần gọi đệ quy cùng chuỗi trả nguyên để không tăng lớp giả.
    if (ancestors.has(value)) return value;
    if (looksLikeJsonContainerOrString(value)) {
      let parsed: unknown;
      try {
        // mrqc r10 s4: bỏ BOM/khoảng trắng đầu trước parse như guard.
        parsed = JSON.parse(value.trimStart());
      } catch {
        parsed = undefined;
      }
      if (Array.isArray(parsed) || isPlainObject(parsed)) {
        if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
        const stripped = walk(parsed, jsonDepth + 1, depth + 1, ancestors);
        if (JSON.stringify(stripped) !== JSON.stringify(parsed)) {
          return JSON.stringify(stripped);
        }
        // mrqc r13 s4: bản parse không đổi vẫn phải xét lớp mã hóa
        // của chính chuỗi (rot13 JSON khóa lành tính ở gốc) ở dưới.
      } else if (typeof parsed === 'string' && looksLikeJsonContainerOrString(parsed)) {
        // Lớp bọc string: giữ nguyên số lớp mã hóa, chỉ strip lớp trong.
        const inner = walkString(parsed, jsonDepth + 1, depth + 1, ancestors);
        if (inner === null) return null;
        if (inner !== parsed) return JSON.stringify(inner);
      }
      // mrqc r12 s4: JSON một-nháy/malformed toàn chuỗi — strip
      // trên bản parse lỏng; lành tính giữ nguyên văn một-nháy,
      // có field bị loại/khóa trùng bí mật thì chuẩn hóa JSON.
      const loose = parseLooseJsonWhole(value.trimStart());
      if (loose?.overflow) return null;
      if (loose && loose.value !== null && typeof loose.value === 'object') {
        if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
        const stripped = walk(loose.value, jsonDepth + 1, depth + 1, ancestors);
        if (
          loosePairsHaveSecret(loose.pairs) ||
          JSON.stringify(stripped) !== JSON.stringify(loose.value)
        ) {
          return JSON.stringify(stripped);
        }
      }
      if (
        loose &&
        typeof loose.value === 'string' &&
        looksLikeJsonContainerOrString(loose.value)
      ) {
        const inner = walkString(loose.value, jsonDepth + 1, depth + 1, ancestors);
        if (inner === null) return null;
        if (inner !== loose.value) return JSON.stringify(inner);
      }
    }
    // mrqc r11 s4: lớp mã hóa URL/HTML/base64/hex/\uXXXX và JSON
    // nhúng trong text tự do — strip ở lớp giải mã/đoạn nhúng rồi
    // mã hóa lại cùng dạng/giữ nguyên phần text còn lại; lành tính
    // giữ nguyên văn, vượt giới hạn lớp/vượt trần quét kèm dấu
    // hiệu khóa bí mật thì null hóa fail-closed như guard.
    for (const candidate of decodeCandidates(value)) {
      // mrqc r13 s4: tập tổ tiên chặn ping-pong rot13/đảo ngược.
      if (ancestors.has(candidate.decoded)) continue;
      const candidateHasLayer =
        looksLikeJsonContainerOrString(candidate.decoded) ||
        embeddedJsonSegments(candidate.decoded).segments.length > 0;
      if (!candidateHasLayer) continue;
      if (!candidate.sameLayer && jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
      const stripped = walkString(
        candidate.decoded,
        jsonDepth + (candidate.sameLayer ? 0 : 1),
        depth + 1,
        new Set(ancestors).add(value),
      );
      if (stripped === null) return null;
      if (stripped !== candidate.decoded) return candidate.encode(stripped);
    }
    if (ancestors.has(value)) return value;
    const embedded = embeddedJsonSegments(value);
    if (embedded.overflow && textHasSecretKeyHint(value)) return null;
    if (embedded.segments.length > 0) {
      if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
      let out = '';
      let cursor = 0;
      let changed = false;
      for (const segment of embedded.segments) {
        const stripped = walk(segment.parsed, jsonDepth + 1, depth + 1, ancestors);
        out += value.slice(cursor, segment.start);
        if (
          !loosePairsHaveSecret(segment.pairs) &&
          JSON.stringify(stripped) === JSON.stringify(segment.parsed)
        ) {
          // mrqc r13 s4: đoạn parse không đổi vẫn xét lớp mã hóa
          // của chính đoạn (rot13 JSON nhúng trong text).
          const segmentStripped = walkString(
            segment.text,
            jsonDepth,
            depth + 1,
            new Set(ancestors).add(value),
          );
          if (segmentStripped === null) {
            out += 'null';
            changed = true;
          } else {
            out += segmentStripped;
            if (segmentStripped !== segment.text) changed = true;
          }
        } else {
          out += JSON.stringify(stripped);
          changed = true;
        }
        cursor = segment.end;
      }
      out += value.slice(cursor);
      return changed ? out : value;
    }
    return value;
  }

  function walk(
    v: unknown,
    jsonDepth: number,
    depth = 0,
    ancestors: ReadonlySet<string> = new Set(),
  ): unknown {
    if (typeof v === 'string') return walkString(v, jsonDepth, depth, ancestors);
    // mrqc r13 s4: function/Symbol chứa bí mật (gắn trên function,
    // description là JSON bí mật) null hóa; lành tính giữ nguyên.
    if (typeof v === 'function' || typeof v === 'symbol') {
      return hasNonNullSecretField(v) ? null : v;
    }
    if (v === null || typeof v !== 'object') return v;
    // mrqc r10 s4: lồng cực sâu null hóa nhánh, không tràn stack.
    if (depth > MAX_OBJECT_DEPTH) return null;
    // mrqc r12 s4: Proxy revoked/trap ném lỗi ở bất kỳ thao tác
    // nào (isArray/getPrototypeOf/entries/ownKeys) null hóa nhánh
    // fail-closed thay vì throw ra caller.
    try {
      // mrqc r14 s4: thenable plain-object/mảng và WeakRef không
      // strip theo field được — null hóa nhánh fail-closed thay vì
      // giữ `then`/bản sao WeakRef hỏng cho consumer await/deref.
      if (isOpaqueContainerOrThenable(v)) return null;
      return walkObject(v, jsonDepth, depth, ancestors);
    } catch {
      return null;
    }
  }

  function walkObject(
    v: object,
    jsonDepth: number,
    depth: number,
    ancestors: ReadonlySet<string>,
  ): unknown {
    const cacheKey = `${jsonDepth}:${depth}`;
    if (Array.isArray(v)) {
      if (v.length > MAX_ARRAY_LENGTH) return null;
      let byDepth = seen.get(v);
      if (byDepth?.has(cacheKey)) return byDepth.get(cacheKey);
      const out: unknown[] = [];
      if (!byDepth) {
        byDepth = new Map();
        seen.set(v, byDepth);
      }
      byDepth.set(cacheKey, out);
      for (const item of v) out.push(walk(item, jsonDepth, depth + 1, ancestors));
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
      const processed = new Set<string>();
      const processEntries = (entries: [string, unknown][]) => {
        for (const [key, val] of entries) {
          processed.add(key);
          const norm = normalizeKey(key);
          if (key.trim().normalize('NFKD') === '__proto__' || isCredentialKey(key)) continue;
          if (TECHNICAL_FIELDS.has(norm) && !keep.has(norm)) continue;
          // mrqc r12 s4: toJSON hàm tự khai sẽ được JSON.stringify
          // gọi sau strip và có thể trả bí mật — bỏ, giữ dữ liệu thật.
          if (key === 'toJSON' && typeof val === 'function') continue;
          out[key] = walk(val, jsonDepth, depth + 1, ancestors);
        }
      };
      processEntries(Object.entries(v));
      // mrqc r16 s4: getter/trap thêm khóa trong lúc strip đọc —
      // tái entries để khóa lành tính mới không bị strip thầm và
      // khóa credential mới vẫn bị loại theo cùng luật; liệt kê
      // vẫn đổi ở lần đối chiếu thứ hai thì null hóa fail-closed.
      for (let round = 0; round < 2; round += 1) {
        const added = Object.entries(v).filter(([key]) => !processed.has(key));
        if (added.length === 0) break;
        if (round === 1) return null;
        processEntries(added);
      }
      return out;
    }
    // mrqc r10 s4: container không plain (Map/Set/Date/String
    // wrapper/instance) lành tính giữ nguyên; chứa bí mật non-null
    // mọi cấp thì null hóa fail-closed thay vì trả nguyên.
    if (hasNonNullSecretField(v)) return null;
    // mrqc r11/r12 s4: container lạ có getter/Proxy get-trap lật
    // giá trị sau lần kiểm trên — trả nguyên tham chiếu thì lần
    // serialize/đọc sau mới lộ bí mật. Container thật ổn định
    // (Map/Set/Date/class dữ liệu thường) giữ nguyên tham chiếu;
    // còn lại chốt snapshot đọc một lần rồi strip bản snapshot
    // (snapshot lộ bí mật cũng bị strip/null), snapshot lỗi thì
    // null fail-closed.
    if (isStableValue(v)) return v;
    let snapshot: unknown;
    try {
      snapshot = snapshotPayloadValue(v);
    } catch {
      return null;
    }
    return walk(snapshot, jsonDepth, depth + 1, ancestors);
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
      parsed = undefined;
    }
    if (Array.isArray(parsed) || isPlainObject(parsed)) {
      if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
      const stripped = walk(parsed, jsonDepth + 1);
      if (JSON.stringify(stripped) !== JSON.stringify(parsed)) {
        return JSON.stringify(stripped);
      }
      // mrqc r13 s4: bản parse không đổi vẫn xét lớp mã hóa của
      // chính chuỗi (rot13 JSON) trước khi trả bản chuẩn hóa.
      const candidate = walkString(value, jsonDepth);
      if (candidate === null) return null;
      return candidate !== value ? candidate : JSON.stringify(stripped);
    }
    if (typeof parsed === 'string' && looksLikeJsonContainerOrString(parsed)) {
      const inner = stripJsonStringTop(parsed, onInvalid, jsonDepth + 1);
      if (inner === null || inner === undefined) return null;
      if (inner !== parsed) return JSON.stringify(inner);
      const candidate = walkString(value, jsonDepth);
      if (candidate === null) return null;
      return candidate;
    }
    if (parsed !== undefined) return value;
    // mrqc r12 s4: một-nháy/malformed/mã hóa/nhúng không còn giữ
    // nguyên văn theo onInvalid=keep khi chứa bí mật — walkString
    // strip các lớp đó; lành tính không đổi thì mới theo onInvalid
    // (mẫu hiển thị giữ nguyên, ContentData malformed null hóa).
    const stripped = walkString(value, jsonDepth);
    if (stripped === null) return null;
    if (stripped !== value) return stripped;
    return onInvalid === 'null' ? null : value;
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
