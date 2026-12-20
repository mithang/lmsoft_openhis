import { formatCellValue } from '@his-next/i18n';

/**
 * dot-1346: hàng trường/giá trị cho LookupPanel object-mode khi panel khai
 * `columns` tường minh — chỉ hiện đúng key đã khai theo thứ tự khai, nhãn
 * tiếng Việt của panel (không qua fieldLabel fallback 'Trường dữ liệu').
 * Key chấm (vd TemplateEntity.sfmbmc của SysChargeTemplateInfoVM) đi vào
 * object lồng; giá trị null/rỗng/object/mảng bị bỏ như nhánh cũ.
 *
 * dot-1371: mảng lồng nghiệp vụ gốc không còn bị nuốt —
 * - Mảng scalar (OpApplySubmitDTO.ssdm/ssmcn string[]: mã mọi phẫu thuật /
 *   tên phẫu thuật chính, OPApplyDmnService.GetOpApplybyApplyNo) nối ', '
 *   vào cột chính khi panel khai cột đó.
 * - Mảng object (RegistrationListVO/ApplyVO.ss List<ORApplyInfoExpandEntity>
 *   danh sách phẫu thuật theo px; SysChargeTemplateInfoVM.SysList hạng mục
 *   mẫu phí) hiện qua `nestedSections` whitelist cột nghiệp vụ — trường kỹ
 *   thuật/audit/denied của phần tử (OrganizeId/Id/CreatorCode/py...) không
 *   bao giờ lọt vì chỉ copy đúng key đã khai, giá trị scalar.
 */
export interface LookupColumn {
  key: string;
  label: string;
  /** dot-1403: formatter hiển thị riêng của cột (vd nhãn enum Pat); không khai -> format mặc định. Payload/filter/edit-delete không đổi. */
  format?: (value: unknown) => string;
  /**
   * dot-1649: opt-in cho cột mà giá trị rỗng có nghĩa nghiệp vụ chắc
   * chắn theo gốc .NET (left join chưa xếp/chưa đăng ký:
   * arrangeListSsztLabel/registrationListDjztLabel) — formatter được
   * gọi cả khi rỗng thay vì guard dot-1424 trả '—'/bỏ dòng. Cột không
   * khai cờ này giữ nguyên guard dot-1424/1445.
   */
  formatEmpty?: boolean;
}

export interface LookupNestedSection {
  key: string;
  title: string;
  columns: LookupColumn[];
}

/**
 * dot-1424 (residual verify dot-1403): ô rỗng của cột có `format` phải
 * nhất quán với cột không format — `cell()` -> `formatCellValue`
 * (@his-next/i18n) trả '—' cho null/undefined/''. Trước đây DataTable
 * array-mode gọi thẳng `c.format(r[key])` nên nhãn Pat/cyfs trả
 * 'Chưa có dữ liệu' lệch các ô kề. Chuỗi toàn khoảng trắng cũng là rỗng
 * (nhãn enum/dictionary đều trim mã); 0/false là giá trị thật (zybz=0,
 * cardtype=0) nên không rỗng. Object-mode giữ convention hiện hành của
 * cả cột format lẫn không format: bỏ dòng rỗng, không hiện '—'.
 *
 * dot-1445 (residual dot-1424): mảng rỗng [] lọt qua guard trên nên cột
 * không format array-mode hiện '[]' (`formatCellValue`: object ->
 * JSON.stringify) lệch '—' của ô rỗng kề; object rỗng {} cùng nhánh
 * JSON.stringify hiện '{}' nên cùng logic rỗng. Mảng/object có phần tử
 * giữ nguyên hiển thị cũ (JSON thô / format của cột). Mọi caller còn lại
 * (lookupObjectRows/lookupNestedRows/LookupPanel không columns) đều đã
 * kèm `typeof v !== 'object'` nên mở rộng này chỉ đổi columnCellText
 * array-mode, object/nested-mode bỏ dòng/khóa như cũ.
 */
export function isEmptyCellValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') {
    // Chỉ plain object (dữ liệu JSON từ API); Date/class instance không rỗng.
    const proto = Object.getPrototypeOf(value);
    return (proto === Object.prototype || proto === null) &&
      Object.keys(value).length === 0;
  }
  return false;
}

/**
 * dot-1551 (residual dot-1542): text ô hiển thị thường ngoài DataTable —
 * các nơi cũ `value ?? '—'` / `String(value ?? '—')` còn lọt ''/toàn
 * khoảng trắng (và [] -> '' qua String) trắng ô, lệch convention ô rỗng
 * '—' dot-1424/dot-1445/dot-1542. Giá trị thật giữ nguyên văn qua
 * String(value) như cũ (0/false là thật, không trim mã/tên thật).
 * Chỉ hiển thị; payload/filter/key không đổi.
 */
/** dot-2065: khóa dòng DataTable OrParity — Id/id qua guard identity
 * (chuỗi trim chặn 'Infinity'/'NaN', số hữu hạn) + index; Id rác
 * (mảng ['5']/object/bool/Infinity) lùi id thật phía sau, cả hai rác
 * thành 'row-<index>' thay String(r.Id ?? r.id ?? i) biến ['5']
 * thành khóa '5' giả / object thành '[object Object]' trùng mọi dòng.
 * Id=0 là thật, giữ '0-<index>'. */
export function orRowKey(
  row: Record<string, unknown> | null | undefined,
  index: number,
): string {
  const identity = (v: unknown): string => {
    if (typeof v === 'string') {
      const s = v.trim();
      return /^[+-]?(Infinity|NaN)$/.test(s) ? '' : s;
    }
    return typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  };
  const id = identity(row?.Id) || identity(row?.id);
  return id === '' ? `row-${index}` : `${id}-${index}`;
}

/**
 * dot-2070: text hiển thị tên/mã chỉ từ chuỗi thật + số hữu hạn —
 * object/mảng/bool/Infinity trước đây String(value) hiện
 * '[object Object]'/'a,b'/'true'/'Infinity' và chặn fallback thật ở
 * các helper dưới. Chuỗi thật 'Infinity' giữ nguyên văn. Riêng zt
 * bool .NET vẫn hợp lệ (userZtSuffix xử lý trước scalarText).
 */
function scalarText(value: unknown): string | null {
  if (typeof value === 'string') return value;
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : null;
}

function trimmedScalarText(value: unknown): string | null {
  const text = scalarText(value)?.trim();
  return text ? text : null;
}

export function plainCellText(value: unknown): string {
  const text = scalarText(value);
  return text === null || text.trim() === '' ? '—' : text;
}

/**
 * dot-1667: ô ngày/giờ ngoài DataTable (dashboard sssj lịch sắp xếp) —
 * plainCellText cũ hiện ISO thô '2026-…T…' lệch grid sap-xep qua
 * cell()->formatCellValue dd/MM/yyyy HH:mm:ss. Rỗng/toàn khoảng trắng
 * '—' như plainCellText (formatCellValue chỉ chặn ''), giá trị ngày
 * format như cột grid, giá trị không phải ISO giữ nguyên văn qua
 * formatCellValue. Chỉ hiển thị; payload/filter/key không đổi.
 */
export function dateTimeCellText(value: unknown, key?: string): string {
  return isEmptyCellValue(value) ? '—' : formatCellValue(value, key);
}

/**
 * dot-1674: trang dashboard cach dung thuoc — page tu URL vuot
 * totalPages (bookmark/back sau khi loc thu hep, hoac page=999) cu
 * slice rong va hien "Khong tim thay" du tong > 0, nav "Trang 999
 * tren N". Kep ve trang cuoi that; page le/NaN/<=0 ve 1, totalPages
 * le/NaN/<=0 coi nhu 1. Chi hien thi phan trang client-side.
 */
/**
 * dot-1682: GridPanel hua phan trang pageSize/trang, nhung nhieu
 * endpoint OR tra TOAN BO dong khong phan trang server
 * (GetPatGridList/GetGridList sap xep/GetGridListOP/ORPatList/
 * GetDicChargeItems: rows.length === records) — truoc day hien het
 * >pageSize dong o trang 1 va nut Trang sau tai lai cung toan bo
 * dong do gan nhan trang 2. Payload toan-bo (records === rows.length
 * va vuot pageSize) thi slice client theo trang da kep; payload
 * phan trang server (records > rows.length, vd catalog/
 * GetPagintionListForRegistration qua QueryWithPage) giu nguyen
 * rows server tra. Chi hien thi; payload/filter/key khong doi.
 */
/**
 * dot-2102: page/pageSize/totalPages/records đều là số nguyên theo
 * caller thật (intParamOf URL, state trang, prop pageSize, records
 * number của GridData) — Math.floor(Number(...)) trần biến rác
 * true->[1]/[2]->2/'0x10'->16/'1e2'->100/2.9->2 thành trang/cỡ
 * trang giả để slice, trái chính comment dot-1674 (lẻ về 1). Chỉ
 * số nguyên JSON thật mới qua; rác -> fallback cũ (trang 1 / không
 * slice), giá trị hợp lệ không đổi.
 */
const intOrNull = (v: unknown): number | null =>
  typeof v === 'number' && Number.isInteger(v) ? v : null;

export function gridPageRows<T>(
  rows: readonly T[],
  page: unknown,
  pageSize: unknown,
  records: unknown,
): T[] {
  const size = intOrNull(pageSize);
  if (size === null || size < 1) return [...rows];
  if (rows.length <= size) return [...rows];
  if (intOrNull(records) !== rows.length) return [...rows];
  const totalPages = Math.ceil(rows.length / size);
  const current = clampListPage(page, totalPages);
  return rows.slice((current - 1) * size, current * size);
}

export function clampListPage(page: unknown, totalPages: unknown): number {
  const total = intOrNull(totalPages);
  const last = total !== null && total >= 1 ? total : 1;
  const current = intOrNull(page);
  if (current === null || current < 1) return 1;
  return Math.min(current, last);
}

/**
 * dot-1606 (residual dot-1482/dot-1551): text hiển thị thường còn sót
 * guard rỗng/toàn khoảng trắng ngoài DataTable —
 * - departmentText: tên khoa có mà mã rỗng cũ hiện `Tên (—)`, tên rỗng
 *   hiện mã, cả hai rỗng '—'; giá trị thật giữ nguyên văn.
 * - userZtSuffix: guard cũ `zt !== ''` lọt toàn khoảng trắng thành
 *   `(Trạng thái   )`; zt SysUser '1' Đang dùng/'0' Ngừng dùng (trim như
 *   nhãn enum), lạ giữ mã chưa xác minh, rỗng không suffix.
 * - operatorGreetingText: userName null cũ hiện mã hai lần `X (X)`,
 *   userName toàn khoảng trắng chặn fallback mã và suffix `(   )`;
 *   chọn giá trị không rỗng đầu tiên, suffix mã chỉ khi khác tên hiển thị.
 * Chỉ hiển thị; payload/filter/key/session không đổi.
 */
export function departmentText(name: unknown, code: unknown): string {
  // dot-1802: tên/mã khoa bao khoảng trắng giữ nguyên văn hiển thị
  // ' Khoa Ngoại  ( KS01 )' (tên option đã trim dot-1797, đường
  // departmentText trực tiếp còn sót) -> trim cả hai, rỗng nguyên.
  const cleanName = trimmedScalarText(name);
  const cleanCode = trimmedScalarText(code);
  if (cleanName) return cleanCode ? `${cleanName} (${cleanCode})` : cleanName;
  return cleanCode ?? '—';
}

export function userZtSuffix(zt: unknown): string {
  if (typeof zt === 'boolean') return zt ? ' (Đang dùng)' : ' (Ngừng dùng)';
  const code = trimmedScalarText(zt);
  if (!code) return '';
  // dot-1797: zt bool/'True'/'False' (.NET) như ztLabel dot-1763,
  // trước đây hiện mã chưa xác minh oan ở danh sách/chi tiết người dùng.
  const lower = code.toLowerCase();
  if (code === '1' || lower === 'true') return ' (Đang dùng)';
  if (code === '0' || lower === 'false') return ' (Ngừng dùng)';
  return ` (Mã ${code} (chưa xác minh ý nghĩa))`;
}

export function operatorGreetingText(userName: unknown, userCode: unknown): string {
  // dot-1802: tên đệm khoảng trắng ' NV01 ' khác mã 'NV01' qua so khớp
  // trần -> hiện trùng ' NV01  (NV01)' oan; trim trước khi so/hiển thị.
  const name = trimmedScalarText(userName);
  const code = trimmedScalarText(userCode);
  if (name && code && name !== code) return `${name} (${code})`;
  return name ?? code ?? '—';
}

/**
 * dot-1615 (residual dot-1606): text hiển thị thường còn sót guard
 * rỗng/toàn khoảng trắng —
 * - operatorShellText: 19 page truyền Shell (không chạm Shell.tsx) cũ
 *   `userCode ?? userName ?? ''` lọt userCode ''/toàn khoảng trắng chặn
 *   fallback userName, cả hai rỗng hiện trắng sau "Đã đăng nhập:" ->
 *   ưu tiên mã như cũ, rỗng mới fallback tên, cả hai rỗng '—'.
 * - firstNonEmptyText: `detail ?? error` lọt detail ''/toàn khoảng
 *   trắng chặn error thật -> giá trị không rỗng đầu tiên, hết thì '—'.
 * - departmentOptionsFromRows: dropdown khoa người dùng cũ nhận mã khoa
 *   toàn khoảng trắng (truthy), tên ''/toàn khoảng trắng qua `??` hiện
 *   "   (mã)"/trùng "mã (mã)", dòng đầu tên rỗng che tên thật dòng sau
 *   cùng mã -> bỏ mã rỗng, tên thật đầu tiên thắng, nhãn qua
 *   departmentText (tên rỗng chỉ mã). Mã giữ nguyên văn làm value lọc.
 * - actionSuccessText: message/applyno/ssxh toàn khoảng trắng lọt qua
 *   filter(Boolean) thành "   — Số đơn:    " -> bỏ phần rỗng, hết phần
 *   thật mới "Thao tác thành công." như cũ.
 * Chỉ hiển thị; payload/filter/key/session/clipboard không đổi.
 */
export function operatorShellText(userCode: unknown, userName: unknown): string {
  // dot-1805: bản sao sót operatorGreetingText dot-1802 — mã/tên đệm
  // khoảng trắng hiện nguyên văn ở Shell mọi trang -> trim hiển thị.
  return trimmedScalarText(userCode) ?? trimmedScalarText(userName) ?? '—';
}

export function firstNonEmptyText(...values: unknown[]): string {
  for (const v of values) {
    // dot-1805: detail/error đệm khoảng trắng hiện nguyên văn; trim
    // hiển thị như operatorGreetingText dot-1802, nội dung giữ nguyên.
    const text = trimmedScalarText(v);
    if (text) return text;
  }
  return '—';
}

/**
 * dot-1805: giá trị field ĐỌC (filter GridPanel / tra cứu LookupPanel)
 * đệm khoảng trắng gửi trần upstream — keyword '   ' truthy qua
 * `v.keyword || null` thành lọc Contains('   '), keyword/mã ' abc '
 * không khớp (GetPatList gốc zyh=@keyword/charindex không trim phía
 * backend; route patients dot-1802/yplx dot-1797 đã trim cùng lớp).
 * Trim từng giá trị trước buildParams; khoảng trắng trong giữ nguyên,
 * key/endpoint nguyên. KHÔNG dùng cho ActionForm ghi (payload ghi
 * nguyên văn, không đổi semantics ghi).
 */
export function trimmedFieldValues(
  values: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]),
  );
}

/**
 * dot-1961: select danh mục (catalogField/qkdj) lúc danh mục chưa tải
 * là ô nhập mã tay — người dùng gõ mã trước, danh mục tải xong field
 * đổi thành select mà giá trị đang giữ không khớp option nào (mã lạ,
 * khác hoa/thường, đệm khoảng trắng) thì select hiện trống như chưa
 * chọn trong khi state vẫn giữ mã đó để gửi đi (filter GridPanel/
 * payload ActionForm) — giá trị áp dụng bị giấu khỏi người dùng.
 * Giải hiển thị thuần: option trùng value giữ mục đầu (key React);
 * khớp trim/không phân biệt hoa-thường thì hiện option danh mục đó
 * (state/payload nguyên văn, không tự sửa mã đã gõ); mã lạ thêm
 * option `Mã X (chưa xác minh ý nghĩa)` như nhãn cột danh mục để
 * người dùng thấy và đổi được; rỗng/toàn khoảng trắng giữ nguyên
 * như cũ (option rỗng Vui lòng chọn/Tất cả quyết hiển thị).
 */
export function resolveSelectDisplay(
  options: readonly { value: string; label: string }[],
  value: string,
): { options: { value: string; label: string }[]; displayValue: string } {
  const seen = new Set<string>();
  const deduped = options.filter((o) => {
    if (seen.has(o.value)) return false;
    seen.add(o.value);
    return true;
  });
  const code = value.trim();
  if (!code) return { options: deduped, displayValue: value };
  if (deduped.some((o) => o.value === value)) {
    return { options: deduped, displayValue: value };
  }
  const matched = deduped.find(
    (o) => o.value.trim().toLowerCase() === code.toLowerCase(),
  );
  if (matched) return { options: deduped, displayValue: matched.value };
  return {
    options: [...deduped, { value, label: `Mã ${code} (chưa xác minh ý nghĩa)` }],
    displayValue: value,
  };
}

export function departmentOptionsFromRows(
  rows: readonly { departmentCode?: unknown; departmentName?: unknown }[],
): { code: string; name: string }[] {
  // dot-1788: mã khoa ' KS01 '/'ks01'/'KS01' là cùng khoa — trước đây
  // thành 2-3 option, value còn khoảng trắng gửi đi lọc; giữ mã trim
  // của mục đầu, tên thật đầu tiên vẫn thắng tên rỗng.
  const seen = new Map<string, { code: string; name: string }>();
  for (const row of rows) {
    const code = trimmedScalarText(row.departmentCode);
    if (!code) continue;
    const key = code.toLowerCase();
    // dot-1797 (residual tuy chon verify dot-1788): ten khoa bao khoang
    // trang giu nguyen van hien thi/sort -> trim nhu ma khoa dot-1788.
    const name = trimmedScalarText(row.departmentName) ?? '';
    const prev = seen.get(key);
    if (!prev) seen.set(key, { code, name });
    else if (prev.name === '' && name !== '') prev.name = name;
  }
  return [...seen.values()]
    .sort((a, b) =>
      departmentText(a.name, a.code).localeCompare(departmentText(b.name, b.code), 'vi'),
    );
}

export function actionSuccessText(message: unknown, applyno: unknown, ssxh: unknown): string {
  const parts: string[] = [];
  // dot-1805: phần đệm khoảng trắng hiện ' Đã lưu  — Số đơn:  D01 ';
  // trim hiển thị như operatorGreetingText dot-1802.
  const cleanMessage = trimmedScalarText(message);
  const cleanApplyno = trimmedScalarText(applyno);
  const cleanSsxh = trimmedScalarText(ssxh);
  if (cleanMessage) parts.push(cleanMessage);
  if (cleanApplyno) parts.push(`Số đơn: ${cleanApplyno}`);
  if (cleanSsxh) parts.push(`Số đăng ký: ${cleanSsxh}`);
  return parts.length > 0 ? parts.join(' — ') : 'Thao tác thành công.';
}

/**
 * Text 1 ô DataTable array-mode: rỗng -> '—' bất kể cột có format hay
 * không (dot-1424), trừ cột khai formatEmpty (dot-1649: rỗng là trạng
 * thái nghiệp vụ chắc chắn của left join gốc) thì formatter quyết;
 * formatter trả rỗng/toàn khoảng trắng vẫn '—'.
 */
export function columnCellText(
  col: LookupColumn,
  value: unknown,
  format: (value: unknown, key: string) => string,
): string {
  if (isEmptyCellValue(value)) {
    if (col.formatEmpty && col.format) {
      const text = col.format(value);
      return text.trim() === '' ? '—' : text;
    }
    return '—';
  }
  if (col.format) return col.format(value);
  return format(value, col.key.split('.').pop() ?? col.key);
}

function lookupValue(result: Record<string, unknown>, key: string): unknown {
  let value: unknown = result;
  for (const part of key.split('.')) {
    if (!value || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

export function lookupObjectRows(
  result: Record<string, unknown>,
  columns: LookupColumn[],
  format: (value: unknown, key: string) => string,
): { field: string; value: string }[] {
  const rows: { field: string; value: string }[] = [];
  for (const col of columns) {
    const value = lookupValue(result, col.key);
    const leaf = col.key.split('.').pop() ?? col.key;
    const fmt = col.format ? (v: unknown) => col.format!(v) : (v: unknown) => format(v, leaf);
    if (Array.isArray(value)) {
      // dot-1371: chỉ nối mảng scalar (ssdm/ssmcn string[]); mảng object
      // (ss/SysList) thuộc nestedSections, không render thô JSON ở đây.
      const parts = value
        .filter((v) => !isEmptyCellValue(v) && typeof v !== 'object')
        .map((v) => fmt(v));
      if (parts.length > 0) rows.push({ field: col.label, value: parts.join(', ') });
      continue;
    }
    if (isEmptyCellValue(value)) {
      // dot-1649: cột formatEmpty (rỗng = trạng thái left join gốc,
      // vd sqzt chưa xếp lịch) vẫn hiện dòng qua formatter; cột thường
      // giữ convention bỏ dòng rỗng dot-1424.
      if (col.formatEmpty && col.format) {
        const text = col.format(value);
        if (text.trim() !== '') rows.push({ field: col.label, value: text });
      }
      continue;
    }
    if (typeof value === 'object') continue;
    rows.push({ field: col.label, value: fmt(value) });
  }
  return rows;
}

/**
 * dot-1371: hàng cho 1 nestedSection — chỉ key cột đã khai, chỉ scalar,
 * bỏ phần tử không phải object và hàng rỗng toàn bộ. Không khai thì không
 * hiện: payload/edit/delete key của panel không đổi.
 */
export function lookupNestedRows(
  result: Record<string, unknown>,
  section: LookupNestedSection,
): Record<string, unknown>[] {
  const value = lookupValue(result, section.key);
  if (!Array.isArray(value)) return [];
  const rows: Record<string, unknown>[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const row: Record<string, unknown> = {};
    for (const col of section.columns) {
      const v = (item as Record<string, unknown>)[col.key];
      if (isEmptyCellValue(v) || typeof v === 'object') continue;
      row[col.key] = v;
    }
    if (Object.keys(row).length > 0) rows.push(row);
  }
  return rows;
}
