/**
 * dot-2574 review vòng 92 slice 2 (X-22/X-23, họ ChargeItem ghi
 * tiếp theo sau ReportManagement dot-2566 + Consult dot-2568 +
 * Application/ModuleButton auth-organize dot-2571):
 * SysChargeItem_SubmitForm đã guard cắt audit/identity/computed +
 * alias xung đột ở dot-2504, còn 2 action ghi
 * SysChargeItem_UpdateZt + SysChargeItem_SaveYbblValue mới có
 * validator dot-2468 (khóa nguyên dương, zt 0/1, entityList
 * không rỗng, tỉ lệ 0-100) nhưng chưa audit-prune/alias.
 *
 * Đối chiếu gốc: Web SysChargeItemController.SaveYbblValue(
 * List<Sh_YbfyxzblEntity> entity, string xmbm, string xmmc) với
 * OrganizeId/rygh từ phiên; Index toggleZt theo sfxmId. HOSP.API
 * BaseController.Settlement: UpdateZt PInt(r,"sfxmId","keyValue")
 * + P(r,"zt") ghi zt + LastModifyTime=Now; SaveYbblValue
 * ExtraToken(r,"entityList") ?? ("list") ?? ("data"), token
 * không phải JArray -> list rỗng, rồi service
 * SysChargeItemDmnService.SaveYbblValue xóa toàn bộ Sh_Ybfyxzbl
 * zt='1' của (xmcode=xmbm, OrganizeId phiên) rồi insert từng
 * dòng, ghi đè xmcode/xmmc/OrganizeId/zt='1'/CreateTime/
 * CreatorCode từ param + phiên — nhưng KHÔNG ghi đè Id (PK),
 * LastModifierCode, LastModifyTime của dòng client gửi. UI Next
 * BaseDot160Tools gửi {xmbm,xmmc,entityList:[{Code,xmcode,xmmc,
 * xzId,xzmc,zfbl,fyxe,cxbl}]} (spread dòng GetYbbxblData),
 * rowAction UpdateZt gửi {keyValue:sfxmId, zt:'0'/'1'}.
 *
 * Lệch thật tại base: ExtraToken/P/PInt lấy khóa đầu không phân
 * biệt hoa/thường theo thứ tự JSON, trong khi validator dot-2468
 * chỉ đọc đúng case entityList/xmbm/xmmc/sfxmId/keyValue/zt —
 * {EntityList:[], entityList:[hợp lệ]} qua BFF rồi API lấy token
 * rỗng đầu tiên -> xóa sạch cấu hình tỉ lệ, insert 0 dòng
 * (vắng/rỗng list thành xóa lặng qua alias); {list:[]} cạnh
 * entityList hợp lệ cũng mơ hồ đích list; XMBM/xmbm lệch giá trị
 * chuyển đích xóa/ghi sang hạng mục khác tùy thứ tự khóa;
 * sfxmId/keyValue (kể cả khác hoa/thường) lệch nhau validator cũ
 * nhận cả hai, API chỉ dùng sfxmId; dòng kèm Id/zt/xmcode/audit/
 * identity/field lạ lọt nguyên (Id trùng PK, LastModifierCode/
 * LastModifyTime giả mạo audit), xzId trùng insert trùng dòng
 * cùng tính chất, top-level kèm entity/scopeOrganizeId/page/rows
 * lọt tới API (sanitize toàn cục chỉ cắt một phần identity).
 *
 * Validator này chạy TRƯỚC validator dot-2468 trong dispatch:
 * chuẩn hóa canonical + allowlist đúng param gốc từng action
 * (UpdateZt {sfxmId,zt}; SaveYbbl {xmbm,xmmc,entityList:[{xzId,
 * xzmc,zfbl,fyxe,cxbl}]}), cắt phần còn lại gồm scopeOrganizeId
 * (ghi luôn theo tổ chức phiên), giữ orgScope nếu BFF đã cấp
 * (sanitize đã bỏ orgScope client khai). Alias mọi hoa/thường +
 * list/list/data vẫn nhận như API gốc nhưng mọi khóa cùng trường
 * phải khớp giá trị đã chuẩn hóa, lệch = mơ hồ chặn; list vắng
 * mặt/rỗng/không mảng chặn (không xóa lặng); xzId trùng không
 * phân biệt hoa/thường chặn (lưới gốc 1 dòng/tính chất). Hàm sửa
 * payload đã sanitize, trả lỗi tiếng Việt hoặc null khi hợp lệ;
 * action ngoài họ trả null, không sửa payload. Validator
 * dot-2468 phía sau vẫn kiểm lại khóa/zt/tỉ lệ (phòng thủ 2 lớp).
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

const DECIMAL_RE = /^\d+(\.\d+)?$/;

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerNames: readonly string[],
): string[] {
  return Object.keys(record).filter((k) =>
    lowerNames.includes(k.toLowerCase()),
  );
}

/**
 * Mã không trắng, không khoảng trắng/phẩy bên trong, trim.
 * dot-2706 review129: xzId/xmbm qua isBadKeyText như mọi FK
 * (trước chỉ /[\s,]/ nên zero-width/fullwidth/ẩn lọt).
 */
function codeText(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (trimmed === '' || isBadKeyText(trimmed)) return null;
  return trimmed;
}

/** Tên bắt buộc chuỗi không trắng, trim (khoảng trắng trong giữ). */
function nameText(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  return trimmed === '' ? null : trimmed;
}

/** Khóa nguyên dương int32 (số hoặc chuỗi số, như PInt gốc). */
function posInt(v: unknown): number | null {
  const n =
    typeof v === 'number'
      ? v
      : typeof v === 'string' && /^\+?\d+$/.test(v.trim())
        ? Number(v.trim())
        : Number.NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

/** Chỉ giữ các khóa canonical (+ orgScope BFF cấp) trong payload. */
function keepOnly(
  payload: Record<string, unknown>,
  kept: Record<string, unknown>,
): void {
  const orgScope = payload.orgScope;
  for (const k of Object.keys(payload)) delete payload[k];
  Object.assign(payload, kept);
  if (orgScope !== undefined) payload.orgScope = orgScope;
}

function validateUpdateZt(payload: Record<string, unknown>): string | null {
  // dot-2659 review120: alias gấp padded/fullwidth của khóa/
  // zt/audit chặn fail-closed thay vì cắt lặng (alias-guard).
  if (
    hasFoldedAliasKey(
      payload,
      new Set(['sfxmid', 'keyvalue', 'zt']),
    )
  ) {
    return 'Bản ghi hạng mục thu phí không hợp lệ';
  }
  let key: number | null = null;
  for (const k of matchingKeys(payload, ['sfxmid', 'keyvalue'])) {
    const parsed = posInt(payload[k]);
    if (parsed === null) return 'Bản ghi hạng mục thu phí không hợp lệ';
    if (key !== null && key !== parsed) {
      return 'Bản ghi hạng mục thu phí không hợp lệ';
    }
    key = parsed;
  }
  if (key === null) return 'Bản ghi hạng mục thu phí không hợp lệ';

  let zt: string | null = null;
  for (const k of matchingKeys(payload, ['zt'])) {
    const v = payload[k];
    const text =
      typeof v === 'string'
        ? v.trim()
        : typeof v === 'number' && Number.isInteger(v)
          ? String(v)
          : '';
    if (text !== '0' && text !== '1') return 'Trường Hiệu lực không hợp lệ';
    if (zt !== null && zt !== text) return 'Trường Hiệu lực không hợp lệ';
    zt = text;
  }
  if (zt === null) return 'Trường Hiệu lực không hợp lệ';

  keepOnly(payload, { sfxmId: key, zt });
  return null;
}

/**
 * dot-2683 review125 X-22: decimal .NET tối đa 29 chữ số ý
 * nghĩa (tiền lệ project-submit isDecimalText); chuỗi dài hơn
 * qua Number() mất chính xác/String() ra '1e+30', số JSON dạng
 * mũ (1e21/1e-7) cũng vậy — fail-closed như tier1.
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

const RATE_FIELDS = [
  { name: 'zfbl', label: 'Tỷ lệ tự trả (%)' },
  { name: 'fyxe', label: 'Hạn mức phí' },
  { name: 'cxbl', label: 'Tỷ lệ vượt hạn (%)' },
] as const;

/** Chuẩn hóa 1 dòng tỉ lệ về allowlist gốc; null khi lệch. */
function normalizeRow(
  row: unknown,
): { row: Record<string, unknown>; xzId: string } | { error: string } {
  if (!isPlainRecord(row)) return { error: 'Dòng tỉ lệ BHYT không hợp lệ' };
  if (
    hasFoldedAliasKey(
      row,
      new Set(['xzid', 'xzmc', 'zfbl', 'fyxe', 'cxbl']),
    )
  ) {
    return { error: 'Dòng tỉ lệ BHYT không hợp lệ' };
  }
  const out: Record<string, unknown> = {};

  let xzId: string | null = null;
  for (const k of matchingKeys(row, ['xzid'])) {
    const parsed = codeText(row[k]);
    if (parsed === null) return { error: 'Dòng tỉ lệ BHYT không hợp lệ' };
    if (xzId !== null && xzId !== parsed) {
      return { error: 'Dòng tỉ lệ BHYT không hợp lệ' };
    }
    xzId = parsed;
  }
  if (xzId === null) return { error: 'Dòng tỉ lệ BHYT không hợp lệ' };
  out.xzId = xzId;

  let xzmc: string | null = null;
  for (const k of matchingKeys(row, ['xzmc'])) {
    const parsed = nameText(row[k]);
    if (parsed === null) return { error: 'Dòng tỉ lệ BHYT không hợp lệ' };
    if (xzmc !== null && xzmc !== parsed) {
      return { error: 'Dòng tỉ lệ BHYT không hợp lệ' };
    }
    xzmc = parsed;
  }
  if (xzmc === null) return { error: 'Dòng tỉ lệ BHYT không hợp lệ' };
  out.xzmc = xzmc;

  for (const field of RATE_FIELDS) {
    let seen: string | null = null;
    let kept: unknown;
    for (const k of matchingKeys(row, [field.name])) {
      const v = row[k];
      const text =
        typeof v === 'number'
          ? String(v)
          : typeof v === 'string'
            ? v.trim()
            : '';
      const n =
        typeof v === 'number'
          ? v
          : DECIMAL_RE.test(text)
            ? Number(text)
            : Number.NaN;
      // dot-2683 review125 X-22: tỉ lệ >29 chữ số ý nghĩa bị
      // decimal .NET làm tròn lặng — fail-closed.
      // dot-2688: trần 100 so chính xác trên chữ số —
      // 100.000...01 không bị Number làm tròn về 100.
      const canonical = canonicalDecimalText(text);
      const intPart = canonical.split('.')[0];
      const over100 =
        intPart.length > 3 ||
        (intPart.length === 3 && intPart !== '100') ||
        (canonical.startsWith('100.') && /[1-9]/.test(canonical.slice(4)));
      if (
        !Number.isFinite(n) ||
        n < 0 ||
        over100 ||
        !isDecimalText29(text)
      ) {
        return { error: `${field.label} phải là số từ 0 đến 100` };
      }
      if (seen !== null && seen !== canonical) {
        return { error: `${field.label} phải là số từ 0 đến 100` };
      }
      seen = canonical;
      kept = typeof v === 'string' ? v.trim() : v;
    }
    if (seen === null) {
      return { error: `${field.label} phải là số từ 0 đến 100` };
    }
    out[field.name] = kept;
  }

  return { row: out, xzId };
}

function validateSaveYbbl(payload: Record<string, unknown>): string | null {
  if (
    hasFoldedAliasKey(
      payload,
      new Set(['xmbm', 'xmmc', 'entitylist', 'list', 'data']),
    )
  ) {
    return 'Bản ghi hạng mục thu phí không hợp lệ';
  }
  let xmbm: string | null = null;
  for (const k of matchingKeys(payload, ['xmbm'])) {
    const parsed = codeText(payload[k]);
    if (parsed === null) return 'Vui lòng nhập Mã hạng mục phí';
    if (xmbm !== null && xmbm !== parsed) {
      return 'Bản ghi hạng mục thu phí không hợp lệ';
    }
    xmbm = parsed;
  }
  if (xmbm === null) return 'Vui lòng nhập Mã hạng mục phí';

  let xmmc: string | null = null;
  for (const k of matchingKeys(payload, ['xmmc'])) {
    const parsed = nameText(payload[k]);
    if (parsed === null) return 'Vui lòng nhập Tên hạng mục phí';
    if (xmmc !== null && xmmc !== parsed) {
      return 'Bản ghi hạng mục thu phí không hợp lệ';
    }
    xmmc = parsed;
  }
  if (xmmc === null) return 'Vui lòng nhập Tên hạng mục phí';

  // Mọi alias list API gốc đọc (entityList/list/data, mọi hoa/
  // thường) đều phải là mảng không rỗng và khớp nhau sau chuẩn
  // hóa — alias rỗng/lệch cạnh list hợp lệ là mơ hồ đích xóa/ghi.
  const listKeys = matchingKeys(payload, ['entitylist', 'list', 'data']);
  if (listKeys.length === 0) return 'Chưa có dòng tỉ lệ BHYT để lưu';
  let entityList: Record<string, unknown>[] | null = null;
  for (const k of listKeys) {
    const list = payload[k];
    if (!Array.isArray(list) || list.length === 0) {
      return 'Chưa có dòng tỉ lệ BHYT để lưu';
    }
    const rows: Record<string, unknown>[] = [];
    const seenXzIds = new Set<string>();
    for (const rawRow of list) {
      const normalized = normalizeRow(rawRow);
      if ('error' in normalized) return normalized.error;
      const xzKey = normalized.xzId.toLowerCase();
      if (seenXzIds.has(xzKey)) return 'Dòng tỉ lệ BHYT không hợp lệ';
      seenXzIds.add(xzKey);
      rows.push(normalized.row);
    }
    if (
      entityList !== null &&
      JSON.stringify(entityList) !== JSON.stringify(rows)
    ) {
      return 'Dòng tỉ lệ BHYT không hợp lệ';
    }
    entityList = rows;
  }

  keepOnly(payload, { xmbm, xmmc, entityList });
  return null;
}

export function validateSysChargeItemAuditWrite(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'SysChargeItem_UpdateZt') return validateUpdateZt(payload);
  if (action === 'SysChargeItem_SaveYbblValue') {
    return validateSaveYbbl(payload);
  }
  return null;
}
