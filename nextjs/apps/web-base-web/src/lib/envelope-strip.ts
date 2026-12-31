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
  // Hàm/symbol/BigInt/số không hữu hạn không phải giá trị JSON:
  // hàm `toJSON` còn tái chèn khóa dự trữ lúc JSON.stringify,
  // NaN/Infinity thành null giả — ném lỗi rõ thay vì gửi mờ.
  if (
    typeof value === 'function' ||
    typeof value === 'symbol' ||
    typeof value === 'bigint' ||
    (typeof value === 'number' && !Number.isFinite(value))
  ) {
    throw new TypeError(
      'Dữ liệu gửi đi chứa giá trị không phải JSON (hàm/symbol/BigInt/số không hữu hạn)',
    );
  }
  if (Array.isArray(value)) {
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    if (depth > MAX_STRIP_DEPTH) return [];
    const out: unknown[] = [];
    seen.set(value, out);
    for (const item of value) out.push(stripValue(item, depth + 1, seen));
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
