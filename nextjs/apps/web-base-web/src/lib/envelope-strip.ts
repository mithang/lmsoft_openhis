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
  // như chính sách quét response vòng 64–68.
  return key.toLowerCase().replace(/[_\-\s.]+/g, '');
}

function isStrippedKey(key: string): boolean {
  const normalized = normalizeKey(key);
  return (
    PROTOTYPE_KEYS.has(normalized) ||
    ENVELOPE_RESERVED_KEYS.has(normalized) ||
    normalized.endsWith('token') ||
    normalized.endsWith('tokentype') ||
    normalized.endsWith('secret') ||
    normalized.includes('secretkey') ||
    normalized.endsWith('apikey') ||
    normalized.endsWith('authorization') ||
    normalized.endsWith('cookie') ||
    normalized.endsWith('sessionid') ||
    normalized.endsWith('privatekey') ||
    // Vòng 70 S4: biến thể tiền tố bí mật như quét response.
    normalized.startsWith('token') ||
    (normalized.startsWith('secret') &&
      !normalized.startsWith('secretary')) ||
    normalized.startsWith('apikey') ||
    normalized.startsWith('accesskey') ||
    normalized.startsWith('privatekey') ||
    normalized.startsWith('authorization') ||
    normalized.startsWith('cookie') ||
    normalized.startsWith('session') ||
    normalized.startsWith('credential') ||
    normalized.startsWith('bearer') ||
    normalized.startsWith('jwt') ||
    normalized.startsWith('passwd') ||
    normalized.endsWith('authkey') ||
    normalized.endsWith('signingkey') ||
    normalized.endsWith('encryptionkey')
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
  if (Array.isArray(value)) {
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    if (depth > MAX_STRIP_DEPTH) return [];
    // Mảng thưa: lỗ thành undefined rồi JSON thành null giả;
    // thuộc tính lạ/symbol trên mảng bị bỏ lặng thành thiếu giả.
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new TypeError('Dữ liệu gửi đi chứa khóa symbol trên mảng');
    }
    for (const name of Object.getOwnPropertyNames(value)) {
      if (name === 'length') continue;
      const idx = Number(name);
      if (!Number.isSafeInteger(idx) || idx < 0 || idx >= value.length || String(idx) !== name) {
        throw new TypeError('Dữ liệu gửi đi chứa thuộc tính lạ trên mảng');
      }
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
    for (const [k, v] of entries) {
      if (isStrippedKey(k)) continue;
      // .NET bind không phân biệt hoa-thường: {Name,name} mơ hồ,
      // khóa sau thắng lặng thành giá trị giả.
      const folded = k.toLowerCase();
      if (seenKeys.has(folded)) {
        throw new TypeError(
          'Dữ liệu gửi đi chứa khóa trùng khác hoa-thường',
        );
      }
      seenKeys.add(folded);
      out[k] = stripValue(v, depth + 1, seen);
    }
    return out;
  }
  return value;
}

export function stripEnvelopeKeys<T>(data: T): T {
  return stripValue(data, 0, new WeakMap()) as T;
}
