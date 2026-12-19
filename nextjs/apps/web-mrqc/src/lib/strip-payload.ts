/**
 * dot-1361 — strip payload BFF MRQC trước khi trả browser.
 *
 * Bối cảnh: schema zod `.passthrough()` trong manage-api/mrqc-api/baseapi
 * giữ mọi field thừa backend trả về (kể cả field kỹ thuật/credential nếu
 * vendor một ngày trả thêm) và route trả nguyên cho browser. Helper này
 * loại đệ quy các field kỹ thuật/credential chắc chắn, KHÔNG phân biệt
 * hoa/thường và bỏ qua dấu `_`/`-` khi so khớp (vd `access_token`,
 * `UserPassword`, `userSecretkey` đều bị loại).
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
 */

/** Field kỹ thuật: strip mặc định, chỉ giữ khi caller preserve tường minh. */
const TECHNICAL_FIELDS = new Set([
  'organizeid',
  'toporganizeid',
  'appid',
  'creatorcode',
  'lastmodifiercode',
]);

/** Field credential/pollution: strip tuyệt đối, không preserve được. */
const CREDENTIAL_FIELDS = new Set([
  'token',
  'accesstoken',
  'refreshtoken',
  'pwd',
  'passwd',
  'password',
  'userpassword',
  'secret',
  'appsecret',
  'usersecretkey',
  'secretkey',
  '__proto__',
]);

const normalizeKey = (key: string): string => key.toLowerCase().replace(/[_-]/g, '');

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/**
 * Trả bản sao đã strip (không sửa input). Mảng/object lồng nhau được xử lý
 * đệ quy; giá trị nguyên thủy và object không phải plain-object (Date...)
 * giữ nguyên. Chu trình tham chiếu được giữ nguyên cấu trúc qua WeakMap
 * để không tràn stack với payload lạ.
 */
export function stripPayload<T>(value: T, preserve: readonly string[] = []): T {
  const keep = new Set(preserve.map(normalizeKey));
  const seen = new WeakMap<object, unknown>();

  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) {
      const hit = seen.get(v);
      if (hit) return hit;
      const out: unknown[] = [];
      seen.set(v, out);
      for (const item of v) out.push(walk(item));
      return out;
    }
    if (isPlainObject(v)) {
      const hit = seen.get(v);
      if (hit) return hit;
      const out: Record<string, unknown> = {};
      seen.set(v, out);
      for (const [key, val] of Object.entries(v)) {
        const norm = normalizeKey(key);
        if (key === '__proto__' || CREDENTIAL_FIELDS.has(norm)) continue;
        if (TECHNICAL_FIELDS.has(norm) && !keep.has(norm)) continue;
        out[key] = walk(val);
      }
      return out;
    }
    return v;
  };

  return walk(value) as T;
}

/**
 * dot-1375 — strip field kỹ thuật/credential BÊN TRONG chuỗi JSON lồng
 * (`ContentData` của MsgNoticeQueue, `DefaultContentData` của nhóm thông
 * báo) trước khi trả browser, giữ nguyên field/shape chuỗi để consumer
 * hiện tại không vỡ: FE chỉ dùng bản `parsed` của ContentData
 * (TinNhanClient) hoặc không dùng chuỗi gốc (tin đã gửi/chưa đọc/chờ xử
 * lý), còn DefaultContentData được hiển thị nguyên chuỗi ở NoticeGroups
 * ("Dữ liệu mẫu") nên phải giữ field dạng chuỗi parse được.
 *
 * - JSON object/array hợp lệ → `JSON.stringify(stripPayload(parsed))`,
 *   cùng `preserve` theo endpoint như tầng ngoài; credential/`__proto__`
 *   vẫn strip tuyệt đối. Field nghiệp vụ (xm/jzh/fknr...) giữ nguyên.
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
 */
export function stripJsonString(
  value: string | null | undefined,
  preserve: readonly string[] = [],
  onInvalid: 'keep' | 'null' = 'keep',
): string | null | undefined {
  if (value === null || value === undefined || value.trim() === '') return value;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return onInvalid === 'null' ? null : value;
  }
  if (Array.isArray(parsed) || isPlainObject(parsed)) {
    return JSON.stringify(stripPayload(parsed, preserve));
  }
  return value;
}
