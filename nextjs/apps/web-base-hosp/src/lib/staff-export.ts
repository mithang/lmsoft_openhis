/**
 * dot-2482 review vòng 61 slice 3 (A207 Staff/ExcelExportChooseColumns
 * + X-13): Views/Staff/Index.cshtml gridDrugsInfoData colModel xuất
 * 16 cột dưới đây (nhãn/Name/width gốc, sj1/sj2 là CreateTime/
 * LastModifyTime đổi tên trong StaffExport), ExcelExportChooseColumns
 * .cshtml checkbox chưa tích + Chọn tất cả + Bao gồm điều kiện lọc,
 * chưa chọn -> "Vui lòng chọn cột xuất"; Export() gửi keyword
 * txt_keyword, isContainFilter, colStanWidth=70, cols JSON cookie.
 * StaffController.OutpatientExport + HOSP.API Staff_OutpatientExport
 * chỉ chặn cols rỗng: cột Name lạ thành cột trống trong .xls, Heading/
 * Width tùy ý, trùng cột, colStanWidth<=0 tự về 70, isContainFilter/
 * keyword lệch dạng ToString lặng lẽ. BFF ép đúng tập cột gốc phía
 * server: cols mảng không rỗng, mỗi phần tử đúng {Heading,Name,Width}
 * khớp canonical, không trùng; keyword nếu có là chuỗi (trim tại chỗ),
 * colStanWidth nếu có đúng 70 như Export() gốc, isContainFilter nếu
 * có là bool. Khóa trùng khác hoa/thường giá trị lệch chặn mơ hồ
 * (ExtraToken API không phân biệt hoa/thường), chuẩn hóa về khóa
 * canonical.
 *
 * dot-2541 review vòng 81 slice 2 (X-13 tương đương tường minh):
 * transport cookie gốc — Export() ghi cookie ExportExcelCols =
 * JSON.stringify(exportCols) path "/" (jquery $.cookie encode) rồi mở
 * OutpatientExport?keyword&isContainFilter&colStanWidth=70 KHÔNG kèm
 * cols; StaffController.OutpatientExport chỉ khi cols rỗng/trắng
 * (IsNullOrWhiteSpace) mới GetCookie + UrlDecode + RemoveCookie ngay
 * (xóa cả khi xuất lỗi phía sau), cols có giá trị thì cookie bị bỏ
 * qua nguyên trạng; thứ tự cột xuất = thứ tự colModel (jsonWhere
 * trên exportCols) không theo thứ tự tick. UI Next nay ghi cookie y
 * hệt và không gửi cols trong body; BFF tiêu thụ cookie fail-closed:
 * trùng tên cookie mơ hồ/quá dài/decode/parse hỏng/cột lạ đều 400
 * không upstream và vẫn xóa cookie đã tiêu thụ đúng một lần
 * (Max-Age=0, Path=/ như RemoveCookie gốc); cols chuỗi JSON như tham
 * số gốc cũng parse + ép canonical; mọi đường đều chuẩn hóa cols về
 * thứ tự colModel canonical trước khi gọi HOSP.API. Xuất file không
 * ghi DB (chỉ đọc danh sách nhân viên + dựng .xls phía API).
 */
export const STAFF_EXPORT_COLS = [
  { Heading: 'Mã nhân viên', Name: 'gh', Width: 80 },
  { Heading: 'Họ tên', Name: 'Name', Width: 60 },
  { Heading: 'Giới tính', Name: 'Gender', Width: 60 },
  { Heading: 'Chức danh', Name: 'zc', Width: 75 },
  { Heading: 'Loại phục hồi chức năng', Name: 'kflb', Width: 155 },
  { Heading: 'Điện thoại', Name: 'MobilePhone', Width: 80 },
  { Heading: 'Mã bác sĩ quốc gia', Name: 'gjybdm', Width: 150 },
  { Heading: 'Vị trí nhân viên', Name: 'staffNames', Width: 100 },
  { Heading: 'Tên cơ sở', Name: 'OrganizeName', Width: 150 },
  { Heading: 'Tên khoa', Name: 'DepartmentName', Width: 150 },
  { Heading: 'Ghi chú', Name: 'Description', Width: 200 },
  { Heading: 'Hiệu lực', Name: 'zt', Width: 60 },
  { Heading: 'Người tạo', Name: 'CreatorCode', Width: 60 },
  { Heading: 'Thời gian tạo', Name: 'sj1', Width: 80 },
  { Heading: 'Sửa cuối', Name: 'LastModifierCode', Width: 60 },
  { Heading: 'Thời gian sửa cuối', Name: 'sj2', Width: 120 },
] as const;

/** Tên cookie chọn cột gốc (Index.cshtml Export + StaffController). */
export const STAFF_EXPORT_COOKIE_NAME = 'ExportExcelCols';

/**
 * Header xóa cookie đã tiêu thụ — tương đương HttpWebHelper
 * .RemoveCookie("ExportExcelCols") gốc (path "/" như lúc ghi).
 * SameSite=Lax khớp cookie UI ghi; không HttpOnly/Secure như gốc
 * (JS ghi, chạy http loopback — residual HTTPS toàn cục X-06).
 */
export const STAFF_EXPORT_COOKIE_CLEAR_HEADER =
  `${STAFF_EXPORT_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;

/** 16 cột JSON encodeURIComponent ~2,5KB; cap 8KB chặn cookie phình. */
const MAX_COLS_TEXT_LENGTH = 8192;

const COL_BY_NAME: ReadonlyMap<string, (typeof STAFF_EXPORT_COLS)[number]> =
  new Map(STAFF_EXPORT_COLS.map((c) => [c.Name, c]));
const COL_INDEX: ReadonlyMap<string, number> = new Map(
  STAFF_EXPORT_COLS.map((c, i) => [c.Name, i]),
);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Gom khóa trùng khác hoa/thường về canonical; lệch giá trị -> false. */
function canonicalizeKey(
  payload: Record<string, unknown>,
  canonical: string,
): boolean {
  const keys = Object.keys(payload).filter(
    (k) => k.toLowerCase() === canonical.toLowerCase(),
  );
  if (keys.length <= 1) {
    if (keys.length === 1 && keys[0] !== canonical) {
      payload[canonical] = payload[keys[0]];
      delete payload[keys[0]];
    }
    return true;
  }
  const first = JSON.stringify(payload[keys[0]]);
  if (keys.some((k) => JSON.stringify(payload[k]) !== first)) return false;
  payload[canonical] = payload[keys[0]];
  for (const k of keys) if (k !== canonical) delete payload[k];
  return true;
}

/** Mọi giá trị cookie ExportExcelCols trong header (trùng tên = mơ hồ). */
function exportCookieValues(cookieHeader: string | null | undefined): string[] {
  if (!cookieHeader) return [];
  const values: string[] = [];
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === STAFF_EXPORT_COOKIE_NAME) {
      values.push(part.slice(eq + 1).trim());
    }
  }
  return values;
}

/**
 * UrlDecode + JSON.parse như gốc (WebUtility.UrlDecode đổi '+' thành
 * khoảng trắng; jquery $.cookie/UI encodeURIComponent). Hỏng -> null.
 */
function parseColsText(text: string): unknown {
  if (text.length > MAX_COLS_TEXT_LENGTH) return null;
  const unquoted =
    text.length >= 2 && text.startsWith('"') && text.endsWith('"')
      ? text.slice(1, -1)
      : text;
  let decoded: string;
  try {
    decoded = decodeURIComponent(unquoted.replace(/\+/g, ' '));
  } catch {
    return null;
  }
  try {
    return JSON.parse(decoded) as unknown;
  } catch {
    return null;
  }
}

export interface StaffExportValidation {
  /** Lỗi Việt fail-closed, hoặc null khi hợp lệ. */
  error: string | null;
  /**
   * Cookie ExportExcelCols đã bị tiêu thụ (cols body rỗng/trắng/thiếu
   * + cookie có giá trị) — caller PHẢI gắn header xóa cookie vào mọi
   * response (400/502/200) như RemoveCookie gốc chạy trước khi xuất.
   */
  consumedCookie: boolean;
}

/**
 * Validate + chuẩn hóa payload Staff_OutpatientExport tại chỗ.
 * cookieHeader là header Cookie thô của request (BFF truyền vào).
 */
export function validateStaffExport(
  payload: Record<string, unknown>,
  cookieHeader?: string | null,
): StaffExportValidation {
  for (const key of ['cols', 'keyword', 'colStanWidth', 'isContainFilter']) {
    if (!canonicalizeKey(payload, key)) {
      return { error: 'Cột xuất nhân viên không hợp lệ', consumedCookie: false };
    }
  }

  // Gốc: IsNullOrWhiteSpace(cols) mới đọc cookie; cols có giá trị
  // (mảng/chuỗi JSON không trắng) thì cookie bỏ qua, không xóa.
  const colsMissing =
    !('cols' in payload) ||
    payload.cols === null ||
    (typeof payload.cols === 'string' && payload.cols.trim() === '');
  let consumedCookie = false;
  if (colsMissing) {
    const values = exportCookieValues(cookieHeader);
    const nonEmpty = values.filter((v) => v.trim() !== '');
    if (nonEmpty.length === 0) {
      return { error: 'Vui lòng chọn cột xuất', consumedCookie: false };
    }
    // Cookie có giá trị -> đã tiêu thụ: xóa kể cả khi hỏng/trùng tên.
    consumedCookie = true;
    if (values.length > 1) {
      return { error: 'Cột xuất nhân viên không hợp lệ', consumedCookie };
    }
    const parsed = parseColsText(nonEmpty[0]);
    if (parsed === null) {
      return { error: 'Cột xuất nhân viên không hợp lệ', consumedCookie };
    }
    payload.cols = parsed;
  } else if (typeof payload.cols === 'string') {
    // Tham số cols gốc là chuỗi JSON (OutpatientExport string cols).
    const parsed = parseColsText(payload.cols.trim());
    if (parsed === null) {
      return { error: 'Cột xuất nhân viên không hợp lệ', consumedCookie };
    }
    payload.cols = parsed;
  }

  if ('keyword' in payload) {
    if (typeof payload.keyword !== 'string') {
      return { error: 'Từ khóa xuất nhân viên không hợp lệ', consumedCookie };
    }
    payload.keyword = payload.keyword.trim();
  }
  if ('colStanWidth' in payload && payload.colStanWidth !== 70) {
    return {
      error: 'Chiều rộng cột chuẩn xuất nhân viên không hợp lệ',
      consumedCookie,
    };
  }
  if (
    'isContainFilter' in payload &&
    typeof payload.isContainFilter !== 'boolean'
  ) {
    return { error: 'Cờ bao gồm điều kiện lọc không hợp lệ', consumedCookie };
  }

  const cols = payload.cols;
  if (!Array.isArray(cols) || cols.length === 0) {
    return { error: 'Vui lòng chọn cột xuất', consumedCookie };
  }
  const seen = new Set<string>();
  const normalized: { Heading: string; Name: string; Width: number }[] = [];
  for (const col of cols) {
    if (!isPlainRecord(col)) {
      return { error: 'Cột xuất nhân viên không hợp lệ', consumedCookie };
    }
    const keys = Object.keys(col).sort();
    if (keys.join(',') !== 'Heading,Name,Width') {
      return { error: 'Cột xuất nhân viên không hợp lệ', consumedCookie };
    }
    const canonical =
      typeof col.Name === 'string' ? COL_BY_NAME.get(col.Name) : undefined;
    if (
      !canonical ||
      col.Heading !== canonical.Heading ||
      col.Width !== canonical.Width ||
      seen.has(canonical.Name)
    ) {
      return { error: 'Cột xuất nhân viên không hợp lệ', consumedCookie };
    }
    seen.add(canonical.Name);
    normalized.push({ ...canonical });
  }
  // Thứ tự cột = colModel gốc, không theo thứ tự tick/body/cookie.
  normalized.sort(
    (a, b) => (COL_INDEX.get(a.Name) ?? 0) - (COL_INDEX.get(b.Name) ?? 0),
  );
  payload.cols = normalized;
  return { error: null, consumedCookie };
}

/**
 * Gắn header xóa cookie ExportExcelCols (append, không đè Set-Cookie
 * session của applySessionCookie — caller gọi SAU applySessionCookie).
 */
export function clearStaffExportCookie<T extends { headers: Headers }>(
  res: T,
  consumedCookie: boolean,
): T {
  if (consumedCookie) {
    res.headers.append('Set-Cookie', STAFF_EXPORT_COOKIE_CLEAR_HEADER);
  }
  return res;
}
