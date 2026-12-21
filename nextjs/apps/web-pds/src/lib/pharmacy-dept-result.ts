/**
 * dot-2150 (verify144): parse payload BFF của PharmacyDeptSearch —
 * fail-closed, không rỗng giả.
 *
 * Đối chiếu spec trực tiếp:
 * - .NET PDS.API `PharmacyDepartment/EmpowermentPharmacyDepartmentQuery`
 *   SUCCESS kèm `data = SelectEmpowermentYfbmByYp(...)` kiểu
 *   `List<SysPharmacyDepartmentVEntity>` (rỗng thật khi thuốc chưa
 *   được ủy quyền cho dược nào).
 * - BFF `/api/pds/pharmacy-departments` trả ok:true kèm
 *   `rows: departments` (từ `typedRows(PharmacyDeptSchema)` — luôn
 *   mảng object), `total: departments.length`, `drug` object|null,
 *   `ypId` chuỗi số đã validate, `notes` mảng chuỗi cố định.
 * - BFF `/api/pds/medicines` trả ok:true kèm `rows` từ
 *   `paginateRows(filtered.map(...))` — luôn mảng object.
 *
 * Nên ok:true mà rows không phải mảng, mảng chứa dòng không phải
 * object, total lệch rows.length, notes không phải mảng chuỗi hay
 * drug/ypId lệch kiểu là payload hỏng — phải báo lỗi thay vì
 * `Array.isArray(...) ? ... : []`/lọc bỏ dòng làm "Không tìm thấy
 * thuốc" / "chưa được ủy quyền cho dược nào" giả hoặc đếm thiếu.
 * `[]` thật giữ nguyên là rỗng. Dòng thuốc object nhưng ypId
 * thiếu/trùng vẫn do component loại khi chọn (dot-1959/2065) —
 * đó là lọc UX trên dữ liệu đúng-spec, không phải nuốt payload hỏng.
 */
export interface MedicinePick {
  ypId: number | null;
  ypCode: string | null;
  ypmc: string | null;
  ypgg: string | null;
  zxdw: string | null;
}

export interface PharmacyDeptRow {
  yfbmId: number | null;
  yfbmmc: string | null;
  yfbmCode: string | null;
  mzzybz: string | null;
  yjbmjb: number | null;
  ksCode: string | null;
  zt: string | null;
}

export interface PharmacyDeptResult {
  ypId: string;
  drug: MedicinePick | null;
  rows: PharmacyDeptRow[];
  total: number;
  notes: string[];
}

function isObjectRow(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function objectRows<T>(rows: unknown, message: string): T[] {
  if (!Array.isArray(rows) || rows.some((r) => !isObjectRow(r))) {
    throw new Error(message);
  }
  return rows as T[];
}

/** rows của BFF /api/pds/medicines (tìm thuốc để lấy ypId). */
export function parseMedicinePickRows(rows: unknown): MedicinePick[] {
  return objectRows<MedicinePick>(rows, 'Dữ liệu danh mục thuốc không hợp lệ');
}

/** Toàn bộ payload ok:true của BFF /api/pds/pharmacy-departments. */
export function parsePharmacyDeptResult(json: unknown): PharmacyDeptResult {
  const message = 'Dữ liệu bộ phận nhà thuốc không hợp lệ';
  if (!isObjectRow(json)) throw new Error(message);
  const rows = objectRows<PharmacyDeptRow>(json.rows, message);
  if (
    typeof json.ypId !== 'string' ||
    !/^\d+$/.test(json.ypId) ||
    (json.drug !== null && !isObjectRow(json.drug)) ||
    json.total !== rows.length ||
    !Array.isArray(json.notes) ||
    json.notes.some((n) => typeof n !== 'string')
  ) {
    throw new Error(message);
  }
  return {
    ypId: json.ypId,
    drug: json.drug as MedicinePick | null,
    rows,
    total: rows.length,
    notes: json.notes as string[],
  };
}
