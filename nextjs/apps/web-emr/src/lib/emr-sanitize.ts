/**
 * Sanitize identity/envelope EMR (dot-521, CARRY dot-514).
 *
 * Identity (userCode/rygh/userName/deptCode/deptName/staffId) và envelope
 * (AppId/OrganizeId/Token/TokenType/Timestamp) chỉ do BFF dựng từ session/
 * token server-side. Client không được khai các khóa này ở bất kỳ độ sâu nào
 * (object lồng, mảng-lồng-mảng) và dưới bất kỳ biến thể hoa-thường nào —
 * backend .NET binding không phân biệt hoa-thường nên khóa case-variant
 * (USERCODE/organizeid/token/appid) sống sót cạnh khóa canonical là rủi ro
 * ghi đè danh tính. Đồng thời bỏ __proto__/constructor/prototype để tránh
 * prototype pollution khi clone object từ JSON client.
 */

/** Khóa identity/envelope dạng lowercase để so khớp không phân biệt hoa-thường. */
const EMR_IDENTITY_ENVELOPE_KEYS: ReadonlySet<string> = new Set([
  'appid',
  'organizeid',
  'token',
  'tokentype',
  'timestamp',
  'usercode',
  'rygh',
  'username',
  'deptcode',
  'deptname',
  'staffid',
  '__proto__',
  'constructor',
  'prototype',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Clone đệ quy mảng/object thuần, bỏ mọi khóa identity/envelope (mọi biến
 * thể hoa-thường) ở mọi độ sâu. Giá trị nguyên thủy và object không thuần
 * (vd Date) giữ nguyên; field nghiệp vụ khác không đổi.
 */
export function sanitizeEmrValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeEmrValue(item)) as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      if (EMR_IDENTITY_ENVELOPE_KEYS.has(key.toLowerCase())) continue;
      out[key] = sanitizeEmrValue(v);
    }
    return out as T;
  }
  return value;
}
