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
 */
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

function stripValue(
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
    for (const item of value) out.push(stripValue(item, depth + 1, seen));
    return out;
  }
  if (value && typeof value === 'object') {
    if (depth > MAX_STRIP_DEPTH) return {};
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    const out: Record<string, unknown> = {};
    seen.set(value, out);
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === '__proto__' || ENVELOPE_RESERVED_KEYS.has(k.toLowerCase())) {
        continue;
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
