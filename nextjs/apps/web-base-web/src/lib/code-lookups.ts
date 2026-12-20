/**
 * dot-1433 — lookup tên cho mã BaseWeb còn nhãn "(mã)" (residual
 * dot-1417/1427), CHỈ khi có endpoint gốc trả Code→Name thật:
 *
 * - sys-items `type`: GetItemDetailsList trả Type = Sys_Items.Code,
 *   không kèm Name (SysItemExtendVO chỉ {Type, Items}; service
 *   SysConfigDmnService.GetItemDetailsList select Type = k.Code).
 *   Tên loại lấy từ ItemsType_GetTreeJson (BaseController.Sys2:
 *   Node(item.Id, item.Name, item.Code, …) → node {id, text=Name,
 *   value=Code}; gốc ItemsType tree cũng id/text/value như vậy).
 * - zxks (hạng mục thu phí): SysChargeItem/Form.cshtml "Khoa thực hiện
 *   mặc định" bindSelect /Department/GetTreeSelectJson?organizeId=<org
 *   của hạng mục>; DepartmentController gốc mặc định
 *   treeidFieldName="Code" → node id=Code khoa, text=Name khoa,
 *   GetValidListByOrg(organizeId). Backend parity
 *   Department_GetTreeSelectJson giữ đúng contract đó.
 * - zhxz (xt_xjzffs): KHÔNG lookup được — entity chỉ ghi "Tính chất
 *   tài khoản", form/grid SysForCashPay gốc không có field/formatter
 *   zhxz, code Sett chỉ so zhxz == 'a' (lọc phương thức dùng chung)
 *   hoặc == mã tính chất tài khoản bệnh nhân; không dictionary nhãn
 *   nào cho cột này, EnumXTZHXZ là của xt_zh/xt_brzh (bảng khác).
 *   Giữ mã + nhãn "(mã)", không bịa "Tất cả/Chung" cho 'a'.
 *
 * Chỉ hiển thị: payload/form/submit không đổi. Mã không tra được (lookup
 * lỗi/rỗng, mã lạ, trùng mã khác tên) giữ nguyên mã thô; rỗng → "—".
 *
 * dot-1506 — chi tiết thuốc/thu phí (Manage VO chỉ trả mã):
 * - jx: SysMedicineAdd.cshtml ô jxmc floating selector
 *   /SysMedicineFormulation/GetListSelectJson, chọn ghi jx=jxCode,
 *   hiện jxmc; repo GetValidList xt_ypjx zt='1' {jxCode, jxmc}.
 * - dlCode (thuốc) + sfdlCode (hạng mục): form gốc bindSelect
 *   /ChargeCategory/GetTreeSelectJson?organizeId=<org của bản ghi>,
 *   mặc định treeidFieldName="Code" → node {id=dlCode, text=dlmc};
 *   backend parity giữ contract, GetValidList org + zt='1'.
 * - yfCode: entity SysMedicine "Cách dùng thuốc"; gốc GetUsageFloat
 *   xt_ypyf zt='1' {yfCode, yfmc} (selector mryfmc cùng nguồn).
 * - ypflCode: SysMedicineAdd.cshtml ô ypflMc floating selector
 *   /SysMedicineClassification/GetListSelectJson, chọn ghi
 *   ypflCode, hiện ypflmc; repo GetValidList xt_ypfl zt='1'.
 * - ypcd: int? không comment/form selector/dictionary gốc tìm được
 *   → giữ "Xuất xứ (mã)", không đoán. flCode: nguồn tên
 *   SysChargeClassification_GetTreeSelectJson chưa trong allowlist
 *   BFF → không gọi, giữ mã. Mã của mục zt='0' không có trong
 *   GetValidList nên giữ mã thô (fail-soft trung thực).
 * dot-1533 đối chiếu lại cả hai, vẫn blocked, không mở allowlist:
 * - flCode: form gốc SysChargeItem/Form.cshtml KHÔNG có field
 *   flCode (chỉ sfdlCode/badlCode/nbdlCode/zxks/sqlx selector);
 *   endpoint gốc SysChargeClassificationController.GetTreeSelectJson
 *   + API parity SysChargeClassification_GetTreeSelectJson có thật
 *   (node id=value=flCode, text=flmc, GetValidList theo org) NHƯNG
 *   action chưa trong BASE_READ_ACTIONS → giữ "Mã phân loại" mã
 *   thô ở chi tiết, chờ parent/user duyệt mở allowlist riêng.
 * - ypcd: rà toàn repo (cs/cshtml) chỉ có entity int? không
 *   comment + SQL select/copy, không form field/selector/
 *   dictionary/enum nào → giữ "Xuất xứ (mã)", không bịa tên.
 * dot-1543 — sqlx (loại đăng ký hạng mục thu phí): form gốc
 * SysChargeItem/Form.cshtml <select> không required bindSelect
 * /ItemsData/GetSelectJson param code="ExamTypeID" → node
 * {id=Code, text=Name} (Sys_ItemsDetail zt='1', OrganizeId='*'
 * hoặc org bản ghi); action ItemsData_GetSelectJson đã allowlist
 * sẵn nên chi tiết tra tên fail-soft + form CRUD selector cùng
 * nguồn, payload giữ mã sqlx. flCode/ypcd/zhxz giữ nguyên.
 */

export type CodeNameMap = ReadonlyMap<string, string>;

function clean(v: unknown): string | null {
  // dot-2052: mã/tên lookup object/bool/không hữu hạn -> null để
  // lùi field kế/bỏ dòng/giữ '—', thay map khóa '[object Object]'
  // hoặc nhãn 'true'; chuỗi trim/số hữu hạn giữ.
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : null;
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s === '' ? null : s;
}

/**
 * Dựng map Code→Name từ node cây {id, text, value} hoặc entity
 * {Code, Name}. `codeFields` theo thứ tự ưu tiên (vd ItemsType node:
 * value=Code, id=Id nên phải lấy value trước; Department node:
 * id=value=Code). Trùng mã nhưng khác tên → bỏ mã đó khỏi map
 * (mơ hồ, giữ mã thô thay vì hiện tên có thể sai).
 */
export function buildCodeNameMap(
  rows: unknown,
  codeFields: readonly string[],
  nameFields: readonly string[],
): Map<string, string> {
  const map = new Map<string, string>();
  const ambiguous = new Set<string>();
  if (!Array.isArray(rows)) return map;
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const rec = row as Record<string, unknown>;
    let code: string | null = null;
    for (const f of codeFields) {
      code = clean(rec[f]);
      if (code) break;
    }
    let name: string | null = null;
    for (const f of nameFields) {
      name = clean(rec[f]);
      if (name) break;
    }
    if (!code || !name || ambiguous.has(code)) continue;
    const prev = map.get(code);
    if (prev !== undefined && prev !== name) {
      map.delete(code);
      ambiguous.add(code);
      continue;
    }
    map.set(code, name);
  }
  return map;
}

/** "Tên (mã)" khi tra được và tên khác mã; còn lại giữ mã; rỗng → "—". */
export function lookupLabel(code: unknown, names: CodeNameMap): string {
  const s = clean(code);
  if (s === null) return '—';
  const name = names.get(s);
  if (!name || name === s) return s;
  return `${name} (${s})`;
}

/**
 * Gắn `typeLabel` cho dòng sys-items (type = Sys_Items.Code) để cột
 * hiển thị/tìm kiếm theo tên loại; `type` gốc giữ nguyên.
 */
export function enrichSysItemTypeLabels<T extends { type: string }>(
  rows: readonly T[],
  names: CodeNameMap,
): Array<T & { typeLabel: string }> {
  return rows.map((r) => ({ ...r, typeLabel: lookupLabel(r.type, names) }));
}
