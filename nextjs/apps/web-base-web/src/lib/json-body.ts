/**
 * Vòng 47 S4: đọc body JSON có trần byte cho mọi đường POST
 * của cổng (login, đổi mật khẩu, /api/base).
 *
 * Trước đây cả ba đường đều `await req.json()` không trần:
 * Next route handler không tự kẹp kích thước body như server
 * action (mặc định 1MB), nên một request JSON hàng trăm MB bị
 * đệm + parse nguyên khối trong tiến trình cổng — VM vận hành
 * 8GB dùng chung SQL/Redis/API, một request chưa xác thực tới
 * /api/auth/login đủ ép bộ nhớ của mọi dịch vụ. Chuỗi username/
 * mật khẩu khổng lồ còn đi thẳng lên CheckPwd upstream vì
 * schema login không có max. Kiểm Origin CSRF ở middleware
 * không chặn đường này: client không phải browser tự khai
 * Origin khớp Host là qua cổng CSRF, và login vốn không cần
 * phiên — trần byte là chốt duy nhất ở lớp này.
 *
 * Trần chọn theo payload thật của giao diện:
 * - AUTH 16KiB: login/đổi mật khẩu chỉ hai chuỗi ngắn; 16KiB
 *   vẫn dư hàng nghìn ký tự cho mật khẩu dài bất thường.
 * - BASE 1MiB: biểu mẫu danh mục vài KB, danh sách ủy quyền/
 *   vai trò bị sanitize kẹp mảng 1000 phần tử (base-actions)
 *   nên payload hợp lệ lớn nhất cũng chỉ vài chục KB; 1MiB
 *   khớp mặc định server action của Next, dư một bậc độ lớn.
 *
 * Hợp đồng fail-closed:
 * - Content-Length khai vượt trần -> too-large ngay, không đọc
 *   stream; Content-Length có mặt mà không phải số nguyên thập
 *   phân -> invalid (header hỏng, không đoán).
 * - Content-Length khai nhỏ hơn thật/chunked không khai: đếm
 *   byte theo stream, vượt trần giữa chừng là hủy nguồn
 *   (reader.cancel) và trả too-large — bộ nhớ đệm không bao
 *   giờ vượt trần + một chunk.
 * - Body vắng/rỗng, UTF-8 hỏng (TextDecoder fatal), JSON hỏng
 *   -> invalid, caller giữ nguyên thông điệp 400 cũ.
 * Caller trả 413 tường minh cho too-large, không echo kích
 * thước client khai vào response.
 *
 * Vòng 69 S4: trần NaN/Infinity làm mọi so sánh vượt trần
 * thành false — mất trần hoàn toàn (fail-open); Content-Length
 * khai lệch số byte thật vẫn qua khi dưới trần; JSON.parse
 * nuốt khóa trùng lặng (khóa sau thắng, kể cả dạng escape
 * \u0054oken trùng Token), số 1e999 thành Infinity rồi
 * serialize tiếp thành null giả, nguyên vượt safe-integer
 * mất chính xác thành mã giả, lồng hàng nghìn cấp và
 * surrogate lẻ đi nguyên văn, chunk không phải Uint8Array
 * làm tổng byte NaN rồi ném RangeError khó hiểu, chunk rỗng
 * vô hạn quay vòng không bao giờ chạm trần. Nay trần phải
 * là nguyên dương hữu hạn (sai là lỗi lập trình, ném
 * TypeError), Content-Length phải khớp đúng số byte đọc
 * được, và văn bản JSON qua bộ quét fail-closed: khóa trùng
 * sau giải escape, số không hữu hạn/nguyên vượt
 * safe-integer, lồng quá 64 cấp, surrogate lẻ đều invalid;
 * chunk sai kiểu hoặc quá 1024 chunk rỗng liên tiếp cũng
 * invalid và hủy nguồn. []/0/null thật, khóa giống nhau ở
 * object anh em và cặp surrogate thật giữ nguyên.
 *
 * Vòng 70 S4: khóa trùng khác hoa-thường ({"Name":..,
 * "name":..}) mơ hồ khi .NET bind không phân biệt hoa-thường
 * (schema BFF đọc một khóa, upstream đọc khóa kia) nên invalid
 * như trùng exact; số thập phân tràn dưới (1e-999) thành 0
 * giả cũng invalid, 0 thật giữ nguyên. Bộ quét xuất thêm
 * hasDuplicateJsonKeys cho đường response upstream chưa quét
 * (base-api postBase từng res.json nuốt khóa trùng exact):
 * đường đó chỉ chốt trùng exact vì hai biến thể hoa-thường
 * cùng tồn tại hợp lệ ở response operator (userId/UserId),
 * và không áp trần số/sâu của body vào payload upstream.
 *
 * Vòng 71 S4: số thập phân mất chính xác nhưng không tràn
 * dưới/trên (0.12345678901234567890, 2.5e-324 làm tròn thành
 * số subnormal nhỏ nhất) vẫn thành giá trị giả — residual
 * vòng 70; khóa trùng sau chuẩn hóa dấu phân cách
 * ({"user_name":..,"userName":..}) chưa invalid như trùng
 * hoa-thường; -0 trả nguyên khác 0 thật; Content-Length đệm
 * NBSP được trim() nhận lặng. Nay số body phải khớp dạng
 * thập phân ngắn nhất round-trip của giá trị double (so
 * canonical bỏ số 0 thừa/dạng mũ nên 1.50/1e2/15e-1/5e-324
 * thật vẫn qua), khóa trùng chuẩn hóa invalid, -0 chuẩn hóa
 * thành 0, Content-Length chỉ đệm space/tab. Đường response
 * upstream (duplicate-only) không áp luật số/trùng chuẩn hóa
 * của body như hợp đồng vòng 70.
 *
 * Vòng 72 S4: khóa body đệm trắng/rỗng/điều khiển/ký tự
 * định dạng vô hình vẫn qua (schema đọc không khớp thành
 * trường thiếu giả) và khóa trùng dạng tương thích/tổ hợp
 * Unicode (ｎａｍｅ/name, café NFC/NFD) chưa invalid như
 * trùng chuẩn hóa; chunk giữ tham chiếu tới lúc ghép nên
 * producer sửa byte sau khi đọc đổi được nội dung đã qua
 * trần, chunk giả {byteLength:0} được tính là chunk rỗng,
 * và trần chunk rỗng chỉ tính liên tiếp nên chèn byte thật
 * giữa chừng quay vòng không chạm trần. Nay khóa body xét
 * dạng như envelope-strip và trùng theo NFKC, chunk được
 * sao chụp ngay khi nhận (độ dài nội bộ thật, không theo
 * byteLength khai), chunk sai kiểu invalid kể cả
 * byteLength 0, trần chunk rỗng tính tổng tích lũy. Đường
 * response upstream duplicate-only không đổi hợp đồng.
 */

export const AUTH_JSON_MAX_BYTES = 16 * 1024;
export const BASE_JSON_MAX_BYTES = 1024 * 1024;

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'too-large' | 'invalid' };

const MAX_JSON_DEPTH = 64;
const MAX_EMPTY_CHUNKS = 1024;

/**
 * Quét văn bản JSON đã parse được để chốt các dạng JSON.parse
 * nuốt lặng: khóa trùng trong cùng object (sau giải escape),
 * số không hữu hạn/nguyên vượt safe-integer, lồng quá sâu,
 * surrogate lẻ. Trả false là invalid.
 */
/**
 * Dạng canonical của một số thập phân JSON/String(double):
 * dấu + dãy chữ số bỏ 0 đầu/cuối + số mũ thập phân, nên
 * 1.50, 15e-1 và 1.5 cùng canonical, còn số mất chính xác
 * khi vào double (0.12345678901234567890) thì không khớp
 * canonical của String(Number(...)) ngắn nhất round-trip.
 * Trả null khi không đúng dạng số (không xảy ra với đầu vào
 * đã qua regex số JSON hoặc String(double hữu hạn)).
 */
function canonicalDecimal(text: string): string | null {
  const m = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(text);
  if (!m) return null;
  const frac = m[3] ?? '';
  let digits = (m[2] + frac).replace(/^0+/, '');
  if (digits === '') return '0';
  let exponent = (m[4] ? Number(m[4]) : 0) - frac.length;
  const trimmed = digits.replace(/0+$/, '');
  exponent += digits.length - trimmed.length;
  digits = trimmed;
  return `${m[1]}${digits}e${exponent}`;
}

type ScanMode = 'body' | 'duplicate-only' | 'upstream';
// Mã số thay chuỗi để không thêm chuỗi ASCII hiển thị mới.
const SCAN_OK = 0;
const SCAN_INVALID = 1;
const SCAN_DUPLICATE = 2;
type ScanResult = typeof SCAN_OK | typeof SCAN_INVALID | typeof SCAN_DUPLICATE;

// Vòng 73 S4: quét mã ký tự trực tiếp thay regex khoảng
// điều khiển (lint no-control-regex chặn build, như
// envelope-strip vòng 72 web-check); tập giữ nguyên vòng
// 72 S4: C0/C1, Cf và ký tự chọn biến thể.
function hasInvisibleOrControlKey(key: string): boolean {
  if (hasBrokenGrapheme(key)) return true;
  for (const ch of key) {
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

// Vòng 74 S4: gấp ký tự đồng dạng Cyrillic/Hy Lạp về Latin
// cho trùng khóa body ({nаme,name} với а Cyrillic); khóa
// tiếng Việt khác dấu thanh (bàn/bán) vẫn là hai khóa thật.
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

// Vòng 76 S4: dạng gấp dấu/leet của khóa body đã chuẩn hóa
// ({total, tótal/t0tal} hai tổng mơ hồ) như quét response
// bốn client; chỉ chốt khi một phía ASCII gốc vì bàn/bán là
// hai khóa map tiếng Việt thật.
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
function foldDiacriticLeet(normalized: string): string {
  return normalized
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '')
    .replace(/[013457@$]/g, (ch) => LEET_TO_LETTER[ch] ?? ch)
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

// Vòng 87 S4: giá trị chuỗi body vào mới chốt surrogate lẻ
// nên điều khiển/Cf/vô hình (NUL, bidi override,
// zero-width, Mongolian FVS, U+2028/U+2029, braille blank)
// vẫn qua readJsonBody tới route/upstream thành chữ giả
// như response đã chốt vòng 83–87. Cùng tập giá trị đó là
// invalid ở mode body; tab/xuống dòng/CR, NBSP, ZWNJ/ZWJ,
// biến thể emoji và []/0/null/false/'' thật giữ nguyên.
// Mode upstream/duplicate-only giữ hợp đồng cũ (schema
// response chốt sau parse).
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
function hasUnsafeBodyValueText(text: string): boolean {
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

function scanJsonText(text: string, mode: ScanMode): ScanResult {
  let i = 0;
  const skipWs = () => {
    while (i < text.length && ' \t\n\r'.includes(text[i])) i += 1;
  };
  const parseString = (): string | null => {
    // text[i] === '"'
    i += 1;
    let out = '';
    while (i < text.length) {
      const ch = text[i];
      if (ch === '"') {
        i += 1;
        return out;
      }
      if (ch === '\\') {
        const esc = text[i + 1];
        if (esc === 'u') {
          const hex = text.slice(i + 2, i + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) return null;
          const code = parseInt(hex, 16);
          i += 6;
          if (code >= 0xd800 && code <= 0xdbff) {
            if (mode === 'duplicate-only') {
              out += String.fromCharCode(code);
              continue;
            }
            // Surrogate cao phải đi cặp escape surrogate thấp ngay sau.
            if (text[i] !== '\\' || text[i + 1] !== 'u') return null;
            const hex2 = text.slice(i + 2, i + 6);
            if (!/^[0-9a-fA-F]{4}$/.test(hex2)) return null;
            const code2 = parseInt(hex2, 16);
            if (code2 < 0xdc00 || code2 > 0xdfff) return null;
            out += String.fromCharCode(code, code2);
            i += 6;
          } else if (code >= 0xdc00 && code <= 0xdfff) {
            if (mode !== 'duplicate-only') return null;
            out += String.fromCharCode(code);
          } else {
            out += String.fromCharCode(code);
          }
          continue;
        }
        const simple: Record<string, string> = {
          '"': '"',
          '\\': '\\',
          '/': '/',
          b: '\b',
          f: '\f',
          n: '\n',
          r: '\r',
          t: '\t',
        };
        if (!(esc in simple)) return null;
        out += simple[esc];
        i += 2;
        continue;
      }
      const code = ch.charCodeAt(0);
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = text.charCodeAt(i + 1);
        if (!(next >= 0xdc00 && next <= 0xdfff)) {
          if (mode !== 'duplicate-only') return null;
          out += ch;
          i += 1;
          continue;
        }
        out += ch + text[i + 1];
        i += 2;
        continue;
      }
      if (code >= 0xdc00 && code <= 0xdfff && mode !== 'duplicate-only') return null;
      out += ch;
      i += 1;
    }
    return null;
  };
  const parseValue = (depth: number): ScanResult => {
    skipWs();
    const ch = text[i];
    if (ch === '{') {
      if (depth > (mode === 'body' ? MAX_JSON_DEPTH : 512)) return SCAN_INVALID;
      i += 1;
      const keys = new Set<string>();
      const foldedKeys = new Map<string, { key: string; folded: string }>();
      skipWs();
      if (text[i] === '}') {
        i += 1;
        return SCAN_OK;
      }
      for (;;) {
        skipWs();
        if (text[i] !== '"') return SCAN_INVALID;
        const key = parseString();
        if (key === null) return SCAN_INVALID;
        // Vòng 72 S4: khóa body đệm trắng/rỗng/điều khiển/ký
        // tự định dạng vô hình bị schema/.NET bỏ lặng thành
        // trường thiếu giả — invalid như envelope-strip.
        // Khóa map khoảng trắng trong vẫn là khóa thật.
        if (
          mode === 'body' &&
          (key.length === 0 ||
            key !== key.trim() ||
            hasInvisibleOrControlKey(key))
        ) {
          return SCAN_INVALID;
        }
        // Body vào: trùng khác hoa-thường cũng mơ hồ khi .NET
        // bind; vòng 71 trùng sau chuẩn hóa dấu phân cách
        // ({user_name,userName}) cũng invalid; vòng 72 trùng
        // dạng tương thích/tổ hợp Unicode (NFKC) và chèn ký
        // tự định dạng cũng invalid. Response upstream: chỉ
        // trùng exact (hai biến thể hoa-thường hợp lệ ở
        // operator).
        const folded =
          mode === 'body'
            ? foldConfusables(
                key
                  .normalize('NFKC')
                  .toLowerCase()
                  .replace(
                    /[\p{Cf}\u{fe00}-\u{fe0f}\u{e0100}-\u{e01ef}_\-\s.]+/gu,
                    '',
                  ),
              )
            : key;
        if (keys.has(folded)) return SCAN_DUPLICATE;
        keys.add(folded);
        if (mode === 'body') {
          const secretFolded = foldDiacriticLeet(folded);
          const first = foldedKeys.get(secretFolded);
          if (first === undefined) {
            foldedKeys.set(secretFolded, { key, folded });
          } else if (
            first.folded !== folded &&
            (isAsciiKey(first.key) || isAsciiKey(key))
          ) {
            return SCAN_DUPLICATE;
          }
        }
        skipWs();
        if (text[i] !== ':') return SCAN_INVALID;
        i += 1;
        const nested = parseValue(depth + 1);
        if (nested !== SCAN_OK) return nested;
        skipWs();
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        if (text[i] === '}') {
          i += 1;
          return SCAN_OK;
        }
        return SCAN_INVALID;
      }
    }
    if (ch === '[') {
      if (depth > (mode === 'body' ? MAX_JSON_DEPTH : 512)) return SCAN_INVALID;
      i += 1;
      skipWs();
      if (text[i] === ']') {
        i += 1;
        return SCAN_OK;
      }
      for (;;) {
        const nested = parseValue(depth + 1);
        if (nested !== SCAN_OK) return nested;
        skipWs();
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        if (text[i] === ']') {
          i += 1;
          return SCAN_OK;
        }
        return SCAN_INVALID;
      }
    }
    if (ch === '"') {
      const str = parseString();
      if (str === null) return SCAN_INVALID;
      // Vòng 87 S4: giá trị chuỗi điều khiển/Cf/vô hình ở
      // body vào là invalid như khóa vòng 72–86.
      if (mode === 'body' && hasUnsafeBodyValueText(str)) {
        return SCAN_INVALID;
      }
      return SCAN_OK;
    }
    if (text.startsWith('true', i)) {
      i += 4;
      return SCAN_OK;
    }
    if (text.startsWith('false', i)) {
      i += 5;
      return SCAN_OK;
    }
    if (text.startsWith('null', i)) {
      i += 4;
      return SCAN_OK;
    }
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i));
    if (!m) return SCAN_INVALID;
    if (mode === 'body') {
      const n = Number(m[0]);
      if (!Number.isFinite(n)) return SCAN_INVALID;
      if (Number.isInteger(n) && !Number.isSafeInteger(n)) return SCAN_INVALID;
      // Tràn dưới: phần định trị khác 0 mà kết quả 0 là 0 giả
      // (1e-999); 0 thật và số nhỏ còn biểu diễn được giữ nguyên.
      const mantissa = m[0].split(/[eE]/)[0];
      if (n === 0 && /[1-9]/.test(mantissa)) return SCAN_INVALID;
      // Mất chính xác thập phân: văn bản số không khớp dạng
      // ngắn nhất round-trip của double là giá trị giả
      // (0.12345678901234567890, 2.5e-324); 1.50/1e2/5e-324
      // khớp canonical nên giữ nguyên.
      if (canonicalDecimal(m[0]) !== canonicalDecimal(String(n))) {
        return SCAN_INVALID;
      }
    } else if (mode === 'upstream') {
      // Vòng 74 S4: số nguyên văn bản bị parse làm tròn
      // (9007199254740993 -> 9007199254740992) thành nguyên
      // an toàn giả nên schema hậu kiểm không thấy; số không
      // hữu hạn (1e999) và tràn dưới (1e-999 -> 0 giả) cũng
      // chốt tại văn bản. Số thập phân không nguyên của
      // decimal .NET giữ hợp đồng cũ, schema typed chốt sau.
      const n = Number(m[0]);
      if (!Number.isFinite(n)) return SCAN_INVALID;
      const mantissa = m[0].split(/[eE]/)[0];
      if (n === 0 && /[1-9]/.test(mantissa)) return SCAN_INVALID;
      if (
        Number.isInteger(n) &&
        canonicalDecimal(m[0]) !== canonicalDecimal(String(n))
      ) {
        return SCAN_INVALID;
      }
    }
    i += m[0].length;
    return SCAN_OK;
  };
  const result = parseValue(1);
  if (result !== SCAN_OK) return result;
  skipWs();
  return i === text.length ? SCAN_OK : SCAN_INVALID;
}

/**
 * Vòng 70 S4: văn bản JSON upstream có khóa trùng exact trong
 * cùng object (sau giải escape) hoặc không quét được tới cùng
 * (lồng quá 512 cấp/văn bản hỏng) — fail-closed cho đường
 * response từng res.json nuốt lặng khóa sau thắng. Không áp
 * luật số/sâu/surrogate của body vào payload upstream; các
 * luật đó vẫn do schema typed chốt sau parse.
 */
export function hasDuplicateJsonKeys(text: string): boolean {
  return scanJsonText(text, 'duplicate-only') !== SCAN_OK;
}

/**
 * Vòng 74 S4: quét văn bản JSON upstream cho postBase —
 * trùng khóa exact như hasDuplicateJsonKeys cộng số nguyên
 * mất chính xác khi parse, số không hữu hạn/tràn dưới và
 * surrogate lẻ (các dạng schema hậu kiểm không còn thấy vì
 * giá trị đã bị làm tròn/thay thế). Trùng chỉ khác hoa-thường
 * (userId/UserId operator) và số thập phân decimal .NET
 * không nguyên giữ hợp đồng cũ.
 */
export function hasUnsafeUpstreamJsonText(text: string): boolean {
  return scanJsonText(text, 'upstream') !== SCAN_OK;
}

export async function readJsonBody(
  req: { headers: Headers; body: ReadableStream<Uint8Array> | null },
  maxBytes: number,
): Promise<JsonBodyResult> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    throw new TypeError('Trần byte body JSON phải là nguyên dương hữu hạn');
  }
  const declared = req.headers.get('content-length');
  let declaredBytes: number | null = null;
  if (declared !== null) {
    // Chỉ đệm space/tab của HTTP được gỡ; đệm NBSP/Unicode
    // là header hỏng, trim() nhận lặng là fail-open.
    const text = declared.replace(/^[ \t]+|[ \t]+$/g, '');
    if (!/^\d+$/.test(text)) return { ok: false, reason: 'invalid' };
    declaredBytes = Number(text);
    if (declaredBytes > maxBytes) return { ok: false, reason: 'too-large' };
  }
  if (!req.body) return { ok: false, reason: 'invalid' };

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let emptyChunks = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) {
        emptyChunks += 1;
        if (emptyChunks > MAX_EMPTY_CHUNKS) {
          await reader.cancel().catch(() => undefined);
          return { ok: false, reason: 'invalid' };
        }
        continue;
      }
      // Chunk sai kiểu invalid kể cả khai byteLength 0.
      if (!(value instanceof Uint8Array)) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: 'invalid' };
      }
      // Sao chụp ngay khi nhận: producer sửa byte/đổi độ dài
      // buffer gốc sau khi đọc không đổi được nội dung và
      // tổng đã qua trần; độ dài lấy theo bản sao nội bộ,
      // không theo byteLength có thể bị ghi đè trên chunk.
      const chunk = new Uint8Array(value);
      if (chunk.byteLength === 0) {
        // Trần chunk rỗng tính tổng tích lũy, không đặt lại
        // khi có byte thật chèn giữa (quay vòng vô hạn).
        emptyChunks += 1;
        if (emptyChunks > MAX_EMPTY_CHUNKS) {
          await reader.cancel().catch(() => undefined);
          return { ok: false, reason: 'invalid' };
        }
        continue;
      }
      total += chunk.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: 'too-large' };
      }
      chunks.push(chunk);
    }
  } catch {
    return { ok: false, reason: 'invalid' };
  } finally {
    reader.releaseLock();
  }
  if (total === 0) return { ok: false, reason: 'invalid' };
  if (declaredBytes !== null && total !== declaredBytes) {
    return { ok: false, reason: 'invalid' };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  let value: unknown;
  try {
    // -0 chuẩn hóa thành 0 thật như int-param/envelope-strip.
    value = JSON.parse(text, (_key, parsed: unknown) =>
      typeof parsed === 'number' && parsed === 0 ? 0 : parsed,
    ) as unknown;
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (scanJsonText(text, 'body') !== SCAN_OK) return { ok: false, reason: 'invalid' };
  return { ok: true, value };
}
