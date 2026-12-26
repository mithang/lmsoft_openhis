import { isBadKeyText } from './alias-guard';
import { formatViDateDisplay, parseViDateToIso } from './culture';

/**
 * dot-2678 (review124 slice6, X-23 cột audit hiển thị): hiển thị
 * audit dùng chung cho 5 bề mặt chuyên biệt ngoài BaseCrudClient
 * (Role/ModuleButton/OrganizeLookup/Consult/ProjectMx). Trước đây
 * mỗi nơi một kiểu: mã audit rỗng hiện trắng (Role/ModuleButton),
 * ngày cắt tiền tố thô `slice(0, 10)` hiện cả 2026-02-30 không tồn
 * tại (ModuleButton/OrganizeLookup), thời gian tạo ISO thô
 * (Consult/ProjectMx) khác BaseCrud dd/MM/yyyy HH:mm:ss.
 * Senior tự approve: mã rỗng/trắng/sai kiểu -> '—' như BaseCrud;
 * ngày qua culture fail-closed (ngày thật mới hiện dd/MM/yyyy,
 * hỏng -> '—', tiền lệ Role dot-2539, formatter gốc "date" Y-m-d);
 * thời gian giữ giờ dd/MM/yyyy HH:mm:ss như BaseCrud, nửa đêm
 * hoặc không có giờ -> chỉ ngày. Chỉ hiển thị, không đổi payload/
 * nhãn/thứ tự cột/nghiệp vụ.
 *
 * dot-2690 (review126 slice6, X-23 residual): ISO kèm múi giờ
 * (Z/+07:00, dạng DateTimeOffset/JSON API ngoài Newtonsoft naive)
 * trước đây bị culture từ chối thành '—' dù là instant hợp lệ,
 * trong khi formatCellValue dùng chung đã quy về Asia/Ho_Chi_Minh.
 * Nay nhận dạng đó và quy về giờ Việt Nam như BaseCrud; ngày/giờ/
 * offset hỏng vẫn fail-closed '—' (không đoán, không cắt thô).
 * Chuỗi naive giữ nguyên quy ước giờ tường bệnh viện dot-2678.
 *
 * dot-2696 (review127 slice6, X-23 bề mặt còn lại): lưới
 * BaseCrudClient dùng chung (184 cấu hình cột audit) trước đây
 * qua formatCellValue packages/i18n nên ngày không tồn tại
 * 2026-02-30 hiện 30/02/2026, giờ 25:00/offset +15:00 hiện
 * nguyên hoặc bị quy lặng lẽ, mã audit sai kiểu hiện như thật.
 * auditCellDisplay chặn đúng 4 khóa audit tại app (không sửa
 * package dùng chung 11 portal), khóa khác trả null để caller
 * fallback nguyên hành vi cũ. Nửa đêm kèm lẻ giây khác 0 giữ
 * phần giờ thay vì rút thành chỉ ngày làm mất dữ liệu.
 *
 * dot-2702 (review128 slice6, X-23 residual trong lib): mã audit
 * chứa bidi/zero-width/fullwidth/control/whitespace nội bộ hiện
 * nguyên như mã thật khác identity (giả mạo người tạo/sửa cuối)
 * -> '—' theo tiền lệ identity/FK alias-guard dot-2659; ISO múi
 * giờ quy ICT vượt miền năm .NET 0001-9999 hiện '01/01/10000'
 * hoặc năm BC như năm 1 -> '—'; offset ISO giờ tròn '+07' hợp
 * lệ trước bị từ chối oan, nay nhận như '+07:00'.
 *
 * dot-2733 (review134 slice1, X-23 residual, respawn dot-2727):
 * offset '-00:00'/'-00'/'-0000' là unknown local offset theo
 * RFC 3339, không phải UTC — quy như UTC là bịa giờ ICT -> '—'
 * ('+00:00'/'Z' vẫn UTC thật); mã audit dạng gấp NFKC còn sót
 * (mathematical/circled/ligature/Roman numeral) + default-
 * ignorable U+180B-180D/FFF0-FFF8/FFFC/1BCA0-1BCA3/
 * 1D173-1D182 hiện nguyên như identity khác -> '—' (so NFKC
 * với NFC để mã tiếng Việt dạng tổ hợp vẫn qua); ISO lẻ giây
 * không có giây 'T08:00.500' (naive + zoned) hợp lệ trước bị
 * từ chối oan, nay nhận giây=00 như offset giờ tròn dot-2702.
 *
 * dot-2739 (review135 slice1, X-23 residual): mã audit
 * homoglyph script khác (Cyrillic/Greek/Armenian/Cherokee
 * nhìn như Latin, vd 'аdmin' chữ а Cyrillic) + combining
 * mark đứng đầu không ký tự nền hiện nguyên như identity
 * khác/lơ lửng -> '—' (Latin/tiếng Việt/CJK legacy và dạng
 * tổ hợp sau ký tự nền vẫn qua); ISO 't'/'z' thường hợp lệ
 * (RFC 3339) trước bị từ chối oan, nay nhận như 'T'/'Z'.
 *
 * dot-2745 (review136 slice1, X-23 residual): mã audit chứa
 * ký tự loại Other còn sót ngoài danh sách liệt kê (format
 * control Cf U+0600-0605/06DD/070F/0890-0891/08E2/110BD/
 * 13430-13438, private-use, unassigned) + braille blank
 * U+2800 + homoglyph Coptic hiện nguyên như identity khác
 * -> '—' qua \p{C} tổng quát; ISO lẻ giây dấu phẩy thập
 * phân 'T08:00:00,500' (naive + zoned) hợp lệ trước bị từ
 * chối oan, nay nhận như dấu chấm.
 *
 * dot-2751 (review137 slice1, X-23 residual): mã audit chứa
 * dấu phân cách giả mạo (gạch U+2010/2012-2015/minus U+2212
 * như '-', chấm U+3002/chấm giữa như '.', slash/backslash/
 * gạch dưới giả) + homoglyph Lisu/Canadian Aboriginal hiện
 * nguyên như identity khác -> '—' (phân cách ASCII thật
 * -_./\ giữ nguyên); ISO giờ rút gọn chỉ giờ 'T08' (naive
 * + zoned, cả 't08') hợp lệ trước bị từ chối oan, nay nhận
 * phút/giây = 00.
 */

export function auditCodeDisplay(raw: unknown): string {
  if (typeof raw !== 'string') return '—';
  const s = raw.trim();
  if (!s) return '—';
  // Mã người dùng là identity: dạng gấp/giả mạo (bidi, zero-width,
  // fullwidth, control, whitespace/phẩy nội bộ, '&nbsp;') không
  // thể là mã thật — hiện nguyên là bịa người tạo/sửa cuối.
  if (isBadKeyText(s)) return '—';
  if (/[\u202a-\u202e\u2066-\u2069\uff01-\uff65\uffe0-\uffef]/.test(s)) {
    return '—';
  }
  // dot-2733: default-ignorable còn sót ngoài alias-guard
  // (Mongolian free variation selector, specials, object
  // replacement, shorthand/musical format) — vô hình trong mã.
  if (/[\u180b-\u180d\ufff0-\ufff8\ufffc\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d182}]/u.test(s)) {
    return '—';
  }
  // dot-2733: dạng gấp tương thích NFKC (𝐚𝐝𝐦𝐢𝐧, ⓐⓓⓜⓘⓝ, ﬁ,
  // Ⅰ) nhìn như mã thật nhưng không khớp identity nào. So với
  // NFC thay vì chuỗi gốc để dạng tổ hợp hợp lệ (e + dấu sắc)
  // không bị chặn oan: chỉ gấp tương thích mới khác NFC.
  if (s.normalize('NFKC') !== s.normalize('NFC')) return '—';
  // dot-2745: ký tự loại Other (control/format/private-use/
  // unassigned/surrogate) còn sót ngoài danh sách liệt kê của
  // alias-guard (Cf U+0600-0605/06DD/070F/0890-0891/08E2/
  // 110BD/13430-13438...) không có glyph identity chuẩn —
  // chặn tổng quát thay vì liệt kê tiếp; braille blank
  // U+2800 là glyph trống cùng họ giả mạo khoảng trắng.
  if (/\p{C}|\u2800/u.test(s)) return '—';
  // dot-2739: homoglyph script khác nhìn như Latin (а/ο/օ/Ꭺ)
  // không khớp tài khoản thật nào; tài khoản bệnh viện là
  // Latin/số (tiếng Việt/CJK legacy vẫn qua như alias-guard).
  // dot-2745: + Coptic (ⲁ/ⲟ/ⲣ như a/o/p) còn sót.
  // dot-2751: + Lisu (ꓮ/ꓪ) + Canadian Aboriginal (ᐊ/ᐸ).
  if (
    /[\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Armenian}\p{Script=Cherokee}\p{Script=Coptic}\p{Script=Lisu}\p{Script=Canadian_Aboriginal}]/u.test(
      s,
    )
  ) {
    return '—';
  }
  // dot-2751: dấu phân cách giả mạo còn sót (gạch/minus như
  // '-', chấm/chấm giữa như '.', slash/backslash/gạch dưới
  // giả) — phân cách ASCII thật -_./\ trong mã giữ nguyên.
  if (
    /[\u2010\u2012-\u2015\u2212\u3002\u00b7\u0387\u2027\u22c5\u2044\u2215\u29f5\u02cd]/u.test(
      s,
    )
  ) {
    return '—';
  }
  // dot-2739: combining mark đứng đầu không có ký tự nền —
  // dấu lơ lửng không thể là identity (dạng tổ hợp sau ký tự
  // nền như 'le' + dấu sắc vẫn qua).
  if (/^\p{M}/u.test(s)) return '—';
  return s;
}

interface ZonedParts {
  date: string;
  time: string;
  /** Lẻ giây khác 0: nửa đêm vẫn là thời điểm, không rút chỉ ngày. */
  fracNonZero: boolean;
}

/** ISO kèm múi giờ -> ngày/giờ Asia/Ho_Chi_Minh; hỏng -> null. */
function zonedParts(raw: unknown): ZonedParts | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  const m =
    // dot-2745: lẻ giây dấu phẩy thập phân ISO 8601 như dấu chấm.
    // dot-2751: giờ rút gọn chỉ giờ 'T01Z' (phút/giây vắng = 00).
    /^(\d{4})-(\d{2})-(\d{2})[Tt ](\d{2})(?::(\d{2})(?::(\d{2}))?(?:[.,](\d+))?)?([Zz]|[+-]\d{2}(?::?\d{2})?)$/.exec(
      s,
    );
  if (!m) return null;
  const [, y, mo, d, hh, mm = '00', ss = '00', frac = '', zone] = m;
  // Ngày thật + giờ trong miền như culture (30/02, 25:00 -> hỏng).
  if (!parseViDateToIso(`${y}-${mo}-${d} ${hh}:${mm}:${ss}`)) return null;
  let offsetMinutes = 0;
  // dot-2739: 'z' thường là UTC như 'Z' (RFC 3339).
  if (zone !== 'Z' && zone !== 'z') {
    const sign = zone[0] === '-' ? -1 : 1;
    const digits = zone.slice(1).replace(':', '');
    const oh = Number(digits.slice(0, 2));
    // Offset giờ tròn '+07' (dot-2702): phút vắng = 00.
    const om = digits.length > 2 ? Number(digits.slice(2, 4)) : 0;
    // dot-2733: '-00:00'/'-00'/'-0000' là unknown local offset
    // (RFC 3339), không phải UTC — không đoán giờ ICT.
    if (sign < 0 && oh === 0 && om === 0) return null;
    // Offset ISO thật: -12:00..+14:00, phút <= 59.
    if (om > 59 || oh > 14 || (oh === 14 && om !== 0)) return null;
    if (sign < 0 && (oh > 12 || (oh === 12 && om !== 0))) return null;
    offsetMinutes = sign * (oh * 60 + om);
  }
  const instant = new Date(0);
  instant.setUTCFullYear(Number(y), Number(mo) - 1, Number(d));
  instant.setUTCHours(
    Number(hh),
    Number(mm) - offsetMinutes,
    Number(ss),
    Number((frac + '000').slice(0, 3)),
  );
  if (Number.isNaN(instant.getTime())) return null;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      era: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value]),
  );
  // Quy đổi vượt miền năm .NET 0001-9999 (10000 hoặc BC hiện như
  // năm 1) là instant không thể là audit thật -> fail-closed.
  if (parts.era !== 'AD' || Number(parts.year) > 9999) return null;
  return {
    date: `${parts.day}/${parts.month}/${parts.year.padStart(4, '0')}`,
    time: `${String(Number(parts.hour) % 24).padStart(2, '0')}:${parts.minute}:${parts.second}`,
    fracNonZero: /[1-9]/.test(frac),
  };
}

/**
 * dot-2733: ISO naive lẻ giây không có giây 'T08:00.500' hợp lệ
 * nhưng culture chỉ nhận lẻ giây sau giây — chèn ':00' để qua
 * đúng validation ngày/giờ thật của culture, không sửa culture
 * dùng chung. Dạng khác giữ nguyên (hỏng vẫn fail-closed).
 */
function normalizeNaiveFrac(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  return raw
    .trim()
    // dot-2739: 't' thường là dấu phân cách như 'T' (RFC 3339);
    // culture dùng chung chỉ nhận 'T'/khoảng trắng.
    .replace(/^(\d{4}-\d{2}-\d{2})t(?=\d{2}(?::\d{2}|$))/, '$1T')
    // dot-2751: giờ rút gọn chỉ giờ naive 'T08' -> 'T08:00' để
    // qua đúng validation culture (neo cuối chuỗi; giờ hỏng
    // như T25 vẫn bị culture từ chối fail-closed).
    .replace(/^(\d{4}-\d{2}-\d{2}[T ]\d{2})$/, '$1:00')
    // dot-2745: lẻ giây dấu phẩy thập phân ISO 8601 -> dấu chấm
    // để qua đúng validation culture (chỉ dạng ISO naive neo
    // cuối chuỗi; phẩy ở vị trí khác giữ nguyên -> fail-closed).
    .replace(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?),(\d+)$/, '$1.$2')
    .replace(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2})\.(\d+)$/, '$1:00.$2');
}

export function auditDateDisplay(raw: unknown): string {
  return zonedParts(raw)?.date ?? formatViDateDisplay(normalizeNaiveFrac(raw));
}

export function auditDateTimeDisplay(raw: unknown): string {
  const zoned = zonedParts(raw);
  if (zoned) {
    return zoned.time === '00:00:00' && !zoned.fracNonZero
      ? zoned.date
      : `${zoned.date} ${zoned.time}`;
  }
  const normalized = normalizeNaiveFrac(raw);
  const iso = parseViDateToIso(normalized);
  if (!iso) return '—';
  const [y, mo, d] = iso.split('-');
  const date = `${d}/${mo}/${y}`;
  // parseViDateToIso đã validate ngày thật + giờ trong miền; ở đây
  // chỉ trích giờ để hiển thị (ISO [T ]HH:mm[:ss] hoặc vi-VN kèm giờ).
  const s = typeof normalized === 'string' ? normalized.trim() : '';
  const time =
    /(?:[T ])(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/.exec(s) ??
    / (\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (!time) return date;
  const hh = time[1].padStart(2, '0');
  const mm = time[2];
  const ss = time[3] ?? '00';
  const fracNonZero = /[1-9]/.test(time[4] ?? '');
  if (hh === '00' && mm === '00' && ss === '00' && !fracNonZero) return date;
  return `${date} ${hh}:${mm}:${ss}`;
}

const AUDIT_CODE_KEYS = new Set([
  'CreatorCode',
  'creatorCode',
  'LastModifierCode',
  'lastModifierCode',
]);
const AUDIT_TIME_KEYS = new Set([
  'CreateTime',
  'createTime',
  'LastModifyTime',
  'lastModifyTime',
]);

/**
 * Ô audit trong lưới dùng chung (BaseCrudClient): khóa audit ->
 * hiển thị fail-closed như 5 bề mặt chuyên biệt; khóa khác ->
 * null để caller giữ nguyên nhánh format cũ. LastModierCode
 * (lệch tên schema ProjectMx, không phải cột hiển thị) cố ý
 * không nhận để không bịa cột sửa cuối.
 */
export function auditCellDisplay(key: string, raw: unknown): string | null {
  if (AUDIT_CODE_KEYS.has(key)) return auditCodeDisplay(raw);
  if (AUDIT_TIME_KEYS.has(key)) return auditDateTimeDisplay(raw);
  return null;
}
