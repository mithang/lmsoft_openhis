/**
 * dot-2457 review vòng 53 slice 3/3 (CommonLibrary forms
 * A035/A041/A042/A043/A044): form gốc thư viện chung submit
 * sang controller entity — ChargeItemForm ->
 * SysChargeItem_SubmitForm, SysCommonChargeCategoryForm ->
 * ChargeCategory_SubmitForm, SysCommonMedicineAdd/
 * SysCommonStuffAdd -> SysMedicine_SubmitForm (+
 * SysMedicine_SubmitKssForm khi isKss=1),
 * SysMedicalOrderFrequencyForm ->
 * SysMedicalOrderFrequency_SubmitForm, nút Đồng bộ ->
 * CommonLibrary_Sync Type∈{yp,sfdl,hc,sfxm,yzpc}. HOSP.API
 * handler tương ứng chỉ Ent overlay entity cũ + ApplyFlag,
 * không Require field required của form gốc (ChargeCategory
 * chỉ check ParentId tự tham chiếu) nên gọi thẳng /api/base
 * bỏ qua UI tạo được bản ghi thiếu Tên/Mã/required, sửa
 * explicit rỗng xóa giá trị cũ qua overlay, enum/cờ/số lệch
 * dạng lọt Ent, Sync idList/Type lệch dạng lọt upstream.
 * BFF ép đúng form gốc phía server (tiền lệ dot-2436): tạo
 * mới bắt buộc đủ required gốc, sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng bị chặn, khóa keyValue/id/idField
 * nguyên dương, enum/flag/số đúng dạng, chuỗi trim tại chỗ.
 * Required có điều kiện không ép cứng: ssdj chỉ khi trSSDJ
 * hiện (JS gốc toggle required) nên tùy chọn nhưng có mặt
 * phải ∈{1,2,3,4}; kssType1 chỉ khi isKss=1 (SubmitKssForm
 * chỉ gọi khi đó nên kssLevel1TypeId bắt buộc ở action đó,
 * SysMedicine isKss=1 phải kèm kssId). dot-2469: jxmc
 * required gốc đã ép tại BFF (tạo mới phải có jx hoặc jxmc)
 * + UI required, đóng residual dot-2457. zxzqdw/zbz gốc input text required, UI Next
 * select 1/2/3 và 1/0: chỉ ép scalar không rỗng để không
 * chặn bản ghi cũ ngoài option khi sửa. Hàm sửa payload đã
 * sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 * dot-2476 review60 slice1: field tùy chọn chuỗi/mã của 4
 * form (entity HOSP.API đều string) trước đây nhận
 * object/mảng/bool qua BFF lọt Ent overlay — thêm kind
 * clearableText (chuỗi trim/số hữu hạn thành chuỗi, rỗng
 * explicit giữ '' để xóa giá trị cũ như form gốc
 * serialize; UI BaseCrud strip rỗng nên không đổi UI) cho
 * gg/sccj/pzwh/gjybdm/ybdm/gjybmc/wjdm/bz/badlCode/zxks/
 * sqlx/nbdlCode/xnhybdm (A035), mzprintreportcode/
 * mzprintbillcode/reportdlcode/fjmc (A041, 3 select gốc
 * bổ sung ở tab sfdl), ycmc/spm/pzwh/gjybdm/gjybmc/ybdm/
 * ybgg/bz/zxdw/ypflCode/mrpc/mryf/zbbz/yptssx/tsypbz/
 * xnhybdm/djdw/ypbzdm/ypzsm/sfdlMc/ypflMc (A042/A043) +
 * mzzybz thuốc enum 0/1/2 như select gốc. Nhãn zxzqdw đủ
 * "Đơn vị thời gian chu kỳ thực hiện" (A044).
 * dot-2487 review63 slice2 (A254/A257+A253/A255/A256/A258):
 * scalar zxzqdw/zbz chỉ còn cho thư viện chung A044 (input
 * text, orgScope="*"); trang thường Form gốc select nên ép
 * enum 1/2/3 + 1/0, khóa yzpcId/keyValue mọi case/xung đột
 * fail-closed (id/entity.yzpcId đơn độc không phải khóa API).
 * dot-2504 review69 slice1 (A035/A041): đọc SysChargeItem
 * GetGridJson/GetFormJson chưa validator (keyword alias/zt/
 * sfdl/page-rows/khóa form fail-closed, chỉ giữ tham số gốc);
 * submit 2 form cắt audit-date/identity/computed (flCode/
 * iswzsame/sfdlmc/fjmc)/field lạ khỏi entity + top-level,
 * khóa keyValue/id/entity-id nhất quán (entity-id khai khi
 * tạo bị chặn), trùng field khác hoa/thường lệch giá trị bị
 * chặn, ParentId tự tham chiếu chặn tại BFF, tạo mới
 * sfdlCode='13' bắt ssdj như JS gốc hiện trSSDJ.
 * dot-2507 review70 slice1 (A042/A043/A044): đọc thuốc/thư
 * viện chung GetGridJson/GetFormJson chưa validator (keyword
 * alias/zt/zxyfl-dlCode xung đột/object ép chuỗi/page-rows/
 * khóa form fail-closed, chỉ giữ tham số gốc); submit thuốc
 * + tần suất cắt audit/identity/computed (sfdlMc/ypflMc/
 * mryfmc/isSynch/ybdj)/field lạ + top-level rác (giữ p/
 * yfbmList/ypCode gốc, ypCode phải khớp entity), khóa
 * keyValue/id/entity.ypId nhất quán (entity-id đơn độc giả
 * sửa bypass required bị chặn), trùng field khác hoa/thường
 * lệch chặn, kcyjz typed int; A044 đọc chỉ giữ keyword/
 * page/rows hoặc keyValue (entity khóa lệch chặn).
 */

import { isBadKeyText } from './alias-guard';

type FieldKind =
  | 'text'
  | 'clearableText'
  | 'scalar'
  | 'decimal'
  | 'int'
  | 'nonNegInt'
  | 'posInt'
  | 'flag'
  | { enum: readonly string[] };

interface FieldSpec {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  /** dot-2800 review144: py mã đầu chữ tra cứu key-check
   * isBadKeyText (trước kind 'text' + strict 'text' nên py
   * rác qua cả hai lớp ở ChargeItem/ChargeCategory/Medicine).
   * dot-2812 review146: + mã ngoài BHYT/đăng ký/giá/đóng gói/
   * chuẩn quốc gia 11 spec clearableText thuốc/hạng mục —
   * key-check + không ép số JSON thành mã (strict 'fk').
   * dot-2818 review147: + dict-code sqlx/zbbz/yptssx/tsypbz
   * 4 spec (select ItemsData Code; fjCode enum đã phủ).
   * dot-2829 review149: + jx (optionsAction jxCode, họ
   * optionsAction 21 field phân loại trọn).
   * dot-2841 review151: + mã chính/FK thư viện chung 15 spec
   * (sfxmCode/sfdlCode/badlCode/zxks/nbdlCode, dlCode x2 +
   * print-code x3, yzpcCode, ypCode/ypflCode/mrpc/mryf;
   * strict đã 'fk' 15/15, tier1 trước 0/15). */
  key?: boolean;
}

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const DECIMAL_RE = /^\d+(\.\d+)?$/;
const INT_RE = /^-?\d+$/;

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

/**
 * dot-2683 review125 X-22: decimal .NET tối đa 29 chữ số ý
 * nghĩa (tiền lệ project-submit isDecimalText); chuỗi dài hơn
 * qua Number() mất chính xác/String() ra dạng mũ '1e+30' gửi
 * upstream. Số JSON dạng mũ (1e21/1e-7) cũng không phải dạng
 * thập phân thường Ent nhận — fail-closed cả hai.
 */
function isDecimalText29(text: string): boolean {
  if (/[eE]/.test(text)) return false;
  const digits = text
    .replace(/^[+-]/, '')
    .replace('.', '')
    .replace(/^0+/, '');
  return digits.length <= 29;
}

/** dot-2688 review126: dạng decimal chuẩn giữ nguyên chữ số
 * (bỏ +/0 đầu/0 cuối phần lẻ, -0 -> 0) — comparable/output
 * không qua Number() nên không làm tròn double/không dạng mũ. */
function canonicalDecimalText(text: string): string {
  const neg = text.startsWith('-');
  const body = text.replace(/^[+-]/, '');
  const dot = body.indexOf('.');
  const intPart = (dot === -1 ? body : body.slice(0, dot)).replace(/^0+/, '');
  const fracPart = (dot === -1 ? '' : body.slice(dot + 1)).replace(/0+$/, '');
  const int = intPart === '' ? '0' : intPart;
  if (int === '0' && fracPart === '') return '0';
  return `${neg ? '-' : ''}${int}${fracPart ? `.${fracPart}` : ''}`;
}

function parseIntValue(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && INT_RE.test(value.trim())) {
    return Number(value.trim());
  }
  return Number.NaN;
}

/** Chuẩn hóa 1 giá trị theo kind; undefined = lệch dạng. */
function normalizeValue(kind: FieldKind, value: unknown): unknown {
  if (kind === 'text') {
    return typeof value === 'string' && value.trim() !== ''
      ? value.trim()
      : undefined;
  }
  if (kind === 'clearableText') {
    // dot-2476: rỗng explicit xử lý ở validateEntitySubmit
    // (giữ '' để xóa); ở đây chỉ giá trị có mặt không rỗng.
    if (typeof value === 'string' && value.trim() !== '') return value.trim();
    if (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      // dot-2683: số dạng mũ thành mã '1e+21' không thể hợp lệ.
      !/[eE]/.test(String(value))
    ) {
      return String(value);
    }
    return undefined;
  }
  if (kind === 'scalar') {
    if (typeof value === 'string' && value.trim() !== '') return value.trim();
    if (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      // dot-2683: số dạng mũ thành mã '1e+21' không thể hợp lệ.
      !/[eE]/.test(String(value))
    ) {
      return String(value);
    }
    return undefined;
  }
  if (kind === 'decimal') {
    const text =
      typeof value === 'number'
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    const n =
      typeof value === 'number'
        ? value
        : DECIMAL_RE.test(text)
          ? Number(text)
          : Number.NaN;
    // dot-2688: trả chuỗi decimal chính xác như form gốc post,
    // không trả Number đã làm tròn double/dạng mũ.
    return Number.isFinite(n) && n >= 0 && isDecimalText29(text)
      ? canonicalDecimalText(text)
      : undefined;
  }
  if (kind === 'int' || kind === 'nonNegInt' || kind === 'posInt') {
    const n = parseIntValue(value);
    if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) {
      return undefined;
    }
    if (kind === 'posInt' && n <= 0) return undefined;
    if (kind === 'nonNegInt' && n < 0) return undefined;
    return n;
  }
  if (kind === 'flag') {
    if (typeof value === 'boolean' || value === 1 || value === 0) return value;
    if (
      typeof value === 'string' &&
      FLAG_VALUES.has(value.trim().toLowerCase())
    ) {
      return value.trim();
    }
    return undefined;
  }
  const s =
    typeof value === 'string'
      ? value.trim()
      : typeof value === 'number' && Number.isInteger(value)
        ? String(value)
        : '';
  return kind.enum.includes(s) ? s : undefined;
}

function validateEntitySubmit(
  payload: Record<string, unknown>,
  idField: string,
  recordLabel: string,
  fields: readonly FieldSpec[],
  extraKeyNames: readonly string[] = [],
): string | null {
  let isEdit = false;
  for (const keyName of ['keyValue', 'id', ...extraKeyNames]) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    const key = parseIntValue(value);
    if (!Number.isInteger(key) || key <= 0 || key > 2147483647) {
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    isEdit = true;
  }

  const entity = payload.entity;
  const firstRequired = fields.find((f) => f.required);
  if (!isPlainRecord(entity)) {
    return firstRequired
      ? `Vui lòng nhập ${firstRequired.label}`
      : `Bản ghi ${recordLabel} không hợp lệ`;
  }

  for (const key of matchingKeys(entity, idField.toLowerCase())) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const id = parseIntValue(value);
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    isEdit = true;
  }

  for (const field of fields) {
    const keys = matchingKeys(entity, field.name.toLowerCase());
    if (keys.length === 0) {
      if (field.required && !isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    for (const key of keys) {
      const value = entity[key];
      if (typeof value === 'string' && value.trim() === '') {
        if (field.required) return `Vui lòng nhập ${field.label}`;
        // dot-2476: clearableText giữ '' để xóa giá trị cũ
        // như form gốc serialize field tùy chọn rỗng.
        if (field.kind === 'clearableText') entity[key] = '';
        else delete entity[key];
        continue;
      }
      const normalized = normalizeValue(field.kind, value);
      if (normalized === undefined) {
        return field.required
          ? `Vui lòng nhập ${field.label}`
          : `Trường ${field.label} không hợp lệ`;
      }
      // dot-2800: py rác lỗi mã riêng, không phải nhập thiếu.
      // dot-2812/dot-2818: mã ngoài/dict-code clearableText
      // số JSON bị ép chuỗi
      // lặng lẽ ở normalizeValue — mã định danh chỉ nhận chuỗi
      // như strict 'fk' (py kind 'text' vốn đã chỉ chuỗi).
      if (
        field.key &&
        (typeof value !== 'string' ||
          (typeof normalized === 'string' && isBadKeyText(normalized)))
      ) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = normalized;
    }
  }
  return null;
}

/**
 * dot-2504 (A035/A041): khóa nguyên dương nhất quán qua alias
 * (mọi hoa/thường); null = vắng/trắng (tạo mới như P bỏ trắng),
 * undefined = lệch dạng/xung đột. Chuẩn hóa payload.keyValue.
 */
function strictSubmitKey(
  payload: Record<string, unknown>,
  aliases: readonly string[] = ['keyvalue', 'id'],
): number | null | undefined {
  let found: number | null = null;
  for (const alias of aliases) {
    for (const key of matchingKeys(payload, alias)) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
        return undefined;
      }
      if (found !== null && found !== parsed) return undefined;
      found = parsed;
    }
  }
  for (const key of Object.keys(payload)) {
    if (aliases.includes(key.toLowerCase())) delete payload[key];
  }
  if (found !== null) payload.keyValue = found;
  return found;
}

/**
 * dot-2504 (A035/A041): chỉ giữ field form gốc trong entity
 * (cắt audit CreateTime/LastModifyTime/LastYBUploadTime,
 * identity CreatorCode/LastModifierCode/OrganizeId, computed
 * flCode/iswzsame/sfdlmc/fjmc, field lạ) + top-level chỉ
 * keyValue/entity/orgScope BFF cấp; entity-id phải khớp khóa
 * sửa và cấm khai khi tạo; trùng field khác hoa/thường lệch
 * giá trị bị chặn, trùng khớp gộp về tên chuẩn.
 */
function guardFormSubmit(
  payload: Record<string, unknown>,
  idField: string,
  recordLabel: string,
  fields: readonly FieldSpec[],
  extraEntityNames: readonly string[] = [],
  extraTopNames: readonly string[] = [],
  keyAliases: readonly string[] = ['keyvalue', 'id'],
): string | null {
  const key = strictSubmitKey(payload, keyAliases);
  if (key === undefined) return `Bản ghi ${recordLabel} không hợp lệ`;
  const orgScope = payload.orgScope;
  const keepTop = new Set([
    'keyvalue',
    'entity',
    'orgscope',
    ...extraTopNames.map((n) => n.toLowerCase()),
  ]);
  for (const k of Object.keys(payload)) {
    if (!keepTop.has(k.toLowerCase())) {
      delete payload[k];
    }
  }
  if (orgScope !== undefined) payload.orgScope = orgScope;
  if (!isPlainRecord(payload.entity)) return null;
  const entity = payload.entity;
  const canonical = new Map<string, string>();
  for (const name of [idField, ...fields.map((f) => f.name), ...extraEntityNames]) {
    canonical.set(name.toLowerCase(), name);
  }
  for (const k of Object.keys(entity)) {
    const name = canonical.get(k.toLowerCase());
    if (!name) {
      // Scalar audit/computed/field lạ bị cắt; lệch dạng
      // object/mảng/bool chặn fail-closed (dot-2476 fjmc).
      const value = entity[k];
      if (value !== null && typeof value === 'object') {
        return `Trường ${k} không hợp lệ`;
      }
      if (typeof value === 'boolean') return `Trường ${k} không hợp lệ`;
      delete entity[k];
      continue;
    }
    if (k !== name) {
      if (
        name in entity &&
        String(entity[name]).trim() !== String(entity[k]).trim()
      ) {
        return `Trường ${name} không hợp lệ`;
      }
      if (!(name in entity)) entity[name] = entity[k];
      delete entity[k];
    }
  }
  const rawId = entity[idField];
  if (rawId !== undefined && rawId !== null && !(typeof rawId === 'string' && rawId.trim() === '')) {
    const parsed = parseIntValue(rawId);
    if (key === null || parsed !== key) {
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    entity[idField] = key;
  } else {
    delete entity[idField];
  }
  return null;
}

/**
 * dot-2504 (A035): đọc lưới gridList4 {keyword, sfdl, zt=''}
 * + form preload {keyValue} fail-closed như ChargeCategory
 * dot-2496 — Keyword(r) alias xung đột, P(r,"sfdl"/"zt") ép
 * object/mảng/bool thành chuỗi, zt lạ lưới rỗng giả, page/
 * rows rác dispatch ép thầm, GetFormJson thiếu khóa null giả.
 * Chỉ giữ tham số gốc (+ orgScope BFF cấp cho thư viện chung).
 */
export function validateSysChargeItemRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const orgScope = payload.orgScope;
  const keepOnly = (kept: Record<string, unknown>) => {
    for (const k of Object.keys(payload)) delete payload[k];
    Object.assign(payload, kept);
    if (orgScope !== undefined) payload.orgScope = orgScope;
  };
  if (action === 'SysChargeItem_GetFormJson') {
    const key = strictSubmitKey(payload);
    if (key === null || key === undefined) {
      return 'Bản ghi hạng mục thu phí không hợp lệ';
    }
    keepOnly({ keyValue: key });
    return null;
  }
  const kept: Record<string, unknown> = {};
  const keywords = new Set<string>();
  for (const alias of ['keyword', 'key'] as const) {
    for (const k of matchingKeys(payload, alias)) {
      const value = payload[k];
      if (value === undefined || value === null) continue;
      if (typeof value !== 'string' || value.trim().length > 200) {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      if (value.trim() !== '') keywords.add(value.trim());
    }
  }
  if (keywords.size > 1) return 'Từ khóa tìm kiếm không hợp lệ';
  if (keywords.size === 1) kept.keyword = [...keywords][0];
  for (const [name, label] of [
    ['sfdl', 'Nhóm thu phí lớn'],
    ['zt', 'Trạng thái hiệu lực'],
  ] as const) {
    const values = new Set<string>();
    for (const k of matchingKeys(payload, name)) {
      const value = payload[k];
      if (value === undefined || value === null) continue;
      const normalized =
        value === 0 || value === 1
          ? String(value)
          : typeof value === 'string'
            ? value.trim()
            : null;
      if (normalized === null || normalized.length > 200) {
        return `Trường ${label} không hợp lệ`;
      }
      if (name === 'zt' && !['', '0', '1'].includes(normalized)) {
        return `Trường ${label} không hợp lệ`;
      }
      if (normalized !== '') values.add(normalized);
    }
    if (values.size > 1) return `Trường ${label} không hợp lệ`;
    if (values.size === 1) kept[name] = [...values][0];
  }
  for (const [name, max] of [
    ['page', 2147483647],
    ['rows', 500],
  ] as const) {
    let found: number | null = null;
    for (const k of matchingKeys(payload, name)) {
      const value = payload[k];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
        return 'Tham số phân trang không hợp lệ';
      }
      if (found !== null && found !== parsed) {
        return 'Tham số phân trang không hợp lệ';
      }
      found = parsed;
    }
    if (found !== null) kept[name] = found;
  }
  keepOnly(kept);
  return null;
}

/**
 * dot-2507 (A042/A043): đọc lưới/form thuốc + thư viện chung
 * fail-closed như SysChargeItem dot-2504 — HOSP.API
 * CommonLibrary_GetGridJson P(r,"zt"/"ypflCode"/"ypgg"/"ycmc"/
 * "dlCode"/"zxyfl") + Keyword(r) (zxyfl non-empty ghi đè
 * dlCode lặng lẽ), SysMedicine_GetGridJson P zt/ypflCode +
 * Keyword, GetFormJson KeyInt(r) thiếu khóa -> null giả.
 * Chỉ giữ tham số gốc từng action (+ orgScope BFF cấp).
 */
export function validateSysMedicineRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const orgScope = payload.orgScope;
  const keepOnly = (kept: Record<string, unknown>) => {
    for (const k of Object.keys(payload)) delete payload[k];
    Object.assign(payload, kept);
    if (orgScope !== undefined) payload.orgScope = orgScope;
  };
  if (
    action === 'SysMedicine_GetFormJson' ||
    action === 'CommonLibrary_GetFormJson'
  ) {
    const key = strictSubmitKey(payload);
    if (key === null || key === undefined) {
      return 'Bản ghi thuốc/vật tư không hợp lệ';
    }
    keepOnly({ keyValue: key });
    return null;
  }
  const isCommon = action === 'CommonLibrary_GetGridJson';
  const kept: Record<string, unknown> = {};
  const keywords = new Set<string>();
  for (const alias of ['keyword', 'key'] as const) {
    for (const k of matchingKeys(payload, alias)) {
      const value = payload[k];
      if (value === undefined || value === null) continue;
      if (typeof value !== 'string' || value.trim().length > 200) {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      if (value.trim() !== '') keywords.add(value.trim());
    }
  }
  if (keywords.size > 1) return 'Từ khóa tìm kiếm không hợp lệ';
  if (keywords.size === 1) kept.keyword = [...keywords][0];
  const textParams: readonly (readonly [string, string])[] = isCommon
    ? [
        ['ypflCode', 'Phân loại thuốc'],
        ['ypgg', 'Quy cách'],
        ['ycmc', 'Tên nhà sản xuất'],
        ['dlCode', 'Nhóm lớn'],
      ]
    : [['ypflCode', 'Phân loại thuốc']];
  for (const [name, label] of textParams) {
    const values = new Set<string>();
    for (const k of matchingKeys(payload, name.toLowerCase())) {
      const value = payload[k];
      if (value === undefined || value === null) continue;
      const normalized =
        typeof value === 'number' && Number.isFinite(value)
          ? String(value)
          : typeof value === 'string'
            ? value.trim()
            : null;
      if (normalized === null || normalized.length > 200) {
        return `Trường ${label} không hợp lệ`;
      }
      if (normalized !== '') values.add(normalized);
    }
    if (values.size > 1) return `Trường ${label} không hợp lệ`;
    if (values.size === 1) kept[name] = [...values][0];
  }
  // zt select gốc '' Tất cả/0 Vô hiệu/1 Hiệu lực; zxyfl select
  // tab yp '' Tất cả/01 Thuốc Tây/03 Thuốc Đông y (API ghi đè
  // dlCode bằng zxyfl nên hai mã lệch nhau là xung đột).
  const enumParams: readonly (readonly [string, string, readonly string[]])[] = [
    ['zt', 'Trạng thái hiệu lực', ['', '0', '1']],
    ...(isCommon
      ? [['zxyfl', 'Thuốc Đông - Tây y', ['', '01', '03']] as const]
      : []),
  ];
  for (const [name, label, allowed] of enumParams) {
    const values = new Set<string>();
    for (const k of matchingKeys(payload, name)) {
      const value = payload[k];
      if (value === undefined || value === null) continue;
      const normalized =
        value === 0 || value === 1
          ? String(value)
          : typeof value === 'string'
            ? value.trim()
            : null;
      if (normalized === null || !allowed.includes(normalized)) {
        return `Trường ${label} không hợp lệ`;
      }
      if (normalized !== '') values.add(normalized);
    }
    if (values.size > 1) return `Trường ${label} không hợp lệ`;
    if (values.size === 1) kept[name] = [...values][0];
  }
  if (
    kept.zxyfl !== undefined &&
    kept.dlCode !== undefined &&
    kept.zxyfl !== kept.dlCode
  ) {
    return 'Trường Thuốc Đông - Tây y không hợp lệ';
  }
  for (const [name, max] of [
    ['page', 2147483647],
    ['rows', 500],
  ] as const) {
    let found: number | null = null;
    for (const k of matchingKeys(payload, name)) {
      const value = payload[k];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
        return 'Tham số phân trang không hợp lệ';
      }
      if (found !== null && found !== parsed) {
        return 'Tham số phân trang không hợp lệ';
      }
      found = parsed;
    }
    if (found !== null) kept[name] = found;
  }
  keepOnly(kept);
  return null;
}

const ZT_PX: readonly FieldSpec[] = [
  { name: 'zt', label: 'Hiệu lực', kind: 'flag' },
  { name: 'px', label: 'Thứ tự', kind: 'int' },
];

/** A035 ChargeItemForm -> SysChargeItem_SubmitForm. */
export function validateSysChargeItemSubmit(
  payload: Record<string, unknown>,
): string | null {
  const fields: readonly FieldSpec[] = [
    { name: 'sfxmmc', label: 'Tên', kind: 'text', required: true },
    { name: 'sfxmCode', label: 'Mã', kind: 'text', required: true, key: true },
    { name: 'py', label: 'Mã đầu chữ', kind: 'text', required: true, key: true },
    {
      name: 'zfxz',
      label: 'Tính chất tự trả',
      kind: { enum: ['1', '4', '5', '6'] },
      required: true,
    },
    {
      name: 'jjcl',
      label: 'Chiến lược tính giá',
      kind: { enum: ['1', '2', '3'] },
      required: true,
    },
    { name: 'dj', label: 'Đơn giá', kind: 'decimal', required: true },
    { name: 'dw', label: 'Đơn vị', kind: 'text', required: true },
    { name: 'sfdlCode', label: 'Nhóm thu phí lớn', kind: 'text', required: true, key: true },
    {
      name: 'ybbz',
      label: 'Cờ BHYT',
      kind: { enum: ['0', '1'] },
      required: true,
    },
    {
      name: 'mzzybz',
      label: 'Cờ ngoại trú/nội trú',
      kind: { enum: ['0', '1', '2'] },
      required: true,
    },
    // ssdj required có điều kiện (trSSDJ hiện) — không ép cứng.
    { name: 'ssdj', label: 'Cấp phẫu thuật', kind: { enum: ['1', '2', '3', '4'] } },
    { name: 'ssbz', label: 'Cờ thực hiện', kind: 'flag' },
    { name: 'tsbz', label: 'Cờ đặc biệt', kind: 'flag' },
    { name: 'sfbz', label: 'Cờ thu phí', kind: 'flag' },
    { name: 'cxjje', label: 'Số tiền vượt giá trần', kind: 'decimal' },
    { name: 'zfbl', label: 'Tỷ lệ tự trả', kind: 'decimal' },
    { name: 'duration', label: 'Thời lượng (phút)', kind: 'int' },
    { name: 'dwjls', label: 'Số lượng đơn vị tính', kind: 'int' },
    // dot-2476: field tùy chọn chuỗi/mã form gốc (entity string).
    { name: 'gg', label: 'Quy cách', kind: 'clearableText' },
    { name: 'sccj', label: 'Nhà sản xuất', kind: 'clearableText' },
    { name: 'pzwh', label: 'Số đăng ký', kind: 'clearableText', key: true },
    { name: 'gjybdm', label: 'Mã BHYT quốc gia', kind: 'clearableText', key: true },
    { name: 'ybdm', label: 'Mã BHYT tỉnh', kind: 'clearableText', key: true },
    { name: 'gjybmc', label: 'Tên BHYT quốc gia', kind: 'clearableText' },
    { name: 'wjdm', label: 'Mã giá', kind: 'clearableText', key: true },
    { name: 'bz', label: 'Ghi chú', kind: 'clearableText' },
    { name: 'badlCode', label: 'Nhóm thu phí lớn của bệnh án', kind: 'clearableText', key: true },
    { name: 'zxks', label: 'Khoa thực hiện mặc định', kind: 'clearableText', key: true },
    { name: 'sqlx', label: 'Loại đăng ký', kind: 'clearableText', key: true },
    { name: 'nbdlCode', label: 'Nhóm thu phí lớn bảo hiểm nông nghiệp', kind: 'clearableText', key: true },
    { name: 'xnhybdm', label: 'Mã BHYT nông thôn mới', kind: 'clearableText', key: true },
    ...ZT_PX,
  ];
  const guard = guardFormSubmit(payload, 'sfxmId', 'hạng mục thu phí', fields);
  if (guard) return guard;
  const invalid = validateEntitySubmit(
    payload,
    'sfxmId',
    'hạng mục thu phí',
    fields,
  );
  if (invalid) return invalid;
  // dot-2504: tạo mới sfdlCode='13' JS gốc hiện trSSDJ và
  // thêm required cho ssdj; sửa vắng mặt giữ overlay cũ.
  const entity = payload.entity as Record<string, unknown>;
  if (
    payload.keyValue === undefined &&
    String(entity.sfdlCode ?? '') === '13' &&
    entity.ssdj === undefined
  ) {
    return 'Vui lòng nhập Cấp phẫu thuật';
  }
  return null;
}

/** A041 SysCommonChargeCategoryForm -> ChargeCategory_SubmitForm. */
export function validateChargeCategorySubmit(
  payload: Record<string, unknown>,
): string | null {
  const fields: readonly FieldSpec[] = [
    { name: 'dlmc', label: 'Tên', kind: 'text', required: true },
    { name: 'dlCode', label: 'Mã', kind: 'text', required: true, key: true },
    { name: 'py', label: 'Mã đầu chữ', kind: 'text', required: true, key: true },
    {
      name: 'dllb',
      label: 'Loại nhóm lớn',
      kind: { enum: ['1', '2', '3'] },
      required: true,
    },
    {
      name: 'fjCode',
      label: 'Phân loại sở thuộc',
      kind: { enum: ['1001', '1002', '1003', '1004', '1005', '1006', '1007'] },
      required: true,
    },
    {
      name: 'mzzybz',
      label: 'Cờ ngoại trú/nội trú',
      kind: { enum: ['0', '1', '2'] },
      required: true,
    },
    { name: 'sn', label: 'Thuế suất', kind: 'decimal' },
    // dot-2476: 3 select báo cáo/quyết toán form gốc.
    // dot-2504: fjmc là computed API suy từ fjCode — guard cắt
    // khỏi entity, không còn clearableText client khai.
    { name: 'mzprintreportcode', label: 'Nhóm lớn báo cáo ngoại trú', kind: 'clearableText', key: true },
    { name: 'mzprintbillcode', label: 'Nhóm lớn quyết toán ngoại trú', kind: 'clearableText', key: true },
    { name: 'reportdlcode', label: 'Nhóm lớn báo cáo chung', kind: 'clearableText', key: true },
    ...ZT_PX,
  ];
  const guard = guardFormSubmit(payload, 'dlId', 'nhóm thu phí lớn', fields, [
    'ParentId',
  ]);
  if (guard) return guard;
  const invalid = validateEntitySubmit(
    payload,
    'dlId',
    'nhóm thu phí lớn',
    fields,
  );
  if (invalid) return invalid;
  // ParentId tùy chọn: 0 = gốc (TreeRow gốc coi 0 là không cha).
  const entity = payload.entity as Record<string, unknown>;
  for (const key of matchingKeys(entity, 'parentid')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const parentId = parseIntValue(value);
    if (!Number.isInteger(parentId) || parentId < 0 || parentId > 2147483647) {
      return 'Trường Nhóm lớn cấp trên không hợp lệ';
    }
    entity[key] = parentId;
    // dot-2504: ParentId tự tham chiếu chặn tại BFF như API
    // Fail("Chọn nhóm lớn cấp trên sai").
    if (payload.keyValue !== undefined && parentId === payload.keyValue) {
      return 'Chọn nhóm lớn cấp trên sai';
    }
  }
  return null;
}

/**
 * dot-2487 review63 (A254/A257 + A253/A255/A256/A258): khóa họ
 * tần suất y lệnh chỉ là yzpcId/keyValue cấp cao nhất như
 * KeyInt(r,"yzpcId","keyValue") HOSP.API (ExtraToken không
 * phân biệt hoa/thường) — id/entity.yzpcId đơn độc không phải
 * khóa sửa (API tạo mới), khóa xung đột mơ hồ (API ưu tiên
 * yzpcId). Trả khóa nguyên dương, null = vắng (tạo mới),
 * undefined = lệch/xung đột. Chuẩn hóa payload.keyValue để
 * validateEntitySubmit nhận khóa case lệch.
 */
function frequencyKey(
  payload: Record<string, unknown>,
): number | null | undefined {
  let found: number | null = null;
  for (const lowerName of ['yzpcid', 'keyvalue'] as const) {
    for (const key of matchingKeys(payload, lowerName)) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
        return undefined;
      }
      if (found !== null && found !== parsed) return undefined;
      found = parsed;
    }
  }
  for (const key of matchingKeys(payload, 'id')) {
    const value = payload[key];
    if (value === undefined || value === null) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (found === null || parsed !== found) return undefined;
  }
  if (found !== null) payload.keyValue = found;
  return found;
}

/** A255 GetFormJson/A253 DeleteForm/A256 GetGridJson fail-closed. */
export function validateSysMedicalOrderFrequencyRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  // dot-2507: chỉ giữ tham số gốc (+ orgScope BFF cấp) như
  // SysChargeItem dot-2504 — field lạ/top rác không lên
  // upstream, keyword quá dài/page-rows rác không ép thầm,
  // entity.yzpcId kèm xóa (UI BaseCrud) phải khớp khóa.
  const orgScope = payload.orgScope;
  const keepOnly = (kept: Record<string, unknown>) => {
    for (const k of Object.keys(payload)) delete payload[k];
    Object.assign(payload, kept);
    if (orgScope !== undefined) payload.orgScope = orgScope;
  };
  if (action === 'SysMedicalOrderFrequency_GetGridJson') {
    const kept: Record<string, unknown> = {};
    const keywords = new Set<string>();
    for (const lowerName of ['keyword', 'key'] as const) {
      for (const key of matchingKeys(payload, lowerName)) {
        const value = payload[key];
        if (value === undefined || value === null) continue;
        if (typeof value !== 'string' || value.trim().length > 200) {
          return 'Từ khóa tìm kiếm không hợp lệ';
        }
        if (value.trim() !== '') keywords.add(value.trim());
      }
    }
    if (keywords.size > 1) return 'Từ khóa tìm kiếm không hợp lệ';
    if (keywords.size === 1) kept.keyword = [...keywords][0];
    for (const [name, max] of [
      ['page', 2147483647],
      ['rows', 500],
    ] as const) {
      let found: number | null = null;
      for (const k of matchingKeys(payload, name)) {
        const value = payload[k];
        if (value === undefined || value === null) continue;
        if (typeof value === 'string' && value.trim() === '') continue;
        const parsed =
          typeof value === 'number'
            ? value
            : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
              ? Number(value.trim())
              : Number.NaN;
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
          return 'Tham số phân trang không hợp lệ';
        }
        if (found !== null && found !== parsed) {
          return 'Tham số phân trang không hợp lệ';
        }
        found = parsed;
      }
      if (found !== null) kept[name] = found;
    }
    keepOnly(kept);
    return null;
  }
  const key = frequencyKey(payload);
  if (key === null || key === undefined) {
    return 'Bản ghi tần suất y lệnh không hợp lệ';
  }
  if (isPlainRecord(payload.entity)) {
    for (const k of matchingKeys(payload.entity, 'yzpcid')) {
      const value = payload.entity[k];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      if (parseIntValue(value) !== key) {
        return 'Bản ghi tần suất y lệnh không hợp lệ';
      }
    }
  }
  keepOnly({ keyValue: key });
  return null;
}

/** A044/A258 SysMedicalOrderFrequencyForm -> SubmitForm. */
export function validateSysMedicalOrderFrequencySubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = frequencyKey(payload);
  if (editKey === undefined) return 'Bản ghi tần suất y lệnh không hợp lệ';
  if (isPlainRecord(payload.entity)) {
    for (const key of matchingKeys(payload.entity, 'yzpcid')) {
      const value = payload.entity[key];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = parseIntValue(value);
      if (editKey === null || parsed !== editKey) {
        return 'Bản ghi tần suất y lệnh không hợp lệ';
      }
    }
  }
  // dot-2487: trang thường Form gốc zxzqdw select 1 ngày/2 giờ/
  // 3 Phút + zbz select 1 Có/0 Không nên ép enum; thư viện chung
  // A044 hai trường là input text required và BFF đã cấp
  // orgScope="*" theo marker libraryScope nên giữ scalar như
  // dot-2457 (không chặn bản ghi chung cũ ngoài option).
  const isCommonLibrary = payload.orgScope === '*';
  const fields: readonly FieldSpec[] = [
      { name: 'yzpcmc', label: 'Tên tần suất', kind: 'text', required: true },
      { name: 'yzpcmcsm', label: 'Mô tả tên', kind: 'text', required: true },
      { name: 'yzpcCode', label: 'Mã', kind: 'text', required: true, key: true },
      { name: 'zxcs', label: 'Số lần thực hiện', kind: 'nonNegInt', required: true },
      { name: 'zxzq', label: 'Chu kỳ thực hiện', kind: 'nonNegInt', required: true },
      {
        name: 'zxzqdw',
        label: 'Đơn vị thời gian chu kỳ thực hiện',
        kind: isCommonLibrary ? 'scalar' : { enum: ['1', '2', '3'] },
        required: true,
      },
      {
        name: 'zbz',
        label: 'Cờ tuần',
        kind: isCommonLibrary ? 'scalar' : { enum: ['1', '0'] },
        required: true,
      },
      { name: 'zxsj', label: 'Thời gian thực hiện', kind: 'text', required: true },
      ...ZT_PX,
  ];
  // dot-2507: guard cắt audit/identity/field lạ + top rác,
  // trùng field khác hoa/thường lệch chặn; khóa chỉ
  // yzpcId/keyValue (id đơn độc đã chặn ở frequencyKey trên).
  const guard = guardFormSubmit(
    payload,
    'yzpcId',
    'tần suất y lệnh',
    fields,
    [],
    [],
    ['yzpcid', 'keyvalue'],
  );
  if (guard) return guard;
  return validateEntitySubmit(payload, 'yzpcId', 'tần suất y lệnh', fields, [
    'yzpcId',
  ]);
}

/** A042/A043 SysCommonMedicineAdd/SysCommonStuffAdd -> SubmitForm. */
export function validateSysMedicineSubmit(
  payload: Record<string, unknown>,
): string | null {
  // dot-2469: jxmc required gốc (floating chọn dạng bào chế
  // ghi jx+jxmc); UI Next gửi jx select. Kiểm trước
  // validateEntitySubmit (nó xóa explicit rỗng của field tùy
  // chọn): tạo mới thiếu cả hai hoặc sửa explicit rỗng cả
  // hai bị chặn, sửa vắng mặt giữ overlay cũ.
  if (isPlainRecord(payload.entity)) {
    const raw = payload.entity;
    const hasJx = ['jx', 'jxmc'].some((name) =>
      matchingKeys(raw, name).some(
        (key) => typeof raw[key] === 'string' && raw[key].trim() !== '',
      ),
    );
    const jxPresent =
      matchingKeys(raw, 'jx').length + matchingKeys(raw, 'jxmc').length > 0;
    const isEdit =
      (payload.keyValue !== undefined &&
        !(typeof payload.keyValue === 'string' && payload.keyValue.trim() === '')) ||
      matchingKeys(raw, 'ypid').some(
        (key) => !(typeof raw[key] === 'string' && raw[key].trim() === ''),
      );
    if (!hasJx && (jxPresent || !isEdit)) {
      return 'Vui lòng nhập Dạng bào chế';
    }
  }
  const fields: readonly FieldSpec[] = [
    { name: 'ypmc', label: 'Tên thuốc', kind: 'text', required: true },
    { name: 'py', label: 'Mã đầu chữ', kind: 'text', required: true, key: true },
    { name: 'dlCode', label: 'Nhóm lớn', kind: 'text', required: true, key: true },
    { name: 'ypCode', label: 'Mã thuốc', kind: 'text', required: true, key: true },
    { name: 'ypgg', label: 'Quy cách', kind: 'text', required: true },
    { name: 'jldw', label: 'Đơn vị liều', kind: 'text', required: true },
    { name: 'jl', label: 'Hệ số chuyển đổi liều', kind: 'decimal', required: true },
    { name: 'ybbz', label: 'Cờ BHYT', kind: { enum: ['0', '1'] }, required: true },
    {
      name: 'zfxz',
      label: 'Tính chất tự trả',
      kind: { enum: ['1', '4', '5', '6'] },
      required: true,
    },
    { name: 'lsj', label: 'Giá bán', kind: 'decimal', required: true },
    { name: 'zycldw', label: 'Đơn vị nội trú', kind: 'text', required: true },
    { name: 'mzcldw', label: 'Đơn vị ngoại trú', kind: 'text', required: true },
    { name: 'bzdw', label: 'Đơn vị đóng gói', kind: 'text', required: true },
    {
      name: 'jzlx',
      label: 'Loại ghi sổ khu bệnh',
      kind: { enum: ['1', '2'] },
      required: true,
    },
    {
      name: 'jybz',
      label: 'Cờ thuốc cơ bản',
      kind: { enum: ['1', '2', '3', '4'] },
      required: true,
    },
    // jx/jxmc: xem residual ở đầu file — có mặt phải đúng dạng.
    { name: 'jx', label: 'Dạng bào chế', kind: 'text', key: true },
    { name: 'jxmc', label: 'Dạng bào chế', kind: 'text' },
    { name: 'isKss', label: 'Kháng sinh', kind: { enum: ['0', '1'] } },
    { name: 'pfj', label: 'Giá bán buôn', kind: 'decimal' },
    { name: 'mrjl', label: 'Liều dùng mặc định', kind: 'decimal' },
    // dot-2469 (review 57, A276): JS gốc submitForm cả 3 form
    // thuốc/vật tư bắt zycls/mzcls/bzs nguyên dương
    // (/^[1-9]\d*$/) trước formValid — decimal tùy chọn cũ cho
    // tạo hệ số 0/lẻ/thiếu qua BFF.
    { name: 'zycls', label: 'Hệ số chuyển đổi nội trú', kind: 'posInt', required: true },
    { name: 'mzcls', label: 'Hệ số chuyển đổi ngoại trú', kind: 'posInt', required: true },
    { name: 'bzs', label: 'Hệ số chuyển đổi kho thuốc', kind: 'posInt', required: true },
    { name: 'dcxl', label: 'Giới hạn một lần', kind: 'decimal' },
    { name: 'mbxl', label: 'Giới hạn bệnh mạn tính', kind: 'decimal' },
    { name: 'cxjje', label: 'Giá trần BHYT', kind: 'decimal' },
    { name: 'zfbl', label: 'Tỷ lệ tự trả', kind: 'decimal' },
    // dot-2476: field tùy chọn chuỗi/mã form gốc (entity
    // string) + mzzybz enum select gốc.
    { name: 'ycmc', label: 'Tên nhà sản xuất', kind: 'clearableText' },
    { name: 'spm', label: 'Tên thương mại', kind: 'clearableText' },
    { name: 'pzwh', label: 'Số đăng ký', kind: 'clearableText', key: true },
    { name: 'gjybdm', label: 'Mã BHYT quốc gia', kind: 'clearableText', key: true },
    { name: 'gjybmc', label: 'Tên BHYT quốc gia', kind: 'clearableText' },
    { name: 'ybdm', label: 'Mã BHYT', kind: 'clearableText', key: true },
    { name: 'ybgg', label: 'Quy cách BHYT', kind: 'clearableText' },
    { name: 'bz', label: 'Ghi chú', kind: 'clearableText' },
    { name: 'zxdw', label: 'Đơn vị nhỏ nhất', kind: 'clearableText' },
    { name: 'ypflCode', label: 'Phân loại thuốc', kind: 'clearableText', key: true },
    { name: 'mrpc', label: 'Tần suất mặc định', kind: 'clearableText', key: true },
    { name: 'mryf', label: 'Cách dùng mặc định', kind: 'clearableText', key: true },
    { name: 'zbbz', label: 'Hình thức đấu thầu', kind: 'clearableText', key: true },
    { name: 'yptssx', label: 'Thuộc tính thuốc', kind: 'clearableText', key: true },
    { name: 'tsypbz', label: 'Cờ thuốc đặc biệt', kind: 'clearableText', key: true },
    { name: 'xnhybdm', label: 'Mã BHYT nông thôn mới', kind: 'clearableText', key: true },
    { name: 'djdw', label: 'Đơn vị định giá', kind: 'clearableText' },
    { name: 'ypbzdm', label: 'Mã đóng gói thuốc', kind: 'clearableText', key: true },
    { name: 'ypzsm', label: 'Số chuẩn thuốc quốc gia', kind: 'clearableText', key: true },
    // dot-2507: sfdlMc/ypflMc/mryfmc là computed JOIN của VO,
    // ybdj là ô hiển thị cxjje gốc — guard cắt scalar, không
    // còn clearableText client khai. kcyjz form thuốc thường
    // (int? xt_ypsx) trước đây lọt không kiểm.
    { name: 'kcyjz', label: 'Giá trị cảnh báo tồn kho', kind: 'int' },
    {
      name: 'mzzybz',
      label: 'Cờ ngoại trú/nội trú',
      kind: { enum: ['0', '1', '2'] },
    },
    ...ZT_PX,
  ];
  // dot-2507: guard cắt audit/identity/computed/field lạ +
  // top rác (giữ p/yfbmList/ypCode kèm gốc), khóa
  // keyValue/id/entity.ypId nhất quán, trùng field khác
  // hoa/thường lệch chặn; kssId là extra entity gốc.
  const guard = guardFormSubmit(
    payload,
    'ypId',
    'thuốc/vật tư',
    fields,
    ['kssId'],
    ['p', 'yfbmList', 'ypCode'],
  );
  if (guard) return guard;
  const invalid = validateEntitySubmit(payload, 'ypId', 'thuốc/vật tư', fields);
  if (invalid) return invalid;

  const entity = payload.entity as Record<string, unknown>;
  // dot-2507: ypCode cấp cao nhất gốc là $("#ypCode").val()
  // kèm ủy quyền khoa dược — lệch dạng/lệch entity.ypCode
  // không ủy quyền nhầm mã khác.
  for (const key of matchingKeys(payload, 'ypcode')) {
    const value = payload[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Vui lòng nhập Mã thuốc';
    }
    if (
      typeof entity.ypCode === 'string' &&
      entity.ypCode !== value.trim()
    ) {
      return 'Trường Mã thuốc không hợp lệ';
    }
    if (key !== 'ypCode') delete payload[key];
    payload.ypCode = value.trim();
  }
  // dot-2469: p ủy quyền khoa dược kèm SubmitForm (gốc
  // AssembleEmpowermentPharmacyDepartment trả mảng mã hoặc
  // false khi không chọn) — lệch dạng không lọt PList ép
  // lặng lẽ; false = không ủy quyền như gốc, bỏ khỏi payload.
  const empowermentError = validateEmpowermentList(payload, false);
  if (empowermentError) return empowermentError;
  const isKssKey = matchingKeys(entity, 'iskss')[0];
  const isKss = isKssKey ? String(entity[isKssKey]) : '';
  const kssIdKeys = matchingKeys(entity, 'kssid');
  // kssId='' là giá trị UI gửi khi isKss=0 (xóa liên kết kháng
  // sinh như postData gốc) nên giữ nguyên; có giá trị phải là
  // Id nguyên dương từ SubmitKssForm.
  let hasKssId = false;
  for (const key of kssIdKeys) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') continue;
    const id = parseIntValue(value);
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
      return 'Trường Kháng sinh không hợp lệ';
    }
    entity[key] = String(id);
    hasKssId = true;
  }
  if (isKss === '1' && !hasKssId) {
    // Sửa vắng mặt kssId giữ overlay cũ; tạo mới/explicit rỗng
    // mà isKss=1 là thiếu phân loại kháng sinh cấp 1 gốc.
    const isEdit =
      payload.keyValue !== undefined || matchingKeys(entity, 'ypid').length > 0;
    if (kssIdKeys.length > 0 || !isEdit) {
      return 'Vui lòng nhập Phân loại kháng sinh cấp 1';
    }
  }
  return null;
}

/**
 * SysMedicine_SubmitKssForm: chỉ gọi khi isKss=1 (SaveKss gốc)
 * nên kssLevel1TypeId (kssType1) bắt buộc khi tạo mới.
 */
export function validateSysMedicineKssSubmit(
  payload: Record<string, unknown>,
): string | null {
  const invalid = validateEntitySubmit(payload, 'Id', 'kháng sinh', [
    {
      name: 'kssLevel1TypeId',
      label: 'Phân loại kháng sinh cấp 1',
      kind: 'posInt',
      required: true,
    },
    { name: 'kssLevel2TypeId', label: 'Phân loại kháng sinh cấp 2', kind: 'posInt' },
    { name: 'qxjb', label: 'Cấp quyền kháng sinh', kind: { enum: ['0', '1', '2'] } },
    { name: 'kp', label: 'Bình rỗng', kind: { enum: ['0', '1'] } },
    { name: 'jlfwBegin', label: 'Liều một lần từ', kind: 'decimal' },
    { name: 'jlfwEnd', label: 'Liều một lần đến', kind: 'decimal' },
    { name: 'pcfwBegin', label: 'Phạm vi tần suất từ', kind: 'decimal' },
    { name: 'pcfwEnd', label: 'Phạm vi tần suất đến', kind: 'decimal' },
    { name: 'DDDnum', label: 'Giá trị DDD', kind: 'decimal' },
    { name: 'xj', label: 'Hiệu giá (mg)', kind: 'decimal' },
    { name: 'DDDdw', label: 'Đơn vị DDD', kind: 'text' },
    { name: 'kssjldw', label: 'Đơn vị liều kháng sinh (g)', kind: 'text' },
  ]);
  if (invalid) return invalid;
  const entity = payload.entity as Record<string, unknown>;
  // dot-2688: decimal nay là chuỗi canonical chính xác —
  // so khoảng liều trên chữ số, không qua Number làm tròn
  // (1.000...01 > 1 phải chặn như khoảng đảo thường).
  const num = (name: string): string | undefined => {
    const key = matchingKeys(entity, name)[0];
    return key && typeof entity[key] === 'string'
      ? (entity[key] as string)
      : undefined;
  };
  const greater = (a: string, b: string): boolean => {
    const [ai, af = ''] = a.split('.');
    const [bi, bf = ''] = b.split('.');
    if (ai.length !== bi.length) return ai.length > bi.length;
    if (ai !== bi) return ai > bi;
    const len = Math.max(af.length, bf.length);
    return af.padEnd(len, '0') > bf.padEnd(len, '0');
  };
  const pairs: [string, string, string][] = [
    ['jlfwbegin', 'jlfwend', 'Liều kháng sinh một lần, liều tối thiểu không được lớn hơn liều tối đa!'],
    ['pcfwbegin', 'pcfwend', 'Phạm vi tần suất kháng sinh, giá trị tối thiểu không được lớn hơn giá trị tối đa!'],
  ];
  for (const [begin, end, message] of pairs) {
    const a = num(begin);
    const b = num(end);
    if (a !== undefined && b !== undefined && greater(a, b)) return message;
  }
  return null;
}

/** dot-2469: danh sách mã khoa dược p/yfbmList — mảng chuỗi
 * không trắng, không trùng, tối đa 500; chuẩn hóa về payload.p
 * và bỏ alias. required=false (kèm SubmitForm): vắng mặt/false
 * gốc = không ủy quyền; required=true (SubmitEmpowerment):
 * vắng/rỗng bị chặn thay Success giả backend (epds rỗng trả
 * "" -> Ok). Hai alias cùng có mặt phải giống nhau. */
function validateEmpowermentList(
  payload: Record<string, unknown>,
  required: boolean,
): string | null {
  const lists: string[][] = [];
  for (const name of ['p', 'yfbmlist']) {
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (value === false && !required) {
        delete payload[key];
        continue;
      }
      if (!Array.isArray(value)) {
        return 'Vui lòng chọn khoa dược được ủy quyền';
      }
      if (value.length > 500) {
        return 'Mỗi lần chỉ ủy quyền tối đa 500 khoa dược.';
      }
      const seen = new Set<string>();
      const normalized: string[] = [];
      for (const raw of value) {
        if (typeof raw !== 'string' || raw.trim() === '') {
          return 'Danh sách khoa dược được ủy quyền không hợp lệ';
        }
        const code = raw.trim();
        // dot-2688: trùng khác hoa/thường chặn như trùng đúng
        // tên (core strict dot-2675), tier1 action riêng cũng vậy.
        if (seen.has(code.toLowerCase())) {
          return 'Danh sách khoa dược được ủy quyền bị trùng lặp';
        }
        seen.add(code.toLowerCase());
        normalized.push(code);
      }
      lists.push(normalized);
      delete payload[key];
    }
  }
  if (lists.length === 0) {
    return required ? 'Vui lòng chọn khoa dược được ủy quyền' : null;
  }
  const [first, ...rest] = lists;
  if (rest.some((l) => l.length !== first.length || l.some((v, i) => v !== first[i]))) {
    return 'Danh sách khoa dược được ủy quyền không hợp lệ';
  }
  if (required && first.length === 0) {
    return 'Vui lòng chọn khoa dược được ủy quyền';
  }
  payload.p = first;
  return null;
}

/** dot-2469 (review 57, A276/A465): ủy quyền khoa dược riêng
 * — gốc chỉ gọi từ form thuốc với keyValue/ypCode của dòng đã
 * chọn + checkbox khoa dược; API không kiểm nên gọi thẳng
 * /api/base keyValue/ypCode rác, p vắng/rỗng/trùng vẫn
 * Success giả hoặc lọt PDS. Ép keyValue nguyên dương, ypCode
 * không trắng, p 1..500 mã duy nhất phía server. */
export function validateSysMedicineEmpowermentSubmit(
  payload: Record<string, unknown>,
): string | null {
  const keyKeys = matchingKeys(payload, 'keyvalue');
  const keyValue = keyKeys.length === 1 ? parseIntValue(payload[keyKeys[0]]) : Number.NaN;
  if (!Number.isInteger(keyValue) || keyValue <= 0 || keyValue > 2147483647) {
    return 'Bản ghi thuốc không hợp lệ';
  }
  payload.keyValue = keyValue;
  const codeKeys = matchingKeys(payload, 'ypcode');
  const ypCode =
    codeKeys.length === 1 && typeof payload[codeKeys[0]] === 'string'
      ? (payload[codeKeys[0]] as string).trim()
      : '';
  if (!ypCode) return 'Vui lòng nhập Mã thuốc';
  payload.ypCode = ypCode;
  return validateEmpowermentList(payload, true);
}

const SYNC_TYPES = new Set(['yp', 'sfdl', 'hc', 'sfxm', 'yzpc']);
const SYNC_AUDIT_FIELDS = new Set([
  'organizeid', 'toporganizeid', 'creatorcode', 'createtime',
  'lastmodifiercode', 'lastmodifytime', 'usercode', 'username',
  'rygh', 'userid', 'staffid', 'deptcode', 'deptname',
  'isroot', 'isadministrator', 'ishospadministrator',
]);

/**
 * CommonLibrary_Sync: Type + idList 1..500 nguyên dương, không trùng.
 * dot-2594 review99 A371: Type/idList trùng khác case trước đây
 * chỉ đọc một khóa, khóa còn lại + field lạ lọt upstream (API
 * bind không phân biệt case lấy khóa cuối); nay field lạ chặn,
 * audit/identity cắt, trùng khác case phải khớp giá trị đã
 * chuẩn hoá rồi gộp về một khóa canonical Type/idList.
 */
export function validateCommonLibrarySync(
  payload: Record<string, unknown>,
): string | null {
  for (const key of Object.keys(payload)) {
    const lower = key.toLowerCase();
    if (lower !== 'type' && lower !== 'idlist' && !SYNC_AUDIT_FIELDS.has(lower)) {
      return 'Tham số đồng bộ thư viện chung không hợp lệ';
    }
    if (SYNC_AUDIT_FIELDS.has(lower)) delete payload[key];
  }
  let type: string | null = null;
  for (const key of matchingKeys(payload, 'type')) {
    const value =
      typeof payload[key] === 'string' ? (payload[key] as string).trim() : '';
    if (!SYNC_TYPES.has(value)) return 'Loại đồng bộ thư viện chung không hợp lệ';
    if (type !== null && type !== value) {
      return 'Loại đồng bộ thư viện chung không hợp lệ';
    }
    type = value;
  }
  if (type === null) return 'Loại đồng bộ thư viện chung không hợp lệ';

  let normalized: number[] | null = null;
  for (const key of matchingKeys(payload, 'idlist')) {
    const idList = payload[key];
    if (!Array.isArray(idList) || idList.length === 0) {
      return 'Vui lòng chọn mục cần đồng bộ';
    }
    if (idList.length > 500) return 'Mỗi lần chỉ đồng bộ tối đa 500 mục.';
    const seen = new Set<number>();
    const current: number[] = [];
    for (const raw of idList) {
      const id = parseIntValue(raw);
      if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
        return 'Danh sách mục đồng bộ không hợp lệ';
      }
      if (seen.has(id)) return 'Danh sách mục đồng bộ bị trùng lặp';
      seen.add(id);
      current.push(id);
    }
    if (
      normalized !== null &&
      (normalized.length !== current.length ||
        normalized.some((id, i) => id !== current[i]))
    ) {
      return 'Danh sách mục đồng bộ không hợp lệ';
    }
    normalized = current;
  }
  if (normalized === null) return 'Vui lòng chọn mục cần đồng bộ';
  for (const key of Object.keys(payload)) delete payload[key];
  payload.Type = type;
  payload.idList = normalized;
  return null;
}
