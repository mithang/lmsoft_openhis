import { dynamicColumnKeys } from './dynamic-columns';

/**
 * dot-1398: cột theo loại danh mục nhập tay (residual dot-1331).
 *
 * Hai action catalog của SettParityPanel nhận field `catalog` tự do, nhưng
 * cột khai báo tĩnh chỉ khớp loại mặc định của từng section — gõ loại khác
 * thì cột lệch field thật thành cột trống / thiếu cột:
 *
 * - HospiterRes_CatalogueData (ParityService.YbCatalogue): allowlist
 *   rybl21/zdinfo/dic_sfdl/dic_jx, ngoài allowlist backend Fail.
 *   rybl21 SQL tường minh `prm_ykc010,prm_akc190,prm_aac001,prm_aac003,
 *   prm_aac002,prm_akc021,prm_akc023,jylsh,jyyzm` — chỉ hiện subset đã có
 *   nhãn/consumer (mã đăng ký/họ tên/số giao dịch, như section dang-ky-
 *   giu-cho); prm_aac001/prm_aac002 (định danh cá nhân BHYT) + jyyzm (mã
 *   xác thực) không hiện ở bảng danh mục và từ dot-1408 bị strip khỏi
 *   payload BFF rybl21 (sett-parity.ts); prm_akc190 (số hiệu khám =
 *   zyh/mzh/jzbh, gốc DischargeSettle/Index.cshtml:1231) +
 *   prm_akc021/prm_akc023 (chỉ có ở GuianRybl21OutInfoEntity
 *   VOs_PatientManage.cs:119-120, không nhãn/consumer trong repo) cũng
 *   không hiện và từ dot-1514 bị strip khỏi payload BFF catalogue +
 *   cấm ở fallback cột động (không đoán nhãn). dic_sfdl `select *` nhưng cột
 *   dlmc/ybmc đã có bằng chứng (dot-1331); từ dot-1438 denylist chung +
 *   cấm phụ cũng bị strip khỏi payload BFF dic_sfdl như zdinfo/dic_jx
 *   (dlmc/ybmc + key nghiệp vụ ngoài denylist giữ nguyên cho fallback
 *   cột động). zdinfo/dic_jx `select *`,
 *   schema không có trong repo (chỉ biết yb_zdinfo.label qua discovery
 *   DB) -> cột động từ key thật của row qua denylist, nhãn = tên cột gốc
 *   (không đoán nhãn); từ dot-1432 cùng tập denylist + cấm phụ đó cũng
 *   bị strip khỏi payload BFF zdinfo/dic_jx (sett-parity.ts), key ngoài
 *   denylist vẫn hiện + về browser — residual cần schema thật.
 * - SystemManage_GetCatalogList (ParityService.CatalogList): mọi nhánh
 *   alias `code`/`name`, cột còn lại khác theo loại (py/Description/
 *   DepartmentCode/sfdlCode+dw+dj/brxz/mzzybz...); loại lạ/rỗng rơi về
 *   nhánh mặc định Sys_Department (code/name/py) — map dưới đây chép đúng
 *   alias SQL từng nhánh, nhãn theo section he-thong hiện có. xjzffs:
 *   cột thứ ba `xjzffs` chưa chắc nhãn nên chỉ hiện code/name.
 *
 * Không đổi payload/filter: panel vẫn gửi nguyên `catalog` người dùng gõ
 * (backend tự Trim + hạ thường); hàm này chỉ chọn cột hiển thị theo giá
 * trị đã gửi. Cột tường minh được khớp case-insensitive với key thật của
 * row (select * giữ case cột DB) và bị bỏ nếu không row nào có key đó —
 * không cột trống; nếu mọi cột tường minh đều vắng thì rơi về cột động
 * qua denylist chung + cấm phụ prm_aac001/prm_aac002/jyyzm/prm_akc*.
 */
export interface CatalogColumn {
  key: string;
  label: string;
}

export type SettCatalogKind = 'yb' | 'system';

const codeNamePy: CatalogColumn[] = [
  { key: 'code', label: 'Mã' },
  { key: 'name', label: 'Tên' },
  { key: 'py', label: 'Viết tắt' },
];
const codeNamePyMzzybz: CatalogColumn[] = [
  ...codeNamePy,
  { key: 'mzzybz', label: 'Ngoại/nội trú' },
];
const codeNameDescription: CatalogColumn[] = [
  { key: 'code', label: 'Mã' },
  { key: 'name', label: 'Tên' },
  { key: 'Description', label: 'Mô tả' },
];

const YB_CATALOG_COLUMNS: Record<string, CatalogColumn[]> = {
  rybl21: [
    { key: 'prm_ykc010', label: 'Mã đăng ký' },
    { key: 'prm_aac003', label: 'Họ tên' },
    { key: 'jylsh', label: 'Số giao dịch' },
  ],
  dic_sfdl: [
    { key: 'dlmc', label: 'Loại phí' },
    { key: 'ybmc', label: 'Tên BHYT' },
  ],
  // zdinfo/dic_jx: select * schema ngoài repo -> cột động denylist.
};

const SYSTEM_CATALOG_COLUMNS: Record<string, CatalogColumn[]> = {
  brxz: codeNamePy,
  xjzffs: codeNamePy.slice(0, 2),
  sfdl: codeNamePyMzzybz,
  staff: [
    { key: 'code', label: 'Mã' },
    { key: 'name', label: 'Tên' },
    { key: 'DepartmentCode', label: 'Mã khoa' },
  ],
  sfdlbase: codeNamePyMzzybz,
  nbsfdl: codeNamePyMzzybz,
  basfdl: codeNamePy,
  duty: codeNameDescription,
  items: codeNameDescription,
  itemsdetail: [
    { key: 'code', label: 'Mã' },
    { key: 'name', label: 'Tên' },
    { key: 'ItemId', label: 'Mã mục' },
    { key: 'Description', label: 'Mô tả' },
  ],
  failedcode: [
    { key: 'code', label: 'Mã' },
    { key: 'name', label: 'Nội dung' },
  ],
  sfxmtsbz: [
    { key: 'code', label: 'Mã' },
    { key: 'name', label: 'Tên' },
    { key: 'brxz', label: 'Loại bệnh nhân' },
  ],
  chargeitem: [
    { key: 'code', label: 'Mã' },
    { key: 'name', label: 'Tên hạng mục' },
    { key: 'sfdlCode', label: 'Đại loại' },
    { key: 'dw', label: 'Đơn vị' },
    { key: 'dj', label: 'Đơn giá' },
    { key: 'py', label: 'Viết tắt' },
  ],
  department: codeNamePy,
};

/** Cấm phụ riêng bảng danh mục (không thêm vào denylist chung: jyyzm còn
 * consumer tường minh ở section tra mã xác thực dang-ky-giu-cho). */
const CATALOG_EXTRA_DENIED = new Set(['prm_aac001', 'prm_aac002', 'jyyzm', 'prm_akc190', 'prm_akc021', 'prm_akc023']);

function dynamicCatalogColumns(rows: Record<string, unknown>[]): CatalogColumn[] {
  return dynamicColumnKeys(rows)
    .filter((k) => !CATALOG_EXTRA_DENIED.has(k.toLowerCase()))
    .map((k) => ({ key: k, label: k }));
}

/**
 * Cột hiển thị cho một lần tra catalog đã gửi. `catalogValue` là giá trị
 * field catalog lúc gửi (panel snapshot), chuẩn hóa Trim + hạ thường như
 * backend S()+ToLowerInvariant. Rỗng: yb -> rybl21, system -> department
 * (đúng mặc định backend khi S() trả null). dot-1420: thêm U+0085 (NEL)
 * vào chuẩn hóa hai đầu như sett-parity.ts — .NET Trim coi NEL là
 * whitespace, JS trim() không, lệch này làm cột rybl21 rơi cột động.
 */
export function settCatalogColumns(
  kind: SettCatalogKind,
  // dot-2068: nhận unknown để panel truyền nguyên submitted.catalog —
  // String(['dic_sfdl']) trước đây thành loại thật chọn cột giả,
  // object/bool/Infinity thành khóa rác; chỉ chuỗi thật mới là loại.
  catalogValue: unknown,
  rows: Record<string, unknown>[],
): CatalogColumn[] {
  // dot-1611: catalogValue/rows entry hỏng runtime không crash .replace/
  // Object.keys; cột chỉ từ dòng object thật.
  const safeRows = (Array.isArray(rows) ? rows : []).filter(
    (r) => r !== null && typeof r === 'object' && !Array.isArray(r),
  );
  const catText =
    typeof catalogValue === 'string'
      ? catalogValue.replace(/^[\s\u0085]+|[\s\u0085]+$/g, '').toLowerCase()
      : '';
  // dot-2068: 'Infinity'/'NaN' dạng chữ coi như rỗng -> mặc định backend.
  const cat =
    (catText !== '' && !/^[+-]?(infinity|nan)$/.test(catText) ? catText : '') ||
    (kind === 'yb' ? 'rybl21' : 'department');
  const declared =
    kind === 'yb' ? YB_CATALOG_COLUMNS[cat] : (SYSTEM_CATALOG_COLUMNS[cat] ?? codeNamePy);
  if (!declared) return dynamicCatalogColumns(safeRows);
  if (safeRows.length === 0) return declared;
  const actualByLower = new Map<string, string>();
  for (const r of safeRows) {
    for (const k of Object.keys(r)) {
      if (!actualByLower.has(k.toLowerCase())) actualByLower.set(k.toLowerCase(), k);
    }
  }
  const present = declared
    .filter((c) => actualByLower.has(c.key.toLowerCase()))
    .map((c) => ({ key: actualByLower.get(c.key.toLowerCase())!, label: c.label }));
  return present.length > 0 ? present : dynamicCatalogColumns(safeRows);
}
