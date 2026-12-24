/**
 * dot-2488 review vòng 63 slice 3 (SysMedicineElectronicPrescription
 * A296 Index/A295 GetGridJson): View gốc Index.cshtml lọc Tên thuốc
 * genname + Mã BHYT quốc gia medListCodg (text) + Loại thuốc
 * listType select ''|101 Thuốc Tây y và thuốc thành phẩm Đông y|102
 * Thuốc thang Đông y + Cờ hiệu lực zt select ''|0 Vô hiệu|1 Hiệu
 * lực; controller gốc chỉ Index + GetGridJson (chỉ đọc, nút Đồng
 * bộ gọi agent YiBao cục bộ ngoài HOSP.API — chưa tích hợp,
 * residual). Service GetPaginationList select *
 * Dzcf_CFYP_output với LIKE %genname% (genname/regName),
 * %medListCodg%, %listType%, %zt% nên gọi thẳng /api/base với
 * listType='10'/'%' khớp cả hai loại, zt='%' khớp mọi cờ, lách
 * select gốc; page/rows rác bị dispatch ép thầm 1/20. Validator ép
 * fail-closed phía server (tiền lệ Gzyb dot-2456): text nếu có
 * phải chuỗi <=200 ký tự, trim, rỗng bỏ param (service
 * IsNullOrEmpty/WhiteSpace); listType/zt chỉ đúng mã select gốc
 * hoặc rỗng; khóa khác hoa/thường như P/ExtraToken gốc, hai khóa
 * lệch nhau = mơ hồ chặn; page nguyên >=1, rows nguyên 1..500
 * (clamp Page gốc); chỉ giữ đúng tham số gốc lên upstream, field
 * lạ (kể cả sidx client khai — API tự cố định sắp xếp) bỏ. Hàm
 * sửa payload đã sanitize, trả lỗi tiếng Việt hoặc null khi hợp
 * lệ; lỗi không echo giá trị client gửi.
 * dot-2517 review vòng 73 slice 2 (A296): text genname/medListCodg
 * cũng bị service bọc LIKE %...% không escape nên '%', '_' hay
 * '[0-9]' khớp mọi dòng, lách tìm chuỗi con của View gốc (cùng
 * lớp enum LIKE dot-2488). Escape wildcard T-SQL một lượt thành
 * literal [%]/[_]/[[] trước khi lên upstream: tìm đúng chuỗi con,
 * tên thuốc hợp lệ chứa '%' (vd 'Glucose 5%') vẫn tìm được, không
 * chặn cứng. Lọc zt giữ qua đúng select gốc 0/1 — 502 vòng 64 do
 * Dzcf_CFYP_output demo thiếu cột zt là residual schema vendor,
 * trang ghi rõ, BFF không bịa chặn.
 */
const MAX_TEXT_LENGTH = 200;
const MAX_PAGE = 1_000_000;
const MAX_ROWS = 500; // Page() HOSP.API clamp rows tối đa 500

const TEXT_PARAMS = [
  { name: 'genname', label: 'Tên thuốc' },
  { name: 'medListCodg', label: 'Mã BHYT quốc gia' },
] as const;

const ENUM_PARAMS = [
  { name: 'listType', label: 'Loại thuốc', values: new Set(['101', '102']) },
  { name: 'zt', label: 'Cờ hiệu lực', values: new Set(['0', '1']) },
] as const;

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Giá trị duy nhất theo tên không phân biệt hoa/thường; lệch = mơ hồ. */
function uniqueValue(
  payload: Record<string, unknown>,
  lowerName: string,
): { present: boolean; value: unknown; conflict: boolean } {
  let present = false;
  let value: unknown;
  let conflict = false;
  for (const key of matchingKeys(payload, lowerName)) {
    if (!present) {
      present = true;
      value = payload[key];
    } else if (payload[key] !== value) {
      conflict = true;
    }
  }
  return { present, value, conflict };
}

const LIKE_WILDCARD_LITERAL: Record<string, string> = {
  '%': '[%]',
  _: '[_]',
  '[': '[[]',
};

/** Escape wildcard LIKE T-SQL thành literal, một lượt (không escape chồng). */
function escapeLikeLiteral(text: string): string {
  return text.replace(/[%_[]/g, (ch) => LIKE_WILDCARD_LITERAL[ch]);
}

function positiveInt(value: unknown, max: number): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isSafeInteger(n) && n >= 1 && n <= max ? n : null;
}

export function validateSysMedicineElectronicPrescriptionRead(
  payload: Record<string, unknown>,
): string | null {
  const out: Record<string, unknown> = {};

  for (const { name, label } of TEXT_PARAMS) {
    const { present, value, conflict } = uniqueValue(payload, name.toLowerCase());
    if (!present) continue;
    if (conflict || typeof value !== 'string') {
      return `Tham số ${label} không hợp lệ`;
    }
    const text = value.trim();
    if (text.length > MAX_TEXT_LENGTH) return `Tham số ${label} quá dài`;
    if (text) out[name] = escapeLikeLiteral(text);
  }

  for (const { name, label, values } of ENUM_PARAMS) {
    const { present, value, conflict } = uniqueValue(payload, name.toLowerCase());
    if (!present) continue;
    if (conflict || typeof value !== 'string') {
      return `Tham số ${label} không hợp lệ`;
    }
    const code = value.trim();
    if (!code) continue;
    if (!values.has(code)) return `Tham số ${label} không hợp lệ`;
    out[name] = code;
  }

  for (const [name, label, max] of [
    ['page', 'Số trang', MAX_PAGE],
    ['rows', 'Số dòng mỗi trang', MAX_ROWS],
  ] as const) {
    const { present, value, conflict } = uniqueValue(payload, name);
    if (!present) continue;
    const n = conflict ? null : positiveInt(value, max);
    if (n === null) return `Tham số ${label} không hợp lệ`;
    out[name] = n;
  }

  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}
