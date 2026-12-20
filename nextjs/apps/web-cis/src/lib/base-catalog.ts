import { z } from 'zod';
import { PatiAreaSchema } from './ward-bed';
import { parseDecimalNumber } from './text-normalize';

/**
 * Danh mục nền CIS chỉ-đọc — dot-128 (#141, research-16 mục 16h).
 * File client-safe (schema + cấu hình tab + hàm thuần) để BaseCatalogHub
 * import được; gọi BaseAPI thật ở BFF `api/danh-muc/[slug]` bằng app-token
 * His.NextJS → HIS.BaseAPI qua helper `fetchCatalog` sẵn có (dot-112).
 *
 * Probe-gate sống 2026-12-14 (hidden_files/dot-128-probe/probe.json,
 * khớp probe 16h): GetsysDepartList 18 (17 org demo — tab khoa dùng route
 * tĩnh cũ đã lọc org), GetsysStaffDutyList 10 dòng gán chức vụ
 * (8 dutyCode khác nhau, 2 nhân viên), GetsysNationList 71 (có "Kinh"),
 * GetsysNationalityList 262 (có "Viet Nam"), GetsysPatiAreaList 3 khu.
 *
 * GIỚI HẠN THẬT: dân tộc/quốc tịch là danh mục dùng chung toàn hệ thống
 * (không có organizeId) nên BFF không lọc theo tổ chức; chức vụ là bảng
 * GÁN chức vụ theo nhân viên (1 người nhiều dòng), không phải danh mục
 * chức vụ thuần. Thêm/sửa danh mục là ghi — chờ quyết #1. Cài đặt khoa
 * khám/đặt lịch (VisitDeptSet/Bespeak) vẫn ở DB CIS nội bộ, trang ghi rõ
 * blocked, không nút giả.
 */

// dot-1767: zt/px/kflb... object/mảng từng ném vỡ cả danh sách vì
// 1 dòng (union chỉ string/number/boolean, sót sau optStr dot-1756);
// giữ nguyên vô hướng string/số hữu hạn/boolean/null như cũ (test cũ
// khóa zt số giữ số), sai kiểu thành null như thiếu.
const looseStr = z
  .unknown()
  .optional()
  .transform(
    (v): string | number | boolean | null | undefined =>
      v === undefined ||
      v === null ||
      typeof v === 'string' ||
      typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v))
        ? (v as string | number | boolean | null | undefined)
        : null,
  );
// dot-1652: dutyCode/mzCode/gjCode số, mzId/gjId chuỗi số từng vỡ
// parse cả danh mục nền vì 1 dòng.
const optStr = z
  .unknown()
  .optional()
  .transform((v) =>
    // dot-1756: mã/tên object/mảng từng ném vỡ cả danh sách vì 1
    // dòng (union chỉ string/number/boolean); sai kiểu thành thiếu
    // như boolean dot-1662, không hiện '[object Object]'.
    typeof v === 'string' ||
          (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
const optNum = z
  .unknown()
  .optional()
  .transform((v) => {
    // dot-1756: '+5'/'.5'/'5.' là số thật như normalizeNumericCode
    // dot-1743; boolean/object/mảng thành null thay vì ném vỡ.
    return parseDecimalNumber(v);
  });

/** 1 dòng gán chức vụ nhân viên — GetsysStaffDutyList, 10 dòng probe. */
export const StaffDutySchema = z
  .object({
    staffId: optStr,
    staffName: optStr,
    staffPY: optStr,
    staffGh: optStr,
    organizeId: optStr,
    dutyCode: optStr,
    dutyName: optStr,
    zt: looseStr,
    kflb: looseStr,
  })
  .passthrough();
export type StaffDuty = z.infer<typeof StaffDutySchema>;

/** 1 dân tộc — GetsysNationList, 71 dòng probe (zt null thật). */
export const NationSchema = z
  .object({
    mzId: optNum,
    mzCode: optStr,
    mzmc: optStr,
    py: optStr,
    zt: looseStr,
  })
  .passthrough();
export type Nation = z.infer<typeof NationSchema>;

/** 1 quốc tịch — GetsysNationalityList, 262 dòng probe (zt null thật). */
export const NationalitySchema = z
  .object({
    gjId: optNum,
    gjCode: optStr,
    gjmc: optStr,
    py: optStr,
    zt: looseStr,
  })
  .passthrough();
export type Nationality = z.infer<typeof NationalitySchema>;

export { PatiAreaSchema };
export type { PatiArea } from './ward-bed';

/* ---- Cấu hình tab hub (slug = đoạn cuối BFF /api/danh-muc/<slug>) ---- */

export interface BaseCatalogTab {
  slug: string;
  label: string;
  /** Endpoint BaseAPI thật (hiển thị nguồn + BFF dùng map riêng theo slug). */
  endpoint: string;
  caption: string;
  searchPlaceholder: string;
  searchKeys: string[];
  columns: { key: string; header: string; mono?: boolean }[];
  rowKeyFields: string[];
  pageSize: number;
  note: string;
}

export const BASE_CATALOG_TABS: BaseCatalogTab[] = [
  {
    slug: 'khoa',
    label: 'Khoa / Phòng',
    endpoint: 'GetsysDepartList',
    caption: 'Danh sách khoa/phòng',
    searchPlaceholder: 'Tìm khoa (tên / mã / mã vần)',
    searchKeys: ['name', 'code', 'py'],
    columns: [
      { key: 'code', header: 'Mã khoa', mono: true },
      { key: 'name', header: 'Tên khoa' },
      { key: 'py', header: 'Mã vần', mono: true },
      { key: 'ybksbm', header: 'Mã khoa BHYT', mono: true },
    ],
    rowKeyFields: ['id'],
    pageSize: 10,
    note: 'máy chủ lọc theo tổ chức của phiên đăng nhập (dữ liệu gốc còn gồm khoa của tổ chức khác). Trang chi tiết: /khoa-phong.',
  },
  {
    slug: 'chuc-vu',
    label: 'Chức vụ nhân viên',
    endpoint: 'GetsysStaffDutyList',
    caption: 'Danh sách gán chức vụ nhân viên',
    searchPlaceholder: 'Tìm theo nhân viên / mã nhân viên / chức vụ',
    searchKeys: ['staffName', 'staffGh', 'dutyCode', 'dutyName'],
    columns: [
      { key: 'staffGh', header: 'Mã nhân viên', mono: true },
      { key: 'staffName', header: 'Nhân viên' },
      { key: 'dutyCode', header: 'Mã chức vụ', mono: true },
      { key: 'dutyName', header: 'Chức vụ' },
      { key: 'zt', header: 'Trạng thái', mono: true },
    ],
    rowKeyFields: ['staffGh', 'dutyCode'],
    pageSize: 10,
    note: 'Bảng gán chức vụ theo nhân viên — một người có thể có nhiều dòng chức vụ. máy chủ lọc theo tổ chức của phiên.',
  },
  {
    slug: 'dan-toc',
    label: 'Dân tộc',
    endpoint: 'GetsysNationList',
    caption: 'Danh mục dân tộc',
    searchPlaceholder: 'Tìm dân tộc (tên / mã / mã vần), ví dụ: Kinh',
    searchKeys: ['mzmc', 'mzCode', 'py'],
    columns: [
      { key: 'mzCode', header: 'Mã dân tộc', mono: true },
      { key: 'mzmc', header: 'Tên dân tộc' },
      { key: 'py', header: 'Mã vần', mono: true },
    ],
    rowKeyFields: ['mzCode'],
    pageSize: 15,
    note: 'Danh mục dùng chung toàn hệ thống (không theo tổ chức) — dùng khi khai hồ sơ bệnh nhân.',
  },
  {
    slug: 'quoc-tich',
    label: 'Quốc tịch',
    endpoint: 'GetsysNationalityList',
    caption: 'Danh mục quốc tịch',
    searchPlaceholder: 'Tìm quốc tịch (tên / mã / mã vần), ví dụ: Viet Nam',
    searchKeys: ['gjmc', 'gjCode', 'py'],
    columns: [
      { key: 'gjCode', header: 'Mã quốc tịch', mono: true },
      { key: 'gjmc', header: 'Tên quốc tịch' },
      { key: 'py', header: 'Mã vần', mono: true },
    ],
    rowKeyFields: ['gjId', 'gjCode'],
    pageSize: 15,
    note: 'Danh mục dùng chung toàn hệ thống (không theo tổ chức) — dùng khi khai hồ sơ bệnh nhân.',
  },
  {
    slug: 'khu-benh',
    label: 'Khu bệnh',
    endpoint: 'GetsysPatiAreaList',
    caption: 'Danh sách khu bệnh',
    searchPlaceholder: 'Tìm khu bệnh (tên / mã / mã vần)',
    searchKeys: ['bqmc', 'bqCode', 'py'],
    columns: [
      { key: 'bqCode', header: 'Mã khu', mono: true },
      { key: 'bqmc', header: 'Tên khu bệnh' },
      { key: 'py', header: 'Mã vần', mono: true },
      { key: 'zt', header: 'Trạng thái', mono: true },
    ],
    rowKeyFields: ['bqCode'],
    pageSize: 10,
    note: 'máy chủ lọc theo tổ chức của phiên. Quan hệ khoa–khu ở trang /quan-ly-giuong.',
  },
];

export function baseCatalogTabBySlug(slug: string): BaseCatalogTab | null {
  // dot-1607: slug đệm trim như route danh-muc dot-1597.
  return BASE_CATALOG_TABS.find((t) => t.slug === slug.trim()) ?? null;
}

/** Số chức vụ khác nhau trong bảng gán chức vụ (probe: 10 dòng → 8 mã).
 * dot-1563: trim trước dedupe — ' A '/'A' là một mã, mã
 * chỉ-khoảng-trắng không tính là một chức vụ. */
export function distinctDutyCount(rows: Partial<StaffDuty>[]): number {
  return new Set(
    rows
      .map((r) => (typeof r.dutyCode === 'string' ? r.dutyCode.trim() : ''))
      .filter((c) => c !== ''),
  ).size;
}

/** Trang danh mục/từ điển CIS đã có — hub chỉ gom link, không nhân bản. */
export const BASE_CATALOG_LINKS = [
  { href: '/khoa-phong', label: 'Khoa / Phòng', note: 'Chi tiết khoa, mã BHYT' },
  { href: '/quan-ly-giuong', label: 'Khu bệnh & giường', note: 'Quan hệ khoa–khu' },
  { href: '/tu-dien-chan-doan', label: 'Từ điển chẩn đoán', note: 'Tra mã chẩn đoán' },
  { href: '/tu-dien-thu-thuat', label: 'Từ điển thủ thuật', note: 'Tra mã phẫu thuật/thủ thuật' },
  { href: '/tra-cuu-cach-dung-thuoc', label: 'Cách dùng thuốc', note: 'Tra cách dùng theo dạng bào chế' },
] as const;
