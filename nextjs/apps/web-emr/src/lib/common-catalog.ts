import { z } from 'zod';
import { intParamOf } from './int-param';
import { formatCellValue } from '@his-next/i18n';

/**
 * Cấu hình danh mục dùng chung EMR — dot-120 (#132). Hàm thuần dùng chung
 * BFF/client/test: whitelist kind (chống bịa endpoint), cột hiển thị, field
 * tìm kiếm, validate query. Field khớp đúng probe-gate dot-120.
 */

export const CATALOG_KINDS = [
  'khoa',
  'khu-benh',
  'dan-toc',
  'quoc-tich',
  'chuc-vu',
  'bac-si',
  'loai-benh-an',
  'chan-doan',
  'phau-thuat',
] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];

export interface CatalogColumn {
  field: string;
  label: string;
}

export interface CatalogKindConfig {
  kind: CatalogKind;
  label: string;
  /** Endpoint nguồn hiển thị cho người dùng (không phải URL nội bộ). */
  source: string;
  columns: CatalogColumn[];
  searchFields: readonly string[];
  note?: string;
}

export const CATALOG_CONFIG: Record<CatalogKind, CatalogKindConfig> = {
  khoa: {
    kind: 'khoa',
    label: 'Khoa',
    source: 'BaseAPI GetsysDepartList',
    columns: [
      { field: 'code', label: 'Mã khoa' },
      { field: 'name', label: 'Tên khoa' },
      { field: 'py', label: 'Viết tắt' },
      { field: 'ybksbm', label: 'Mã khoa BHYT' },
      { field: 'zt', label: 'Trạng thái' },
    ],
    searchFields: ['code', 'name', 'py', 'ybksbm'],
    note: 'Hệ thống gốc trả khoa của mọi cơ sở; trang này chỉ hiện khoa thuộc cơ sở của bạn.',
  },
  'khu-benh': {
    kind: 'khu-benh',
    label: 'Khu bệnh / Khu nội trú',
    source: 'BaseAPI GetsysPatiAreaList',
    columns: [
      { field: 'bqCode', label: 'Mã khu' },
      { field: 'bqmc', label: 'Tên khu' },
      { field: 'py', label: 'Viết tắt' },
      { field: 'zt', label: 'Trạng thái' },
    ],
    searchFields: ['bqCode', 'bqmc', 'py'],
  },
  'dan-toc': {
    kind: 'dan-toc',
    label: 'Dân tộc',
    source: 'BaseAPI GetsysNationList',
    columns: [
      { field: 'mzCode', label: 'Mã dân tộc' },
      { field: 'mzmc', label: 'Tên dân tộc' },
      { field: 'py', label: 'Viết tắt' },
    ],
    searchFields: ['mzCode', 'mzmc', 'py'],
  },
  'quoc-tich': {
    kind: 'quoc-tich',
    label: 'Quốc tịch',
    source: 'BaseAPI GetsysNationalityList',
    columns: [
      { field: 'gjCode', label: 'Mã quốc tịch' },
      { field: 'gjmc', label: 'Tên quốc tịch' },
      { field: 'py', label: 'Viết tắt' },
    ],
    searchFields: ['gjCode', 'gjmc', 'py'],
  },
  'chuc-vu': {
    kind: 'chuc-vu',
    label: 'Chức vụ',
    source: 'BaseAPI GetsysStaffDutyList',
    columns: [
      { field: 'staffGh', label: 'Mã nhân viên' },
      { field: 'staffName', label: 'Họ tên' },
      { field: 'dutyCode', label: 'Mã chức vụ' },
      { field: 'dutyName', label: 'Tên chức vụ' },
      { field: 'zt', label: 'Trạng thái' },
    ],
    searchFields: ['staffGh', 'staffName', 'dutyCode', 'dutyName'],
    note: 'Mỗi dòng là một chức vụ của một nhân viên — cùng một người có thể xuất hiện nhiều dòng.',
  },
  'bac-si': {
    kind: 'bac-si',
    label: 'Bác sĩ',
    source: 'API.Manage HisDoctorQuery',
    columns: [
      { field: 'RYDM', label: 'Mã bác sĩ' },
      { field: 'RYXM', label: 'Họ tên' },
      { field: 'RYGW', label: 'Chức vụ / vị trí' },
      { field: 'RYZC', label: 'Chức danh' },
      { field: 'RYKSJS', label: 'Vai trò khoa' },
      { field: 'RYLXDH', label: 'Điện thoại' },
    ],
    searchFields: ['RYDM', 'RYXM', 'RYGW', 'RYZC'],
    note: 'Danh sách theo chức vụ: cùng một người (mã 000000) xuất hiện nhiều dòng, mỗi dòng một chức vụ — hiển thị đúng như hệ thống gốc trả về.',
  },
  'loai-benh-an': {
    kind: 'loai-benh-an',
    label: 'Loại bệnh án',
    source: 'API.Manage MedicalbllxRecord + MedicalbllxTreeRecord',
    columns: [
      { field: 'Bllx', label: 'Mã loại' },
      { field: 'Bllxmc', label: 'Tên loại bệnh án' },
      { field: 'IsRoot', label: 'Loại gốc' },
      { field: 'ParentId', label: 'Loại cha' },
    ],
    searchFields: ['Bllx', 'Bllxmc'],
    note: 'Chỉ đọc — thêm/sửa loại bệnh án chưa mở (chờ mở khóa ghi dữ liệu).',
  },
  'chan-doan': {
    kind: 'chan-doan',
    label: 'Chẩn đoán',
    source: 'API.Manage HisDiagnoseQuery',
    columns: [
      { field: 'ZDDM', label: 'Mã chẩn đoán' },
      { field: 'ZDMC', label: 'Tên chẩn đoán' },
      { field: 'ZDDM_ICD10', label: 'Mã gốc' },
    ],
    searchFields: ['ZDDM', 'ZDMC', 'ZDDM_ICD10'],
    note: 'Tên chẩn đoán hiển thị nguyên văn như hệ thống gốc (phần lớn tiếng Trung, chưa dịch). Mã ZDDM_ICD10 bằng mã chẩn đoán, không phải bản đồ ICD-10 quốc tế.',
  },
  'phau-thuat': {
    kind: 'phau-thuat',
    label: 'Phẫu thuật',
    source: 'API.Manage HisOperationQuery',
    columns: [
      { field: 'SSDM', label: 'Mã phẫu thuật' },
      { field: 'SSMC', label: 'Tên phẫu thuật' },
      { field: 'SSJB', label: 'Cấp phẫu thuật' },
      { field: 'SSDM_HIS', label: 'Mã HIS' },
    ],
    searchFields: ['SSDM', 'SSMC', 'SSDM_HIS'],
    note: 'Tên phẫu thuật hiển thị nguyên văn như hệ thống gốc (phần lớn tiếng Trung, chưa dịch).',
  },
};

// dot-2088: z.coerce.number nhan hex/exponent/rong (0x10->16, 1e2->100, ''->0)
// thanh phan trang gia (mau sett dot-1683/cis dot-1756) — chi nguyen thap
// phan thuan qua intParamOf, dang hong -> NaN -> 400 nhu gia tri am/0 cu.
export const CatalogQuerySchema = z.object({
  kind: z.enum(CATALOG_KINDS),
  keyword: z.string().max(100).default(''),
  page: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100000)).default(1),
  pageSize: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100)).default(15),
});
export type CatalogQuery = z.infer<typeof CatalogQuerySchema>;

/** Validate query BFF; trả null khi tham số sai (route map thành 400). */
export function parseCatalogQuery(sp: URLSearchParams): CatalogQuery | null {
  const parsed = CatalogQuerySchema.safeParse({
    kind: sp.get('kind') ?? undefined,
    keyword: sp.get('keyword') ?? '',
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });
  return parsed.success ? parsed.data : null;
}

/** Hiển thị ô bảng: null/rỗng → —, còn lại nguyên văn. */
export function cellText(v: unknown, key?: string): string {
  return formatCellValue(v, key);
}
