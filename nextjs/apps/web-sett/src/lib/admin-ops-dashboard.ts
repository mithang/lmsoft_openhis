import { isDischarged, parseSettDateTime, type InHosRow, type OpdRow } from './ops-dashboard';

/**
 * Dashboard vận hành góc quản trị — logic thuần (dễ unit test).
 * Tính năng #77 (nghiên cứu đợt 8 §#77), vòng dot-79: mở rộng dashboard
 * #11 (`OpsDashboard`) bằng 3 lớp — KPI tổng (mỗi KPI có "so với cái gì"),
 * widget theo khoa (chờ khám / nội trú / đã ra viện / % lấp đầy — % lấp
 * đầy LOẠI, không tổng số giường), việc cần chú ý (BN chờ lâu nhất +
 * thuốc sắp hết hạn CHƯA CÓ DỮ LIỆU #82).
 *
 * Nguồn dữ liệu THẬT (BFF đã wire, không mock, không hardcode BN):
 * - Chờ khám: `/api/sett/registration` (OutPatientRegistrationQuery).
 * - Nội trú: `/api/sett/in-hos-patients` (InHosPatientQuery).
 * - Lịch sử khám thẻ demo: `/api/sett/reg-record?kh=10000` (OutpatRegRecord).
 * - Thuốc: `/api/drug-usage` (43) + `/api/drug-formulations` (36).
 * - Khoa/khu/quan hệ: `/api/danh-muc/khoa|khu-benh|khu-theo-khoa`
 *   (GetsysDepartList / GetsysPatiAreaList / GetsysWardDeptRelation).
 *
 * QUY ƯỚC JOIN (probe live 2026-12-13, xem admin-ops.ts):
 * - Chờ khám theo khoa: trực tiếp từ registration `ksmc` → khớp TÊN khoa
 *   trong GetsysDepartList (registration không trả mã khoa). Không khớp
 *   tên → đếm vào `unassignedWaiting`, UI ghi rõ, không bịa khoa.
 * - Nội trú theo khoa: `InHosPatientQuery.bqmc` (tên khu, BN không có
 *   bqCode) → khu (`GetsysPatiAreaList`, khớp tên) → mã khu → khoa
 *   (`GetsysWardDeptRelation`, field `bq`→`ks`). Không khớp → đếm vào
 *   `unassignedInHos`, UI ghi rõ.
 * - 1 khu có thể gắn NHIỀU khoa (demo: khu 00000012 "Khu 1 Khoa Noi" gắn
 *   cả KS01 lẫn KS09) — BN ở khu đó được đếm ở CẢ 2 widget khoa, widget
 *   đánh dấu `sharedArea: true`, UI ghi rõ khu chung; KPI TỔNG vẫn đếm
 *   BN 1 lần (không nhân đôi ở KPI).
 * - Đã xuất viện = zybz "3" (quy ước #11 hiện có — `OpsDashboard` đếm đã
 *   xuất viện = `cyrq` khác rỗng; ở đây dùng chung `isDischarged` của
 *   ops-dashboard.ts: zybz "3" đã probe live với zyh 01000).
 */

export interface DeptRow {
  code?: string | null;
  name?: string | null;
  zt?: string | number | boolean | null;
}

export interface AreaRow {
  bqCode?: string | null;
  bqmc?: string | null;
}

export interface RelationRow {
  ks?: string | null;
  bq?: string | null;
}

export interface RegRecordFeeRow {
  ghf?: number | null;
  zlf?: number | null;
}

export interface ActiveDept {
  code: string;
  name: string;
}

function nonEmpty(v: string | null | undefined): string | null {
  // dot-1575: runtime không phải chuỗi (số/object từ API) crash .trim.
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s === '' ? null : s;
}

/** Khoa đang hoạt động: zt = "1" (chuỗi hoặc số 1), có mã + tên; trùng mã thì giữ dòng đầu. */
function validRows<T>(rows: T[]): T[] {
  return Array.isArray(rows)
    ? rows.filter((r) => typeof r === 'object' && r !== null && !Array.isArray(r))
    : [];
}

export function isActiveDept(row: DeptRow): boolean {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return false;
  // dot-1602: String(['1']) === '1' biến zt mảng thành khoa đang hoạt động giả.
  const active = row.zt === 1 || (typeof row.zt === 'string' && row.zt.trim() === '1');
  return active && nonEmpty(row.code) !== null && nonEmpty(row.name) !== null;
}

export function activeDepartments(departments: DeptRow[]): ActiveDept[] {
  const seen = new Set<string>();
  const out: ActiveDept[] = [];
  for (const d of validRows(departments)) {
    if (!isActiveDept(d)) continue;
    const code = nonEmpty(d.code) as string;
    if (seen.has(code)) continue;
    seen.add(code);
    out.push({ code, name: nonEmpty(d.name) as string });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'vi-VN'));
}

export interface DeptWidget {
  code: string;
  name: string;
  /** Ca chờ khám (registration ksmc khớp tên khoa). */
  waiting: number;
  /** BN đang nằm (zybz khác "3") ở khu gắn với khoa. */
  currentlyIn: number;
  /** BN đã ra viện (zybz "3") ở khu gắn với khoa. */
  discharged: number;
  /** true khi khu của BN gắn với >1 khoa (BN hiện ở cả 2 widget — xem ghi chú trên file). */
  sharedArea: boolean;
}

export interface DeptWidgetsResult {
  /** Chỉ khoa có ≥1 số khác 0, xếp theo tổng giảm dần rồi tên. */
  widgets: DeptWidget[];
  /** Số khoa zt=1 còn lại (toàn 0) — UI hiện 1 dòng tóm tắt, không vẽ widget rỗng. */
  zeroDeptCount: number;
  zeroDeptNames: string[];
  /** Ca chờ khám không gán được khoa (ksmc không khớp tên khoa nào). */
  unassignedWaiting: number;
  unassignedWaitingLabels: string[];
  /** BN nội trú không gán được khoa (bqmc không khớp khu/quan hệ nào). */
  unassignedInHos: number;
  /** Mã khoa có khu chung với khoa khác (BN ở khu đó đếm ở nhiều widget). */
  sharedAreaDeptCodes: string[];
}

export function buildDeptWidgets(input: {
  opdRows: OpdRow[];
  inHosRows: InHosRow[];
  departments: DeptRow[];
  areas: AreaRow[];
  relations: RelationRow[];
}): DeptWidgetsResult {
  const safe = (input ?? {}) as typeof input;
  const active = activeDepartments(safe.departments);
  const deptByName = new Map(active.map((d) => [d.name.trim(), d]));
  const areaCodeByName = new Map<string, string>();
  for (const a of validRows(safe.areas)) {
    const name = nonEmpty(a.bqmc);
    const code = nonEmpty(a.bqCode);
    if (name && code && !areaCodeByName.has(name)) areaCodeByName.set(name, code);
  }
  const deptCodesByAreaCode = new Map<string, string[]>();
  for (const r of validRows(safe.relations)) {
    const areaCode = nonEmpty(r.bq);
    const deptCode = nonEmpty(r.ks);
    if (!areaCode || !deptCode) continue;
    if (!active.some((d) => d.code === deptCode)) continue;
    const list = deptCodesByAreaCode.get(areaCode) ?? [];
    if (!list.includes(deptCode)) list.push(deptCode);
    deptCodesByAreaCode.set(areaCode, list);
  }

  const counts = new Map<string, { waiting: number; currentlyIn: number; discharged: number; sharedArea: boolean }>();
  const ensure = (code: string) => {
    let c = counts.get(code);
    if (!c) {
      c = { waiting: 0, currentlyIn: 0, discharged: 0, sharedArea: false };
      counts.set(code, c);
    }
    return c;
  };

  let unassignedWaiting = 0;
  const unassignedWaitingLabels: string[] = [];
  for (const r of validRows(safe.opdRows)) {
    const dept = deptByName.get(nonEmpty(r.ksmc) ?? '');
    if (!dept) {
      unassignedWaiting += 1;
      const label = nonEmpty(r.ksmc) ?? 'Chưa phân khoa';
      if (!unassignedWaitingLabels.includes(label)) unassignedWaitingLabels.push(label);
      continue;
    }
    ensure(dept.code).waiting += 1;
  }

  let unassignedInHos = 0;
  const sharedAreaDeptCodes: string[] = [];
  for (const r of validRows(safe.inHosRows)) {
    const areaCode = areaCodeByName.get(nonEmpty(r.bqmc) ?? '');
    const deptCodes = areaCode ? (deptCodesByAreaCode.get(areaCode) ?? []) : [];
    if (deptCodes.length === 0) {
      unassignedInHos += 1;
      continue;
    }
    const discharged = isDischarged(r.zybz);
    const shared = deptCodes.length > 1;
    for (const code of deptCodes) {
      const c = ensure(code);
      if (discharged) c.discharged += 1;
      else c.currentlyIn += 1;
      if (shared) {
        c.sharedArea = true;
        if (!sharedAreaDeptCodes.includes(code)) sharedAreaDeptCodes.push(code);
      }
    }
  }

  const widgets: DeptWidget[] = [];
  const zeroDeptNames: string[] = [];
  for (const d of active) {
    const c = counts.get(d.code);
    const total = (c?.waiting ?? 0) + (c?.currentlyIn ?? 0) + (c?.discharged ?? 0);
    if (total === 0) {
      zeroDeptNames.push(d.name);
      continue;
    }
    widgets.push({
      code: d.code,
      name: d.name,
      waiting: c?.waiting ?? 0,
      currentlyIn: c?.currentlyIn ?? 0,
      discharged: c?.discharged ?? 0,
      sharedArea: c?.sharedArea ?? false,
    });
  }
  widgets.sort(
    (a, b) =>
      b.waiting + b.currentlyIn + b.discharged - (a.waiting + a.currentlyIn + a.discharged) ||
      a.name.localeCompare(b.name, 'vi-VN'),
  );
  return {
    widgets,
    zeroDeptCount: zeroDeptNames.length,
    zeroDeptNames,
    unassignedWaiting,
    unassignedWaitingLabels,
    unassignedInHos,
    sharedAreaDeptCodes: sharedAreaDeptCodes.sort((a, b) => a.localeCompare(b, 'vi-VN')),
  };
}

export interface SharedArea {
  areaName: string;
  deptNames: string[];
}

/**
 * Khu gắn với >1 khoa (quan hệ khoa–khu nhiều–nhiều) — UI ghi rõ để BN ở
 * khu đó không bị hiểu là đếm trùng ở KPI tổng (KPI tổng đếm BN 1 lần).
 */
export function sharedAreas(input: { areas: AreaRow[]; relations: RelationRow[]; departments: DeptRow[] }): SharedArea[] {
  const safe = (input ?? {}) as typeof input;
  const active = activeDepartments(safe.departments);
  const nameByCode = new Map(active.map((d) => [d.code, d.name]));
  const areaNameByCode = new Map<string, string>();
  for (const a of validRows(safe.areas)) {
    const code = nonEmpty(a.bqCode);
    const name = nonEmpty(a.bqmc);
    if (code && name && !areaNameByCode.has(code)) areaNameByCode.set(code, name);
  }
  const deptCodesByAreaCode = new Map<string, string[]>();
  for (const r of validRows(safe.relations)) {
    const areaCode = nonEmpty(r.bq);
    const deptCode = nonEmpty(r.ks);
    if (!areaCode || !deptCode || !nameByCode.has(deptCode)) continue;
    const list = deptCodesByAreaCode.get(areaCode) ?? [];
    if (!list.includes(deptCode)) list.push(deptCode);
    deptCodesByAreaCode.set(areaCode, list);
  }
  const out: SharedArea[] = [];
  for (const [areaCode, deptCodes] of deptCodesByAreaCode) {
    if (deptCodes.length < 2) continue;
    out.push({
      areaName: areaNameByCode.get(areaCode) ?? areaCode,
      deptNames: deptCodes.map((c) => nameByCode.get(c) as string).sort((a, b) => a.localeCompare(b, 'vi-VN')),
    });
  }
  return out.sort((a, b) => a.areaName.localeCompare(b.areaName, 'vi-VN'));
}

/** Tổng phí lịch sử của các lần khám (ghf + zlf từng dòng; null/không phải số = 0, không đoán). */
export function sumRegRecordFees(input: RegRecordFeeRow[]): { visits: number; totalFee: number } {
  const rows = validRows(input);
  let totalFee = 0;
  for (const r of rows) {
    // dot-1575: Infinity lọt qua !isNaN thành tổng phí Infinity.
    totalFee += (typeof r.ghf === 'number' && Number.isFinite(r.ghf) ? r.ghf : 0) + (typeof r.zlf === 'number' && Number.isFinite(r.zlf) ? r.zlf : 0);
  }
  return { visits: rows.length, totalFee };
}

/** BN chờ lâu nhất = ca có ghsj đọc được SỚM NHẤT; không đọc được ngày nào → null (không đoán). */
export function longestWaitingPatient(rows: OpdRow[]): OpdRow | null {
  let best: { ms: number; row: OpdRow } | null = null;
  for (const r of validRows(rows)) {
    const ms = parseSettDateTime(r.ghsj);
    if (ms === null) continue;
    if (!best || ms < best.ms) best = { ms, row: r };
  }
  return best?.row ?? null;
}

export interface AdminKpis {
  waiting: number;
  inHosTotal: number;
  currentlyIn: number;
  discharged: number;
  regVisits: number;
  regTotalFee: number;
  drugUsageCount: number;
  drugFormulationCount: number;
  deptCount: number;
}

/**
 * KPI tổng góc quản trị — mỗi số đều đếm từ dữ liệu thật đã tải; "so với
 * cái gì" do component ghi kèm từng KPI (không có hôm qua/hôm nay thật nên
 * so sánh trong chính dữ liệu: chờ : nội trú, đang nằm : đã ra viện,
 * cách dùng : dạng bào chế, lịch sử thẻ demo : doanh thu ngày — LOẠI).
 */
export function buildAdminKpis(input: {
  opdRows: OpdRow[];
  inHosRows: InHosRow[];
  regRecordRows: RegRecordFeeRow[];
  drugUsageCount: number;
  drugFormulationCount: number;
  departments: DeptRow[];
}): AdminKpis {
  const safe = (input ?? {}) as typeof input;
  const opdRows = validRows(safe.opdRows);
  const inHosRows = validRows(safe.inHosRows);
  const currentlyIn = inHosRows.filter((r) => !isDischarged(r.zybz)).length;
  const fees = sumRegRecordFees(safe.regRecordRows);
  const count = (v: unknown): number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0;
  return {
    waiting: opdRows.length,
    inHosTotal: inHosRows.length,
    currentlyIn,
    discharged: inHosRows.length - currentlyIn,
    regVisits: fees.visits,
    regTotalFee: fees.totalFee,
    drugUsageCount: count(safe.drugUsageCount),
    drugFormulationCount: count(safe.drugFormulationCount),
    deptCount: activeDepartments(safe.departments).length,
  };
}
