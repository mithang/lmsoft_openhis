/**
 * dot-2058: port từ web-base-web (dot-1914/1966) cho guard tỉ lệ BHYT Base HOSP; độ chính xác decimal khi submit field number.
 *
 * 15 field decimal/decimal? gốc (dot-1906: dj/zfbl/cxjje
 * SysChargeItemEntity, lsj/jl/zfbl/pfj/cxjje + positiveInteger
 * zycls/mzcls/bzs SysMedicineEntity, mrjl/dcxl/mbxl
 * SysMedicinePropertyEntity, sn SysChargeCategoryEntity) ở form
 * gốc là ô text post chuỗi nguyên văn (vd ChargeItemForm dj
 * type="text", SysCommonMedicineAdd lsj/zycls type="text") nên
 * bind decimal .NET giữ đúng mọi chữ số người dùng gõ (trong
 * trần decimal.MaxValue dot-1906). FE Next gửi Number(v): double
 * chỉ giữ ~15-17 chữ số thập phân có nghĩa, nên gõ
 * zycls=9007199254740993 (qua regex nguyên dương dot-1745, dưới
 * trần dot-1906) bị serialize thành 9007199254740992,
 * dj=123456789.123456789 thành 123456789.12345679 — ghi sai
 * lặng lẽ thay vì lỗi. Nay chặn trước POST khi giá trị thập
 * phân của chuỗi đã gõ khác giá trị thập phân của
 * String(Number(v)) (chuỗi JSON thật sẽ gửi): so khớp dạng
 * chuẩn hóa sign/digits/exponent nên 1.5000 (blur toFixed(4)
 * lsj/pfj), 1e3, +5, .5, -2300 (zfbl âm) và giá trị cũ nạp sửa
 * (đã là String(Number) từ API) đều qua nguyên; chỉ chuỗi mà
 * double làm tròn thật mới bị chặn. Nhóm int? step '1' không
 * positiveInteger không vào đây: trần Int32 dot-1896 nằm trong
 * miền nguyên exact của double. Chuỗi không phải dạng thập
 * phân (hex/Infinity — ô number trình duyệt không sinh ra, chỉ
 * dữ liệu nạp lạ) coi như mất chính xác để chặn thay vì gửi
 * Number(...) ép kiểu mờ. Thuần, để test khóa.
 */

const DECIMAL_RE = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?$/;

/** Dạng chuẩn hóa "sign:digits:exp10" (digits không 0 đầu/cuối,
 * giá trị = sign * digits * 10^exp10); 0 mọi dạng là "0". */
function normalizeDecimal(value: string): string | null {
  const m = DECIMAL_RE.exec(value.trim());
  if (!m) return null;
  const [, sign, mantissa, expPart] = m;
  const dot = mantissa.indexOf('.');
  const intPart = dot === -1 ? mantissa : mantissa.slice(0, dot);
  const fracPart = dot === -1 ? '' : mantissa.slice(dot + 1);
  let digits = (intPart + fracPart).replace(/^0+/, '');
  if (digits === '') return '0';
  let exp10 = (expPart ? Number(expPart) : 0) - fracPart.length;
  const trimmed = digits.replace(/0+$/, '');
  exp10 += digits.length - trimmed.length;
  digits = trimmed;
  return `${sign === '-' ? '-' : '+'}:${digits}:${exp10}`;
}

/** dot-1966: chuỗi thập phân thật (không hex/binary/Infinity mà
 * Number() vẫn ép được) — payload chuỗi giữ nguyên chữ số. */
export function isDecimalText(value: string): boolean {
  return DECIMAL_RE.test(value.trim());
}

/**
 * dot-2539 (X-11): parse số thập phân parity DecimalParseHelper gốc
 * (DecimalModelBinder HOSP.Web) — hai giai đoạn đúng thứ tự gốc:
 * 1. Dot-decimal invariant, không phân cách nghìn: '1234.56' ->
 *    '1234.56', '1.234' -> '1.234' (KHÔNG thành 1234; khác
 *    parseViNumber dùng chung coi '15.000' là 15000 — helper đó
 *    không có caller trong web-base-hosp, không dùng cho tiền/giá
 *    ở đây để khỏi lệch binder gốc).
 * 2. vi-VN comma-decimal, '.' phân cách nghìn đúng nhóm 3:
 *    '1234,56'/'1.234,56'/'1.234.567,89'/'1.234.567' -> canonical
 *    dot '1234.56'/'1234567.89'/'1234567'.
 * Trả chuỗi canonical dot (giữ nguyên chữ số, chỉ bỏ dấu +/nhóm
 * nghìn, '.5'/,5' -> '0.5') để guard precision + Number() phía
 * sau không mất chữ số; exponent dot ('1e3') giữ hành vi cũ của
 * ô number Next. Fail-closed null với US grouped '1,234.56',
 * nhóm nghìn sai '12.34,56' (chặt hơn NumberStyles.Number gốc —
 * chặn thay vì đoán), khoảng trắng phân cách, hex/Infinity/rác.
 * Trước đây số comma người Việt gõ/nạp bị Number() thành NaN:
 * guard báo 'không âm' sai nghĩa, fieldSubmitValue gửi NaN.
 */
const DOT_DECIMAL_RE = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?$/;
const VI_DECIMAL_RE = /^([+-]?)(?:(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d*))?|,(\d+))$/;

export function parseViDecimalText(value: string): string | null {
  const s = value.trim();
  const dot = DOT_DECIMAL_RE.exec(s);
  if (dot) {
    const [, sign, mantissa, exp] = dot;
    const neg = sign === '-' ? '-' : '';
    if (exp !== undefined) return `${neg}${mantissa}e${exp}`;
    const [intPart, fracPart] = mantissa.split('.');
    const int = intPart === '' ? '0' : intPart;
    return fracPart ? `${neg}${int}.${fracPart}` : `${neg}${int}`;
  }
  const vi = VI_DECIMAL_RE.exec(s);
  if (!vi) return null;
  const [, sign, intGrouped, fracPart, fracOnly] = vi;
  const neg = sign === '-' ? '-' : '';
  if (fracOnly !== undefined) return `${neg}0.${fracOnly}`;
  const int = intGrouped.replace(/\./g, '');
  return fracPart ? `${neg}${int}.${fracPart}` : `${neg}${int}`;
}

/** true khi Number(value) serialize khác giá trị thập phân đã gõ. */
export function isDecimalPrecisionLost(value: string): boolean {
  const typed = normalizeDecimal(value);
  if (typed === null) return true;
  const sent = normalizeDecimal(String(Number(value)));
  return sent === null || sent !== typed;
}

/** dot-2095: trần decimal.MaxValue dạng double (mẫu web-base-web
 * dot-1906): Number(trần thật) serialize vượt trần nên chặn >=. */
export const DECIMAL_MAX_NUMBER = Number('79228162514264337593543950335');

export type BaseNumberFieldErrorKind =
  | 'nonnegative' | 'integer' | 'int32' | 'decimal-max' | 'precision';

/**
 * dot-2095 (verify90, mẫu dot-2094 + web-base-web dot-1886/1896/
 * 1906/1914): Base HOSP trước đây chỉ finite>=0 rồi Number(v) gửi
 * BFF — field step '1' là int? gốc (px mọi danh mục, duration/
 * dwjls/zxcs/zxzq/kcyjz/xh/zssl/xmlx/gmlbz) gõ 1.5/2147483648 qua
 * thành bind int? lỗi/trunc mờ; field decimal (dj/lsj/pfj/zfbl/
 * jl/zycls/mzcls/bzs/sn...) gõ 1e29 vượt decimal.MaxValue hoặc
 * 123456789.123456789 mất chính xác double ghi sai lặng lẽ.
 * Rỗng = null (đường xóa tùy chọn giữ nguyên); 1e2=100/5.0=5 trong
 * ô type=number là giá trị bằng thật, giữ như dot-2094.
 */
export function baseNumberFieldErrorKind(
  step: string | undefined,
  value: string,
): BaseNumberFieldErrorKind | null {
  const v = value.trim();
  if (v === '') return null;
  // dot-2539: canonical hóa comma vi-VN trước mọi kiểm tra; chuỗi
  // không parse được giữ nguyên để Number() NaN -> 'nonnegative'
  // như cũ (fail-closed, không đoán).
  const canonical = parseViDecimalText(v) ?? v;
  const n = Number(canonical);
  if (!Number.isFinite(n) || n < 0) return 'nonnegative';
  if (step === '1') {
    if (!Number.isInteger(n)) return 'integer';
    if (n > 2147483647) return 'int32';
    return null;
  }
  if (Math.abs(n) >= DECIMAL_MAX_NUMBER) return 'decimal-max';
  if (isDecimalPrecisionLost(canonical)) return 'precision';
  return null;
}
