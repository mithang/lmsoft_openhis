/**
 * dot-2407 (review vòng 12, cụm SysMedicine BHYT A265/A266/A269/A273):
 * tra cứu danh mục BHYT đúng floating selector gốc, đối chiếu Web MVC
 * SysMedicineController (Controllers/PharmacyDrugStorage) +
 * Views/SysMedicine/SysMedicineAdd.cshtml + Views/SysChargeItem/
 * Form.cshtml + SysMedicineRepo + HOSP.API BaseController.Pharmacy
 * SysMedicine_* (tổ chức ép từ session, allowlist BFF đã có đủ):
 * - GetFloatingYPXXJson (A266): Cqyb_ybItemCode zt=1 theo tổ chức,
 *   top 200, keyword khớp tên/mã BHYT/py/mã BHYT quốc gia/số đăng
 *   ký/nhà sản xuất. Chọn dòng ở form gốc điền ypmc, ybdm,
 *   ypgg=gg, ycmc, py, ybdj (giá trần BHYT), gjybdm, jxmc,
 *   zfxz=ybxz (EnumZFXZv2 4=Loại A, 5=Loại B, còn lại Loại C=6
 *   như CASE SQL), ybbz=1. Bảng danh mục vắng -> repo catch trả
 *   null, khác danh sách rỗng thật nên parser giữ cờ nullResult.
 * - GetFloatingYPXNHXXJson (A265): Gaxnh_S30 zt=1 (BHYT nông thôn
 *   mới), keyword rỗng repo trả null nên client chặn gọi; chọn
 *   dòng điền xnhybdm=code, isBase Có/Không/rỗng như CASE SQL.
 * - GetYbName (A273): Cqyb_ybxm zt=1 top 50 cho form hạng mục phí,
 *   lx là mã loại thu phí sfdlCode, nhãn Vật tư khi 126/00000015/
 *   00000016 còn lại Hạng mục; chọn dòng điền py=pym, sfxmmc=xmmc,
 *   cxjje=ybxj, ybdm=dfybdm, gjybdm, ybbz=1.
 * - GetItemDetailsByCode (A269): code của Sys_ItemsDetail theo
 *   name (TradePricePlus). View gốc chỉ còn đoạn comment
 *   lsj=pfj*code ("tự động sửa giá bán lẻ, Ôn Giang không cần")
 *   nên chỉ tra cứu + xem trước giá, không tự sửa giá bán lẻ.
 * Chỉ đọc: panel không ghi DB, không đồng bộ BHYT ngoài.
 */

export interface YbMedicineRow {
  ypmc: string;
  ybdm: string;
  gg: string;
  ycmc: string;
  /** Nhãn Loại A/B/C từ CASE SQL. */
  ypxz: string;
  /** Mã tính chất tự trả gốc (EnumZFXZv2), rỗng nếu danh mục thiếu. */
  ybxz: string;
  py: string;
  ybdj: number | null;
  gjybdm: string;
  jxmc: string;
  pzwh: string;
}

export interface XnhMedicineRow {
  name: string;
  code: string;
  dosageForm: string;
  isBase: string;
}

export interface YbNameRow {
  id: number;
  xmmc: string;
  pym: string;
  ybxj: number | null;
  dfybdm: string;
  gjybdm: string;
  lx: string;
  gg: string;
  dw: string;
  dj: string;
  pzwh: string;
  sccj: string;
  dfxmmc: string;
}

export interface CatalogResult<T> {
  rows: T[];
  /** Repo gốc trả null (bảng danh mục vắng / tổ chức rỗng), không
   *  phải danh sách rỗng thật — UI phải nói rõ thay vì "0 dòng". */
  nullResult: boolean;
}

/**
 * dot-2413 (verify389 webcheck): live BHYT/XNH trả [] (bảng
 * Cqyb_ybItemCode/Gaxnh_S30 có nhưng chưa nạp dòng cho cơ sở, hoặc
 * từ khóa không khớp) — NullNote chỉ kích hoạt khi nullResult nên
 * UI hiện "0 dòng"/im lặng như rỗng đã xác nhận. Kết quả rỗng thật
 * phải kèm cảnh báo này; chưa tra (null), nullResult (NullNote
 * riêng) và có dòng thì không cảnh báo. Không fake dữ liệu mẫu.
 */
export function catalogEmptyWarning<T>(
  result: CatalogResult<T> | null,
  catalogLabel: string,
): string | null {
  if (!result || result.nullResult || result.rows.length > 0) return null;
  return (
    `Không có dòng nào khớp trong ${catalogLabel} — danh mục có thể ` +
    'chưa được nạp cho cơ sở này, hoặc từ khóa không khớp với dòng ' +
    'nào đã nạp. Đây không phải dữ liệu mẫu; cần nạp danh mục BHYT ' +
    'rồi tra lại nếu cơ sở chưa có danh mục.'
  );
}

/** Fetch tối thiểu để test mock; component truyền fetch thật. */
export type MedicineBhytFetch = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  },
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

const MALFORMED = 'Dữ liệu danh mục BHYT trả về không đúng định dạng, chưa thể hiển thị';

function text(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

function rowRecord(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(MALFORMED);
  return v as Record<string, unknown>;
}

function catalogRows<T>(
  data: unknown,
  parse: (r: Record<string, unknown>) => T,
): CatalogResult<T> {
  if (data === null || data === undefined) return { rows: [], nullResult: true };
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  return { rows: data.map((v) => parse(rowRecord(v))), nullResult: false };
}

/** Giá trần BHYT: null/thiếu -> null, số >= 0, còn lại hỏng. */
function nullablePrice(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.trim()) : NaN;
  if (!Number.isFinite(n) || n < 0) throw new Error(MALFORMED);
  return n;
}

export function ybMedicinesFromRows(data: unknown): CatalogResult<YbMedicineRow> {
  return catalogRows(data, (r) => {
    const ypmc = text(r.ypmc);
    if (!ypmc) throw new Error(MALFORMED);
    return {
      ypmc,
      ybdm: text(r.ybdm),
      gg: text(r.gg),
      ycmc: text(r.ycmc),
      ypxz: text(r.ypxz),
      ybxz: text(r.ybxz),
      py: text(r.py),
      ybdj: nullablePrice(r.ybdj),
      gjybdm: text(r.gjybdm),
      jxmc: text(r.jxmc),
      pzwh: text(r.pzwh),
    };
  });
}

/**
 * Giá trị form thuốc sẽ nhận khi chọn dòng BHYT, đúng
 * itemdbclickhandler #ypmc gốc. zfxz: ybxz 4/5 giữ nguyên, còn
 * lại 6 (Loại C) như CASE SQL + option form; ybbz luôn 1.
 */
export function ybMedicineFill(row: YbMedicineRow): Record<string, string> {
  return {
    ypmc: row.ypmc,
    ybdm: row.ybdm,
    ypgg: row.gg,
    ycmc: row.ycmc,
    py: row.py,
    ybdj: row.ybdj === null ? '' : String(row.ybdj),
    gjybdm: row.gjybdm,
    jxmc: row.jxmc,
    zfxz: row.ybxz === '4' || row.ybxz === '5' ? row.ybxz : '6',
    ybbz: '1',
  };
}

export function xnhFromRows(data: unknown): CatalogResult<XnhMedicineRow> {
  return catalogRows(data, (r) => {
    const name = text(r.name);
    const code = text(r.code);
    const isBase = text(r.isBase);
    if (!name || !code) throw new Error(MALFORMED);
    if (isBase !== '' && isBase !== 'Có' && isBase !== 'Không') {
      throw new Error(MALFORMED);
    }
    return { name, code, dosageForm: text(r.dosageForm), isBase };
  });
}

/** Nhãn lx của GetYbName theo sfdlCode, đúng repo hiện tại. */
export function lxLabelForSfdl(sfdlCode: string): string {
  const lx = sfdlCode.trim();
  return lx === '126' || lx === '00000015' || lx === '00000016'
    ? 'Vật tư'
    : 'Hạng mục';
}

export function ybNamesFromRows(data: unknown): CatalogResult<YbNameRow> {
  return catalogRows(data, (r) => {
    const idRaw = r.id;
    const id =
      typeof idRaw === 'number'
        ? idRaw
        : typeof idRaw === 'string' && /^\d+$/.test(idRaw.trim())
          ? Number(idRaw.trim())
          : NaN;
    const xmmc = text(r.xmmc);
    if (!Number.isInteger(id) || id <= 0 || !xmmc) throw new Error(MALFORMED);
    return {
      id,
      xmmc,
      pym: text(r.pym),
      ybxj: nullablePrice(r.ybxj),
      dfybdm: text(r.dfybdm),
      gjybdm: text(r.gjybdm),
      lx: text(r.lx),
      gg: text(r.gg),
      dw: text(r.dw),
      dj: text(r.dj),
      pzwh: text(r.pzwh),
      sccj: text(r.sccj),
      dfxmmc: text(r.dfxmmc),
    };
  });
}

/** Giá trị form hạng mục phí khi chọn dòng, đúng handler #sfxmmc. */
export function ybNameFill(row: YbNameRow): Record<string, string> {
  return {
    py: row.pym,
    sfxmmc: row.xmmc,
    cxjje: row.ybxj === null ? '' : String(row.ybxj),
    ybdm: row.dfybdm,
    gjybdm: row.gjybdm,
    ybbz: '1',
  };
}

/**
 * Hệ số TradePricePlus từ {result} của HOSP.API. Chưa cấu hình
 * (result null/rỗng) -> null; có giá trị thì phải là số dương,
 * hệ số 0/âm/chữ là dữ liệu hỏng, không nhân giá theo nó.
 */
export function coefficientFromData(data: unknown): number | null {
  if (data === null || data === undefined) return null;
  const r = rowRecord(data);
  const v = r.result;
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.trim()) : NaN;
  if (!Number.isFinite(n) || n <= 0) throw new Error(MALFORMED);
  return n;
}

/** Xem trước lsj = pfj * hệ số, làm tròn 4 số thập phân như gốc. */
export function retailPricePreview(pfj: number, coefficient: number): number {
  if (!Number.isFinite(pfj) || pfj < 0) {
    throw new Error('Giá bán buôn phải là số không âm');
  }
  if (!Number.isFinite(coefficient) || coefficient <= 0) {
    throw new Error('Hệ số giá phải là số dương');
  }
  return Number((pfj * coefficient).toFixed(4));
}

async function bffData(
  fetchFn: MedicineBhytFetch,
  action: string,
  params: Record<string, string>,
): Promise<unknown> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetchFn(`/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: unknown;
  } | null;
  if (!res.ok || json?.ok !== true) {
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  }
  return json.data;
}

export async function fetchYbMedicines(
  fetchFn: MedicineBhytFetch,
  keyword: string,
): Promise<CatalogResult<YbMedicineRow>> {
  const data = await bffData(fetchFn, 'SysMedicine_GetFloatingYPXXJson', {
    keyword: keyword.trim(),
  });
  return ybMedicinesFromRows(data);
}

export async function fetchXnhMedicines(
  fetchFn: MedicineBhytFetch,
  keyword: string,
): Promise<CatalogResult<XnhMedicineRow>> {
  const kw = keyword.trim();
  if (!kw) {
    throw new Error('Vui lòng nhập từ khóa tra cứu BHYT nông thôn mới');
  }
  const data = await bffData(fetchFn, 'SysMedicine_GetFloatingYPXNHXXJson', {
    keyword: kw,
  });
  return xnhFromRows(data);
}

export async function fetchYbNames(
  fetchFn: MedicineBhytFetch,
  keyword: string,
  sfdlCode: string,
): Promise<CatalogResult<YbNameRow>> {
  const data = await bffData(fetchFn, 'SysMedicine_GetYbName', {
    keyword: keyword.trim(),
    lx: sfdlCode.trim(),
  });
  return ybNamesFromRows(data);
}

export async function fetchTradePricePlus(
  fetchFn: MedicineBhytFetch,
  name = 'TradePricePlus',
): Promise<number | null> {
  const data = await bffData(fetchFn, 'SysMedicine_GetItemDetailsByCode', {
    name: name.trim() || 'TradePricePlus',
  });
  return coefficientFromData(data);
}
