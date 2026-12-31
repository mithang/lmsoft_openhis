/**
 * Cắt khóa envelope dự trữ khỏi Data gửi upstream BaseAPI/
 * WebAPI.Manage (dot-3385, vòng 24 S5 mở rộng mọi cấp lồng).
 *
 * Khóa dự trữ: identitySig/identityNonce/Token/TokenType/
 * OrganizeId/AppId/Timestamp, mọi biến thể hoa-thường — backend
 * .NET bind JSON không phân biệt hoa-thường nên khóa trùng cạnh
 * envelope cấp ngoài là mơ hồ, và chữ ký giả không được đi
 * upstream (BaseAPI/Manage không verify identitySig; ký thuộc
 * đường HOSP.API ở base-api.ts/identity-sig.ts).
 *
 * Trước vòng 24 ba bản sao ở baseapi.ts/catalog.ts/manage-api.ts
 * chỉ cắt cấp ngoài cùng: khóa dự trữ lồng trong queryParams/
 * entity/mảng con và khóa `__proto__` vẫn đi nguyên văn lên
 * upstream, trong khi đường HOSP.API (base-bff/identity-sig) đã
 * cắt mọi cấp lồng. Nay một helper dùng chung cắt đệ quy mọi
 * cấp object/mảng, bỏ `__proto__` (gán thẳng đổi prototype của
 * object kết quả), trần sâu 64 cắt rỗng theo kiểu chứa
 * (fail-closed), WeakMap ghi nhớ object đã cắt nên cấu trúc
 * vòng/dùng chung tham chiếu không đệ quy vô hạn. Mọi khóa hợp
 * lệ khác giữ nguyên giá trị/kiểu, không sửa tại chỗ input;
 * Data vô hướng giữ nguyên (vd Data="gatjys" đã probe).
 *
 * Vòng 44 S4: sai shape phải lỗi rõ, không rỗng/null giả. Trước
 * sửa giá trị hàm được sao nguyên nên `toJSON` hàm sống sót qua
 * bước cắt và JSON.stringify gọi nó lúc serialize, tái chèn
 * Token/OrganizeId/identitySig upstream (bypass fail-open);
 * object không plain (Date/Map/Set/class) bị Object.entries
 * biến thành {} rỗng giả, NaN/Infinity serialize thành null
 * giả, BigInt chỉ lộ lỗi ở serialize. Nay hàm/symbol/BigInt/
 * số không hữu hạn/object không plain đều ném TypeError; dữ
 * liệu JSON hợp lệ (plain object kể cả không prototype, mảng,
 * vô hướng hữu hạn, undefined, vòng/dùng chung tham chiếu) giữ
 * nguyên, trần sâu 64 cắt rỗng như hợp đồng vòng 24 (tham
 * chiếu đã cắt ở cấp nông vẫn trả bản đã cắt, không rỗng giả).
 *
 * Vòng 69 S4: khóa dự trữ chỉ exact-match nên biến thể bí mật
 * (accessToken/refresh_token/authToken/sessionId/cookie/
 * authorization/x-api-key/appSecret/client_secret/jwtSecret/
 * userSecretkey/privateKey, kể cả identity_sig/organize_id
 * gạch dưới) và khóa prototype (constructor/prototype/
 * __defineGetter__) vẫn đi nguyên văn trong Data upstream;
 * mảng thưa thành undefined rồi JSON thành null giả, thuộc
 * tính lạ trên mảng và khóa symbol/không liệt kê bị bỏ lặng
 * thành dữ liệu thiếu giả, khóa trùng khác hoa-thường
 * ({Name,name}) mơ hồ khi .NET bind không phân biệt
 * hoa-thường (khóa sau thắng lặng). Nay chuẩn hóa khóa bỏ
 * gạch dưới/gạch nối rồi cắt họ bí mật theo hậu tố như chính
 * sách vòng 64–68, cắt khóa prototype, và ném TypeError cho
 * mảng thưa/thuộc tính lạ/khóa symbol/không liệt kê/khóa
 * trùng khác hoa-thường còn lại sau khi cắt. Họ password
 * KHÔNG cắt: CheckPwd gửi Data {Username, Password: MD5}
 * thật qua chính helper này và cờ mustChangePassword là
 * trạng thái thật; []/0/null/false thật giữ nguyên.
 *
 * Vòng 70 S4: chuẩn hóa khóa còn sót khoảng trắng/dấu chấm
 * ("access token"/"identity.sig") và biến thể tiền tố bí mật
 * (tokenValue/secretValue/credentials…); nguyên vượt
 * safe-integer trong Data cũng ném thay vì mã mất chính xác.
 *
 * Vòng 71 S4: khóa trùng mới chốt khác hoa-thường nên
 * {user_name,userName} trùng sau chuẩn hóa dấu phân cách vẫn
 * đi upstream mơ hồ; khóa đệm trắng/rỗng/ký tự điều khiển
 * ({" name ":..}) bị .NET bind bỏ lặng thành trường thiếu
 * giả; chuỗi surrogate lẻ thành ký tự thay thế giả phía
 * upstream; -0 khác 0 thật khi so Object.is; khóa
 * masterKey/sshKey/gpgKey/pgpKey chưa thuộc họ bí mật. Nay
 * trùng chuẩn hóa/khóa đệm trắng/rỗng/điều khiển/surrogate
 * lẻ đều ném TypeError, -0 chuẩn hóa thành 0, họ khóa trên
 * bị cắt; khóa dự trữ đệm trắng vẫn cắt lặng, khóa map có
 * khoảng trắng trong, Password/mustChangePassword/sortKey
 * và []/0/null/false thật giữ nguyên.
 *
 * Vòng 72 S4: chuẩn hóa mới hạ hoa-thường + dấu phân cách
 * ASCII nên khóa bí mật/prototype viết dạng Unicode tương
 * thích (toàn chiều/ô tròn/chữ toán học) hoặc chèn ký tự
 * định dạng vô hình (zero-width/word joiner/gạch mềm) vẫn
 * đi nguyên văn, khóa trùng chỉ khác dạng tương thích/tổ
 * hợp (ｎａｍｅ/name, café NFC/NFD) không bị coi trùng, khóa
 * chứa ký tự định dạng/C1 vô hình bị .NET bind bỏ lặng, và
 * họ bí mật nằm giữa tên khóa (awsSecretAccessKey,
 * userCredentials, authCookieValue, userSession, userJwt,
 * csrf, connectionString, decryptionKey) lọt vì chính sách
 * mới xét tiền tố/hậu tố. Nay chuẩn hóa NFKC + bỏ ký tự
 * định dạng/biến thể, họ bí mật xét chứa trong tên (riêng
 * secretary là chức danh thật), khóa định dạng/C1 ném;
 * Password/mustChangePassword/secretaryName/sortKey/rowKey,
 * khóa map khoảng trắng trong, khóa tiếng Việt và
 * []/0/null/false thật giữ nguyên. (Vòng 73 S4 khôi phục
 * chính sách này: merge web-check vòng 72 lấy nguyên bản
 * sửa lint từ nhánh cũ nên làm rơi NFKC/Cf; bản khôi phục
 * quét mã ký tự trực tiếp, không regex điều khiển.)
 *
 * Vòng 78 S4: thuộc tính accessor (get/set) trong Data gọi
 * getter của caller lúc cắt (đổi giá trị/tác dụng phụ/ném
 * lỗi) thay vì là dữ liệu JSON ổn định — ném TypeError theo
 * descriptor trước khi đọc giá trị; dữ liệu thường/frozen và
 * []/0/null/false thật giữ nguyên.
 *
 * Vòng 79 S4: Proxy giả descriptor dữ liệu trong khi trap
 * get/ownKeys/getPrototypeOf trả giá trị khác ở lần đọc sau
 * (hoặc revoked/trap ném lỗi) — JSON thật không bao giờ là
 * Proxy và helper chỉ chạy phía server BFF Node nên chốt
 * types.isProxy trước mọi trap; plain/frozen, []/0/null/
 * false thật giữ nguyên.
 *
 * Vòng 81 S4: exemption họ password quá rộng — mọi khóa
 * chứa literal "password" đều giữ vì CheckPwd gửi Data
 * {Username, Password} và cờ mustChangePassword thật, nên
 * userPassword/newPassword/passwordHash/dbPassword lồng
 * trong entity/queryParams vẫn đi nguyên văn upstream
 * (phía response bốn client đã cắt họ này trừ cờ exact).
 * Nay chỉ Password/mustChangePassword exact dạng literal
 * (mọi hoa-thường) được giữ, biến thể còn lại bị cắt như
 * khóa bí mật; []/0/null/false thật giữ nguyên.
 *
 * Vòng 87 S4: giá trị chuỗi trong Data mới chốt surrogate
 * lẻ nên điều khiển/Cf/vô hình (NUL, bidi override,
 * zero-width, Mongolian FVS, U+2028/U+2029, braille blank)
 * vẫn đi upstream nguyên văn rồi quay lại hiển thị giả như
 * response đã chốt vòng 83–86. Nay cùng tập giá trị
 * response ném TypeError; tab/xuống dòng/CR, NBSP,
 * ZWNJ/ZWJ, biến thể emoji và []/0/null/false/'' thật giữ.
 */
import { types } from 'node:util';

const ENVELOPE_RESERVED_KEYS = new Set([
  'identitysig',
  'identitynonce',
  'token',
  'tokentype',
  'organizeid',
  'appid',
  'timestamp',
]);

const MAX_STRIP_DEPTH = 64;

// So với khóa đã chuẩn hóa bỏ gạch dưới/gạch nối nên
// __proto__ thành 'proto', __defineGetter__ thành 'definegetter'.
const PROTOTYPE_KEYS = new Set([
  'proto',
  'constructor',
  'prototype',
  'definegetter',
  'definesetter',
  'lookupgetter',
  'lookupsetter',
]);

function normalizeKey(key: string): string {
  // Vòng 70 S4: khoảng trắng/dấu chấm cũng là dấu phân cách
  // biến thể ("access token", "identity.sig", " organize id ")
  // như chính sách quét response vòng 64–68. Vòng 72 S4:
  // NFKC đưa dạng tương thích (toàn chiều/ô tròn/chữ toán
  // học/ligature) và dạng tổ hợp NFD về cùng một khóa, ký
  // tự định dạng vô hình (Cf: zero-width/word joiner/gạch
  // mềm/bidi) và ký tự chọn biến thể bị bỏ như dấu phân cách.
  return foldConfusables(
    key
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\p{Cf}\u{fe00}-\u{fe0f}\u{e0100}-\u{e01ef}_\-\s.]+/gu, ''),
  );
}
// Vòng 74 S4: NFKC không gấp ký tự đồng dạng Cyrillic/Hy Lạp
// (tоken với о Cyrillic, pаssword, cоnstructor, nаme trùng
// name) nên chuẩn hóa gấp các ký tự nhìn giống Latin về Latin;
// khóa tiếng Việt (Latin mở rộng) không bị ảnh hưởng.
const CONFUSABLE_TO_LATIN: Record<string, string> = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u043a': 'k',
  '\u043c': 'm', '\u043d': 'h', '\u0442': 't', '\u0432': 'b',
  '\u0455': 's', '\u0456': 'i', '\u0458': 'j', '\u04bb': 'h',
  '\u0501': 'd', '\u03b1': 'a', '\u03b5': 'e', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p',
  '\u03c4': 't', '\u03c5': 'u', '\u03c7': 'x', '\u03c9': 'w',
  '\u017f': 's', '\u0131': 'i',
};
function foldConfusables(text: string): string {
  return [...text].map((ch) => CONFUSABLE_TO_LATIN[ch] ?? ch).join('');
}
// Vòng 74 S4: dạng gấp riêng cho xét họ bí mật — bỏ dấu tổ
// hợp (tóken, mậtKhẩu -> matkhau) và mọi dấu phân cách còn
// lại (access/token, identity/sig). Không dùng cho trùng
// khóa: khóa map tiếng Việt khác dấu thanh (bàn/bán) là hai
// khóa thật khác nhau.
function foldSecretKey(normalized: string): string {
  // Vòng 76 S4: gấp cả chữ số/@/$ thay chữ (leet t0ken,
  // passw0rd, s3cret, ap1key, c00kie, sess10nId, c0de,
  // organize1d) — dạng gấp cũ giữ nguyên chữ số nên khóa bí
  // mật/điều khiển viết leet lọt mọi chốt vòng 64–75.
  return normalized
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '')
    .replace(/[013457@$]/g, (ch) => LEET_TO_LETTER[ch] ?? ch)
    .replace(/[^\p{L}\p{N}]+/gu, '');
}
const LEET_TO_LETTER: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't',
  '@': 'a', '$': 's',
};
function isAsciiKey(key: string): boolean {
  for (let i = 0; i < key.length; i += 1) {
    if (key.charCodeAt(i) > 0x7f) return false;
  }
  return true;
}

// Vòng 72 S4: họ bí mật xét chứa trong tên khóa đã chuẩn
// hóa, không chỉ tiền tố/hậu tố (awsSecretAccessKey,
// userCredentials, authCookieValue, userSession, userJwt,
// csrf, connectionString, decryptionKey đều lọt trước đây).
// sortKey/rowKey là định danh thật nên không cắt hậu tố key
// nói chung; họ password xét riêng exact ở isStrippedKey.
const SECRET_KEY_SUBSTRINGS = [
  'token',
  'secret',
  'apikey',
  'accesskey',
  'privatekey',
  'masterkey',
  'sshkey',
  'gpgkey',
  'pgpkey',
  'authkey',
  'signingkey',
  'encryptionkey',
  'decryptionkey',
  'cipherkey',
  'authorization',
  'cookie',
  'session',
  'credential',
  'bearer',
  'jwt',
  'csrf',
  'xsrf',
  'connectionstring',
  'passwd',
  // Vòng 74 S4: họ bí mật còn thiếu.
  'passphrase',
  'passcode',
  'totp',
  'matkhau',
  'privkey',
  'mnemonic',
  'seedphrase',
  'verificationcode',
  'authcode',
  'resetcode',
  // Vòng 76 S4: họ bí mật còn thiếu — pwd giữa tên (pwdHash),
  // otp giữa tên (userOtpCode), pin/mfa/2fa/authenticator/
  // hmac, mã khôi phục/dự phòng, câu trả lời bảo mật, chữ ký
  // số/mã bảo mật/khóa bí mật/khóa riêng/mã xác nhận tiếng
  // Việt, license/product/activation key-code, magic/reset
  // link, vé Kerberos, assertion SAML/client.
  'pwd',
  'otpcode',
  'otpvalue',
  'pincode',
  'pinvalue',
  'mfa',
  'twofactor',
  '2fa',
  'authenticator',
  'hmac',
  'recoverycode',
  'backupcode',
  'securityanswer',
  'chukyso',
  'mabaomat',
  'khoabimat',
  'khoarieng',
  'maxacnhan',
  'licensekey',
  'productkey',
  'activationkey',
  'activationcode',
  'invitecode',
  'magiclink',
  'resetlink',
  'kerberosticket',
  'samlassertion',
  'clientassertion',
];

function isStrippedKey(key: string): boolean {
  const normalized = normalizeKey(key);
  const folded = foldSecretKey(normalized);
  if (PROTOTYPE_KEYS.has(folded) || ENVELOPE_RESERVED_KEYS.has(folded)) {
    return true;
  }
  // Vòng 81 S4: chỉ Password exact (CheckPwd thật) và cờ
  // mustChangePassword exact dạng literal mới giữ; biến thể
  // còn lại của họ password (userPassword/newPassword/
  // passwordHash/dbPassword, dạng ngụy trang đồng dạng/dấu
  // tổ hợp/gạch dưới) là bí mật nên cắt như phía response.
  if (folded.includes('password')) {
    const lower = key.toLowerCase();
    if (lower !== 'password' && lower !== 'mustchangepassword') {
      return true;
    }
  }
  // secretary là chức danh thật; phần còn lại sau secretary
  // vẫn xét họ bí mật (secretaryToken vẫn bị cắt).
  const rest = folded.startsWith('secretary')
    ? folded.slice('secretary'.length)
    : folded;
  return (
    // otp chỉ ở biên tên: footprint/hotpot là trường thật.
    folded === 'otp' ||
    folded.startsWith('otp') ||
    folded.endsWith('otp') ||
    // Vòng 76 S4: pin ở cuối tên (userPin/maPin) là mã PIN;
    // pinyin/shippingCode chứa pin giữa từ thường giữ nguyên.
    /pin\d*$/.test(folded) ||
    SECRET_KEY_SUBSTRINGS.some((word) => rest.includes(word))
  );
}

// Vòng 72 web-check: regex khoảng ký tự điều khiển bị lint
// no-control-regex chặn build production; quét mã ký tự trực
// tiếp, không né lint. Vòng 73 S4 khôi phục tập vòng 72 S4:
// điều khiển C0/C1, ký tự định dạng vô hình (Cf) và ký tự
// chọn biến thể — khóa nhìn như trường thật nhưng .NET bind
// không khớp, bỏ lặng thành trường thiếu giả.
function hasControlChar(text: string): boolean {
  if (hasBrokenGrapheme(text)) return true;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      code <= 0x1f ||
      (code >= 0x7f && code <= 0x9f) ||
      // Vòng 85 S4: khóa còn sót vô hình Mn/Lo (U+034F,
      // đệm Hangul/Khmer/Mongolian), dấu phân dòng/đoạn
      // U+2028/U+2029 và noncharacter mà giá trị chuỗi đã
      // chốt vòng 84 — khóa nhìn như trường thật mà
      // caller/.NET bind không khớp thành trường thiếu giả.
      code === 0x034f ||
      code === 0x115f ||
      code === 0x1160 ||
      code === 0x17b4 ||
      code === 0x17b5 ||
      (code >= 0x180b && code <= 0x180d) ||
      code === 0x180f ||
      code === 0x2028 ||
      code === 0x2029 ||
      code === 0x3164 ||
      code === 0xffa0 ||
      (code >= 0xfdd0 && code <= 0xfdef) ||
      code === 0xfffe ||
      code === 0xffff ||
      (code > 0xffff && (code & 0xfffe) === 0xfffe) ||
      // Vòng 86 S4: khóa còn sót khoảng trắng Unicode lạ
      // ở giữa (NBSP/em/ideographic space, Zs khác space
      // thường) và braille blank U+2800 trống hình mà trim
      // hai đầu không bắt — nhìn như khóa map space thường
      // mà caller/.NET bind không khớp thành trường thiếu
      // giả; space thường ở giữa vẫn là khóa map thật.
      (code !== 0x20 && /\p{Zs}/u.test(ch)) ||
      code === 0x2800 ||
      (code >= 0xfe00 && code <= 0xfe0f) ||
      (code >= 0xe0100 && code <= 0xe01ef) ||
      // Vòng 89 S4: khóa chứa mã chưa gán (Cn) hoặc
      // private-use (Co) nhìn như trường thật mà caller/
      // .NET bind không khớp thành trường thiếu giả.
      /[\p{Cn}\p{Co}]/u.test(ch) ||
      /\p{Cf}/u.test(ch)
    ) {
      return true;
    }
  }
  return false;
}

function hasLoneSurrogate(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}

// Vòng 87 S4: cùng tập giá trị chuỗi response bốn client
// chốt vòng 83–87 — điều khiển C0 (trừ tab/xuống dòng/CR
// thật), DEL/C1, vô hình Mn/Lo, U+2028/U+2029, braille
// blank, noncharacter và Cf trừ ZWNJ/ZWJ thật.
// Vòng 90 S4: dãy grapheme hỏng — VS15/VS16 giữ cho trình
// bày emoji nhưng không xét ký tự gốc nên "Kinh\ufe0f" nhìn
// như "Kinh" mà khác chuỗi thật; dấu tổ hợp mồ côi đầu
// chuỗi/sau khoảng trắng không có gốc; modifier màu da và
// keycap U+20E3 sau chữ thường, chỉ báo vùng lẻ/thừa không
// thành cờ, ZWNJ/ZWJ ở biên/sau khoảng trắng/chồng nhau đều
// là dãy hỏng hiển thị/so khớp giả. Tiếng Việt NFD (dấu có
// gốc), emoji thật (VS sau gốc pictographic, keycap số,
// modifier sau gốc emoji, cờ cặp RI, ZWJ/ZWNJ giữa ký tự)
// giữ nguyên.
// Vòng 91 S4: khối Specials còn sót U+FFFC (giữ chỗ đối
// tượng nhúng) và U+FFFD (ký tự thay thế giải mã hỏng) —
// tên/mã chứa chúng là dữ liệu hỏng mã hóa hiển thị �/
// trống hình như chữ thật; dấu tổ hợp mới chốt mồ côi đầu
// chuỗi/sau khoảng trắng nên đặt sau dấu câu/ký hiệu/
// emoji/chỉ báo vùng/modifier/keycap vẫn trôi nổi chấm
// vòng, so khớp lệch lặng. Nay cả hai là dãy hỏng; dấu
// sau gốc chữ/số/dấu chồng (tiếng Việt NFD) giữ nguyên.
// Vòng 92 S4: dấu tổ hợp sau VS15/16 vẫn qua vì VS là Mn
// nên được tính là gốc dấu chồng, và sau dấu bao Me cũng
// trôi nổi không gốc chữ; ZWJ/ZWNJ mới xét biên/khoảng
// trắng nên kề dấu câu/chữ số/ký hiệu, trộn chữ với emoji,
// ZWNJ giữa emoji, ZWJ trước cờ RI/keycap đều vô hình
// thừa; thành phần tóc emoji U+1F9B0–U+1F9B3 đứng một
// mình/không sau ZWJ của gốc người hay VS sau tóc là dãy
// emoji hỏng. Nay các dạng trên là dãy hỏng; tiếng Việt
// NFD chồng dấu, emoji thật (gia đình, cờ cầu vồng/cướp
// biển, người+tóc kể cả modifier, keycap, cờ cặp RI),
// ZWNJ Ba Tư, ZWJ giữa chữ/virama Indic giữ nguyên.
// Vòng 93 S4: tóc sau ZWJ của gốc Modifier_Base không
// phải người (tay/chân/tai/trẻ em/em bé/người già),
// keycap thiếu VS16, dấu tổ hợp Latin trùng trong cùng
// cụm và ZWJ trước đầu lâu/cầu vồng/dấu chuyển giới ngoài
// cờ cướp biển/cầu vồng/chuyển giới đều là dãy hỏng; tóc
// người/đàn ông/đàn bà kể cả modifier, keycap đủ VS16,
// dấu chồng khác nhau (tiếng Việt NFD) và ba cờ trên giữ.
function hasBrokenGrapheme(text: string): boolean {
  const chars = [...text];
  // Vòng 93 S4: dấu đã thấy trong cụm grapheme hiện tại để
  // chốt dấu Latin trùng; ký tự không phải dấu mở cụm mới.
  let clusterMarks = new Set<number>();
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const code = ch.codePointAt(0) ?? 0;
    if (!/\p{M}/u.test(ch)) clusterMarks = new Set<number>();
    const prev = i > 0 ? chars[i - 1] : undefined;
    const prevCode = prev?.codePointAt(0) ?? -1;
    const next = i + 1 < chars.length ? chars[i + 1] : undefined;
    const nextCode = next?.codePointAt(0) ?? -1;
    if (code === 0xfffc || code === 0xfffd) return true;
    // Vòng 92 S4: tóc emoji chỉ hợp lệ ngay sau ZWJ của
    // gốc người (Emoji_Modifier_Base, có thể kèm modifier
    // màu da trước ZWJ); còn lại là thành phần mồ côi.
    if (code >= 0x1f9b0 && code <= 0x1f9b3) {
      // Vòng 93 S4: gốc tóc chỉ là người/đàn ông/đàn bà
      // (modifier màu da tùy chọn trước ZWJ); tay/chân/tai/
      // trẻ em/em bé/người già cũng là Modifier_Base nhưng
      // không có dãy tóc thật.
      let rootCode = i >= 2 ? (chars[i - 2].codePointAt(0) ?? -1) : -1;
      if (rootCode >= 0x1f3fb && rootCode <= 0x1f3ff) {
        rootCode = i >= 3 ? (chars[i - 3].codePointAt(0) ?? -1) : -1;
      }
      if (
        prevCode !== 0x200d ||
        (rootCode !== 0x1f9d1 && rootCode !== 0x1f468 && rootCode !== 0x1f469)
      ) {
        return true;
      }
      continue;
    }
    if (code >= 0x1f1e6 && code <= 0x1f1ff) {
      // Cờ là cặp RI: dãy RI độ dài lẻ để lại một ô chữ giả.
      if (!(prevCode >= 0x1f1e6 && prevCode <= 0x1f1ff)) {
        let run = 0;
        while (
          i + run < chars.length &&
          (chars[i + run].codePointAt(0) ?? 0) >= 0x1f1e6 &&
          (chars[i + run].codePointAt(0) ?? 0) <= 0x1f1ff
        ) {
          run += 1;
        }
        if (run % 2 === 1) return true;
      }
      continue;
    }
    if (code === 0xfe0e || code === 0xfe0f) {
      const keycap =
        code === 0xfe0f &&
        prev !== undefined &&
        /[0-9#*]/.test(prev) &&
        nextCode === 0x20e3;
      if (
        !keycap &&
        // Vòng 98 S4: VS chỉ hợp lệ sau gốc Emoji trình
        // bày chữ (Emoji_Presentation=false: ❤ ☀ © 🏳);
        // gốc đã trình bày emoji (🔥 😀 🏴 🦽, kể cả tóc
        // vòng 92) thêm VS16 là vô hình thừa, VS15 đòi
        // glyph chữ không tồn tại — dãy hỏng nhìn như gốc.
        !(
          prev !== undefined &&
          // Gốc keycap số/#/* cũng là Emoji trình bày chữ
          // nhưng chỉ hợp lệ trong dãy keycap đủ U+20E3.
          !/[0-9#*]/.test(prev) &&
          /\p{Emoji}/u.test(prev) &&
          !/\p{Emoji_Presentation}/u.test(prev)
        )
      ) {
        return true;
      }
      continue;
    }
    if (code >= 0x1f3fb && code <= 0x1f3ff) {
      if (
        !(prev !== undefined && /\p{Emoji_Modifier_Base}/u.test(prev))
      ) {
        return true;
      }
      continue;
    }
    if (code === 0x200c || code === 0x200d) {
      // Vòng 92 S4: ZWNJ chỉ nối chữ/dấu thật (Ba Tư,
      // Indic); ZWJ hoặc nối chữ/dấu thật hoặc nối dãy
      // emoji (gốc pictographic/modifier/VS15/16 trước,
      // pictographic sau — cờ RI/modifier/keycap/VS sau
      // ZWJ không phải dãy thật). Kề dấu câu/chữ số/ký
      // hiệu/khoảng trắng/biên hay trộn chữ với emoji là
      // vô hình thừa.
      const textNeighbor = (c: string | undefined): boolean => {
        if (c === undefined) return false;
        const cCode = c.codePointAt(0) ?? 0;
        return (
          cCode !== 0xfe0e &&
          cCode !== 0xfe0f &&
          !/\p{Me}/u.test(c) &&
          /[\p{L}\p{M}]/u.test(c)
        );
      };
      const emojiPrev =
        prev !== undefined &&
        (/\p{Extended_Pictographic}/u.test(prev) ||
          (prevCode >= 0x1f3fb && prevCode <= 0x1f3ff) ||
          prevCode === 0xfe0e ||
          prevCode === 0xfe0f) &&
        !(prevCode >= 0x1f9b0 && prevCode <= 0x1f9b3);
      const emojiNext =
        next !== undefined && /\p{Extended_Pictographic}/u.test(next);
      // Vòng 93 S4: đầu lâu sau ZWJ chỉ thuộc cờ cướp biển
      // (cờ đen), cầu vồng/dấu chuyển giới sau ZWJ chỉ
      // thuộc cờ cầu vồng/chuyển giới (cờ trắng + VS16);
      // gốc khác là vô hình thừa giữa hai glyph.
      const flagJoined =
        nextCode === 0x2620
          ? prevCode === 0x1f3f4
          : nextCode === 0x1f308 || nextCode === 0x26a7
            ? prevCode === 0xfe0f &&
              i >= 2 &&
              (chars[i - 2].codePointAt(0) ?? -1) === 0x1f3f3
            : true;
      if (!flagJoined) return true;
      // Vòng 97 S4: xe lăn tay/điện và gậy trắng sau ZWJ
      // chỉ thuộc dãy người/đàn ông/đàn bà (modifier màu da
      // tùy chọn trước ZWJ), áo an toàn chỉ thuộc chó
      // nghiệp vụ, ô đen chỉ thuộc mèo/chim đen; gốc khác
      // là vô hình thừa giữa hai glyph như tóc/cờ vòng
      // 92–93. Thành phần đứng một mình và dãy chuẩn giữ.
      let specializedRoot = prevCode;
      if (specializedRoot >= 0x1f3fb && specializedRoot <= 0x1f3ff) {
        specializedRoot =
          i >= 2 ? (chars[i - 2].codePointAt(0) ?? -1) : -1;
      }
      const specializedJoined =
        nextCode === 0x1f9bd ||
        nextCode === 0x1f9bc ||
        nextCode === 0x1f9af
          ? specializedRoot === 0x1f9d1 ||
            specializedRoot === 0x1f468 ||
            specializedRoot === 0x1f469
          : nextCode === 0x1f9ba
            ? prevCode === 0x1f415
            : nextCode === 0x2b1b
              ? prevCode === 0x1f408 || prevCode === 0x1f426
              : true;
      if (!specializedJoined) return true;
      // Vòng 99 S4: lửa/băng dán/tuyết/bong bóng thoại/
      // nổ/xoáy/ô xanh lá/ô nâu sau ZWJ chỉ thuộc dãy
      // chuẩn của chúng (tim cháy/tim băng dán và phượng
      // hoàng, gấu trắng, mắt trong bong bóng, xích vỡ,
      // mặt xoáy, chanh xanh, nấm nâu; gốc tim/mắt/xích
      // kèm VS16 trước ZWJ, vòng 95 chốt thiếu VS16);
      // gốc khác là vô hình thừa giữa hai glyph như tóc/
      // cờ/xe lăn vòng 92–97. Đứng một mình giữ nguyên.
      const componentRoot =
        prevCode === 0xfe0f
          ? i >= 2
            ? (chars[i - 2].codePointAt(0) ?? -1)
            : -1
          : prevCode;
      const componentJoined =
        nextCode === 0x1f525
          ? componentRoot === 0x2764 || componentRoot === 0x1f426
          : nextCode === 0x1fa79
            ? componentRoot === 0x2764
            : nextCode === 0x2744
              ? componentRoot === 0x1f43b
              : nextCode === 0x1f5e8
                ? componentRoot === 0x1f441
                : nextCode === 0x1f4a5
                  ? componentRoot === 0x26d3
                  : nextCode === 0x1f4ab
                    ? componentRoot === 0x1f635
                    : nextCode === 0x1f7e9
                      ? componentRoot === 0x1f34b
                      : nextCode === 0x1f7eb
                        ? componentRoot === 0x1f344
                        : true;
      if (!componentJoined) return true;
      // Vòng 100 S4: thành phần nghề nghiệp sau ZWJ (mũ tốt
      // nghiệp/trường học/lúa/nấu ăn/cờ lê/nhà máy/cặp táp/
      // kính hiển vi/máy tính/mic/bảng màu/tên lửa/xe cứu
      // hỏa, dấu y tế/cân/máy bay) chỉ thuộc dãy người/đàn
      // ông/đàn bà (modifier màu da tùy chọn trước ZWJ, gốc
      // specializedRoot vòng 97); gốc khác là vô hình thừa
      // giữa hai glyph như tóc/cờ/xe lăn vòng 92–99. Đứng
      // một mình giữ nguyên.
      const professionJoined =
        nextCode === 0x1f393 ||
        nextCode === 0x1f3eb ||
        nextCode === 0x1f33e ||
        nextCode === 0x1f373 ||
        nextCode === 0x1f527 ||
        nextCode === 0x1f3ed ||
        nextCode === 0x1f4bc ||
        nextCode === 0x1f52c ||
        nextCode === 0x1f4bb ||
        nextCode === 0x1f3a4 ||
        nextCode === 0x1f3a8 ||
        nextCode === 0x1f680 ||
        nextCode === 0x1f692 ||
        nextCode === 0x2695 ||
        nextCode === 0x2696 ||
        nextCode === 0x2708
          ? specializedRoot === 0x1f9d1 ||
            specializedRoot === 0x1f468 ||
            specializedRoot === 0x1f469
          : true;
      if (!professionJoined) return true;
      // Vòng 95 S4: thành phần emoji trình bày chữ
      // (Emoji_Presentation=false: tim/đầu lâu/dấu chuyển
      // giới/tuyết/sương/xích/mũi tên/mắt/bong bóng/y tế/
      // cân/máy bay/giới tính/cử tạ/bóng/golf/thám tử)
      // kề ZWJ bắt buộc VS16 (modifier màu da thay được)
      // mới thành dãy emoji chuẩn; thiếu VS16 hay VS15
      // trình bày chữ kề ZWJ là dãy hỏng hai glyph như
      // keycap thiếu VS16 vòng 93. Ký hiệu chữ đứng một
      // mình và dãy đủ VS16/modifier giữ nguyên.
      if (code === 0x200d) {
        const textPresentation = (c: string | undefined): boolean =>
          c !== undefined &&
          /\p{Emoji}/u.test(c) &&
          !/\p{Emoji_Presentation}/u.test(c);
        if (textPresentation(prev) || prevCode === 0xfe0e) return true;
        const suffixCode =
          i + 2 < chars.length ? (chars[i + 2].codePointAt(0) ?? -1) : -1;
        if (
          suffixCode === 0xfe0e &&
          next !== undefined &&
          /\p{Extended_Pictographic}/u.test(next)
        ) {
          return true;
        }
        if (
          textPresentation(next) &&
          suffixCode !== 0xfe0f &&
          !(suffixCode >= 0x1f3fb && suffixCode <= 0x1f3ff)
        ) {
          return true;
        }
      }
      const joined =
        code === 0x200c
          ? textNeighbor(prev) && textNeighbor(next)
          : (textNeighbor(prev) && textNeighbor(next)) ||
            (emojiPrev && emojiNext);
      if (!joined) return true;
      continue;
    }
    if (/\p{M}/u.test(ch)) {
      if (code === 0x20e3) {
        // Vòng 93 S4: keycap chuẩn bắt buộc VS16 giữa gốc
        // số/#/* và U+20E3; thiếu VS16 không phải dãy
        // keycap emoji.
        const keycapBase =
          prevCode === 0xfe0f &&
          i >= 2 &&
          /[0-9#*]/.test(chars[i - 2]);
        if (!keycapBase) return true;
      } else if (
        // Vòng 91 S4: gốc dấu phải là chữ/số/dấu chồng thật;
        // sau khoảng trắng/ZWJ/ZWNJ/VS (vòng 90) hay dấu
        // câu/ký hiệu/emoji/RI/modifier/keycap đều mồ côi.
        prev === undefined ||
        prevCode === 0x20e3 ||
        // Vòng 92 S4: VS15/16 là Mn và dấu bao Me không
        // phải gốc chữ/số nên dấu đặt sau chúng vẫn mồ
        // côi; dấu chồng Mn/Mc thật (tiếng Việt NFD,
        // Devanagari) giữ nguyên.
        prevCode === 0xfe0e ||
        prevCode === 0xfe0f ||
        (prev !== undefined && /\p{Me}/u.test(prev)) ||
        !/[\p{L}\p{M}\p{N}]/u.test(prev)
      ) {
        return true;
      } else {
        // Vòng 93 S4: cùng một dấu tổ hợp Latin hai lần
        // trong một cụm chồng hai lớp một dấu, nhìn như
        // một dấu mà khác chuỗi thật; dấu chồng khác nhau
        // (tiếng Việt NFD) và dấu ngoài khối Latin giữ.
        const latinMark =
          (code >= 0x0300 && code <= 0x036f) ||
          (code >= 0x1ab0 && code <= 0x1aff) ||
          (code >= 0x1dc0 && code <= 0x1dff) ||
          (code >= 0x20d0 && code <= 0x20ff) ||
          (code >= 0xfe20 && code <= 0xfe2f);
        if (latinMark && clusterMarks.has(code)) return true;
        clusterMarks.add(code);
      }
    }
  }
  return false;
}
function hasUnsafeValueText(text: string): boolean {
  if (hasBrokenGrapheme(text)) return true;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      (code <= 0x1f && code !== 0x09 && code !== 0x0a && code !== 0x0d) ||
      (code >= 0x7f && code <= 0x9f) ||
      code === 0x034f ||
      code === 0x115f ||
      code === 0x1160 ||
      code === 0x17b4 ||
      code === 0x17b5 ||
      (code >= 0x180b && code <= 0x180d) ||
      code === 0x180f ||
      code === 0x2028 ||
      code === 0x2029 ||
      code === 0x2800 ||
      code === 0x3164 ||
      code === 0xffa0 ||
      (code >= 0xfdd0 && code <= 0xfdef) ||
      code === 0xfffe ||
      code === 0xffff ||
      (code > 0xffff && (code & 0xfffe) === 0xfffe) ||
      // Vòng 88 S4: VS1–VS14 U+FE00–U+FE0D và VS17–VS256
      // U+E0100–U+E01EF vô hình trong giá trị (khóa đã
      // chốt vòng 72–73) — tên/mã nhìn giống hệt mà khác
      // chuỗi thật; VS15/VS16 trình bày thật giữ nguyên.
      (code >= 0xfe00 && code <= 0xfe0d) ||
      (code >= 0xe0100 && code <= 0xe01ef) ||
      // Vòng 89 S4: mã chưa gán (Cn, gồm default-ignorable
      // chưa gán U+E0002–U+E001F/U+E0080–U+E00FF/
      // U+E01F0–U+E0FFF) và private-use (Co) trong giá trị
      // không có glyph chuẩn, trống/ô vuông tùy font — tên/
      // mã nhìn giống hệt mà khác chuỗi thật.
      /[\p{Cn}\p{Co}]/u.test(ch) ||
      (code !== 0x200c && code !== 0x200d && /\p{Cf}/u.test(ch))
    ) {
      return true;
    }
  }
  return false;
}

// Vòng 78 S4: thuộc tính accessor không phải dữ liệu JSON;
// đọc qua entries gọi getter của caller (đổi giá trị/tác
// dụng phụ/ném lỗi) nên chốt theo descriptor trước khi đọc.
function hasAccessorProperty(value: object): boolean {
  return Object.values(Object.getOwnPropertyDescriptors(value)).some(
    (descriptor) =>
      descriptor.get !== undefined || descriptor.set !== undefined,
  );
}

function stripValue(
  value: unknown,
  depth: number,
  seen: WeakMap<object, unknown>,
): unknown {
  // Hàm/symbol/BigInt/số không hữu hạn không phải giá trị JSON:
  // hàm `toJSON` còn tái chèn khóa dự trữ lúc JSON.stringify,
  // NaN/Infinity thành null giả — ném lỗi rõ thay vì gửi mờ.
  if (
    typeof value === 'function' ||
    typeof value === 'symbol' ||
    typeof value === 'bigint' ||
    (typeof value === 'number' &&
      (!Number.isFinite(value) ||
        // Vòng 70 S4: nguyên vượt safe-integer đã mất chính
        // xác thành mã giả trước khi serialize upstream.
        (Number.isInteger(value) && !Number.isSafeInteger(value))))
  ) {
    throw new TypeError(
      'Dữ liệu gửi đi chứa giá trị không phải JSON (hàm/symbol/BigInt/số không hữu hạn)',
    );
  }
  // -0 serialize thành 0 phía upstream nhưng khác 0 thật khi
  // so Object.is ở BFF — chuẩn hóa như int-param vòng 69.
  if (typeof value === 'number') return value === 0 ? 0 : value;
  // Surrogate lẻ không phải văn bản Unicode hợp lệ: upstream
  // thay bằng ký tự thay thế giả hoặc lỗi mờ thay vì lỗi rõ.
  if (typeof value === 'string' && hasLoneSurrogate(value)) {
    throw new TypeError('Dữ liệu gửi đi chứa chuỗi surrogate lẻ');
  }
  // Vòng 87 S4: giá trị điều khiển/Cf/vô hình không đi
  // upstream thành chữ giả khi quay lại hiển thị.
  if (typeof value === 'string' && hasUnsafeValueText(value)) {
    throw new TypeError(
      'Dữ liệu gửi đi chứa chuỗi điều khiển/bidi/vô hình',
    );
  }
  // Vòng 79 S4: Proxy giả descriptor dữ liệu/đối tượng thuần
  // rồi trap get trả giá trị khác lúc entries sao chép, hoặc
  // revoked/trap ném lỗi lạ — chốt isProxy trước mọi trap.
  if (value && typeof value === 'object' && types.isProxy(value)) {
    throw new TypeError('Dữ liệu gửi đi chứa Proxy');
  }
  if (Array.isArray(value)) {
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    if (depth > MAX_STRIP_DEPTH) return [];
    if (hasAccessorProperty(value)) {
      throw new TypeError('Dữ liệu gửi đi chứa thuộc tính accessor');
    }
    // Mảng thưa: lỗ thành undefined rồi JSON thành null giả;
    // thuộc tính lạ/symbol trên mảng bị bỏ lặng thành thiếu giả.
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new TypeError('Dữ liệu gửi đi chứa khóa symbol trên mảng');
    }
    let indexCount = 0;
    for (const name of Object.getOwnPropertyNames(value)) {
      if (name === 'length') continue;
      const idx = Number(name);
      if (!Number.isSafeInteger(idx) || idx < 0 || idx >= value.length || String(idx) !== name) {
        throw new TypeError('Dữ liệu gửi đi chứa thuộc tính lạ trên mảng');
      }
      indexCount += 1;
    }
    // Vòng 74 S4: mảng thưa chốt theo đếm chỉ số thật trước
    // khi lặp phần tử, không phụ thuộc vị trí lỗ đầu tiên.
    if (indexCount !== value.length) {
      throw new TypeError('Dữ liệu gửi đi chứa mảng thưa có lỗ');
    }
    const out: unknown[] = [];
    seen.set(value, out);
    for (let i = 0; i < value.length; i += 1) {
      if (!(i in value)) {
        throw new TypeError('Dữ liệu gửi đi chứa mảng thưa có lỗ');
      }
      out.push(stripValue(value[i], depth + 1, seen));
    }
    return out;
  }
  if (value && typeof value === 'object') {
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    // Chỉ plain object mới là dữ liệu JSON; Date/Map/Set/class
    // qua Object.entries thành {} rỗng giả nên từ chối tường minh.
    const proto: unknown = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      throw new TypeError(
        'Dữ liệu gửi đi chứa đối tượng không phải đối tượng thuần (Date/Map/Set/lớp)',
      );
    }
    if (depth > MAX_STRIP_DEPTH) return {};
    if (hasAccessorProperty(value)) {
      throw new TypeError('Dữ liệu gửi đi chứa thuộc tính accessor');
    }
    // Khóa symbol/không liệt kê bị Object.entries/JSON bỏ lặng
    // thành dữ liệu thiếu giả — từ chối tường minh.
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new TypeError('Dữ liệu gửi đi chứa khóa symbol');
    }
    const entries = Object.entries(value as Record<string, unknown>);
    if (Object.getOwnPropertyNames(value).length !== entries.length) {
      throw new TypeError('Dữ liệu gửi đi chứa khóa không liệt kê');
    }
    const out: Record<string, unknown> = {};
    seen.set(value, out);
    const seenKeys = new Set<string>();
    // Vòng 76 S4: trùng gấp dấu/leet ({total, tótal/t0tal})
    // mơ hồ như trùng chuẩn hóa; bàn/bán tiếng Việt thật giữ.
    const seenFolded = new Map<string, string>();
    for (const [k, v] of entries) {
      if (isStrippedKey(k)) continue;
      // Khóa đệm trắng/rỗng/ký tự điều khiển bị .NET bind bỏ
      // lặng thành trường thiếu giả; khóa map có khoảng trắng
      // trong (không đệm hai đầu) vẫn là khóa thật.
      if (
        k.length === 0 ||
        k !== k.trim() ||
        hasControlChar(k) ||
        hasLoneSurrogate(k)
      ) {
        throw new TypeError(
          'Dữ liệu gửi đi chứa khóa đệm trắng/rỗng/ký tự điều khiển/surrogate lẻ',
        );
      }
      // .NET bind không phân biệt hoa-thường: {Name,name} mơ hồ,
      // khóa sau thắng lặng thành giá trị giả. Vòng 71: trùng
      // sau chuẩn hóa dấu phân cách ({user_name,userName})
      // cũng mơ hồ như chính sách cắt khóa dự trữ.
      const folded = normalizeKey(k);
      if (seenKeys.has(folded)) {
        throw new TypeError(
          'Dữ liệu gửi đi chứa khóa trùng khác hoa-thường/dấu phân cách',
        );
      }
      seenKeys.add(folded);
      const secretFolded = foldSecretKey(folded);
      const firstFolded = seenFolded.get(secretFolded);
      if (firstFolded === undefined) {
        seenFolded.set(secretFolded, k);
      } else if (
        normalizeKey(firstFolded) !== folded &&
        (isAsciiKey(firstFolded) || isAsciiKey(k))
      ) {
        throw new TypeError(
          'Dữ liệu gửi đi chứa khóa trùng gấp dấu/leet',
        );
      }
      out[k] = stripValue(v, depth + 1, seen);
    }
    return out;
  }
  return value;
}

export function stripEnvelopeKeys<T>(data: T): T {
  return stripValue(data, 0, new WeakMap()) as T;
}
