/**
 * Bảng hàng đợi khám ngoại trú — helper thuần (dễ unit test).
 * Dữ liệu THẬT từ Sett.API OutPatientRegistrationQuery qua BFF đã có
 * /api/sett/registration; field thật: mzh, blh, brxm, ksmc, ysxm, ghsj,
 * mjzbz, mjzbzValue, brxzmc, zjh, queno. Không mock, không hardcode bệnh nhân.
 */

export interface QueueRow {
  mzh?: string | null;
  blh?: string | null;
  brxm?: string | null;
  ksmc?: string | null;
  ysxm?: string | null;
  ghsj?: string | null;
  mjzbz?: string | null;
  mjzbzValue?: string | null;
  brxzmc?: string | null;
  zjh?: string | null;
  queno?: number | null;
  /** Mã pinyin/tên viết tắt của bệnh nhân (vd "AB" cho "A Binh") — proc
   * OutPatientRegistrationQuery LIKE theo py, Sett.API trả về trong dòng. */
  py?: string | null;
}

export interface QueueGroup {
  dept: string;
  rows: QueueRow[];
}

/** Khoa chưa có tên trong dữ liệu -> nhóm riêng, không bịa tên khoa. */
export function deptLabel(ksmc: string | null | undefined): string {
  const s = (ksmc ?? '').trim();
  return s === '' ? 'Chưa phân khoa' : s;
}

/** Nhóm theo khoa (ksmc); khoa xếp theo tên (vi-VN), dòng trong khoa xếp theo queno tăng dần (null xuống cuối). */
export function groupQueueByDept(rows: QueueRow[]): QueueGroup[] {
  const map = new Map<string, QueueRow[]>();
  for (const r of rows) {
    const dept = deptLabel(r.ksmc);
    const list = map.get(dept);
    if (list) list.push(r);
    else map.set(dept, [r]);
  }
  const groups: QueueGroup[] = [...map.entries()].map(([dept, list]) => ({
    dept,
    rows: [...list].sort((a, b) => {
      const qa = a.queno ?? Number.POSITIVE_INFINITY;
      const qb = b.queno ?? Number.POSITIVE_INFINITY;
      return qa - qb;
    }),
  }));
  groups.sort((a, b) => a.dept.localeCompare(b.dept, 'vi-VN'));
  return groups;
}

/** Lọc nhanh theo tên bệnh nhân / mã khám (mzh) / số bệnh án (blh) / mã pinyin
 * (py, vd "AB" cho "A Binh"), không phân biệt hoa thường. Khớp py ở client
 * là bắt buộc: BFF đã trả dòng khớp py từ proc, nhưng lọc cũ chỉ xét
 * brxm/mzh/blh nên "AB" bị loại khỏi danh sách đang hiển thị. */
export function filterQueueRows<T extends QueueRow>(rows: T[], keyword: string): T[] {
  const q = keyword.trim().toLowerCase();
  if (q === '') return rows;
  return rows.filter((r) =>
    [r.brxm, r.mzh, r.blh, r.py].some((v) => (v ?? '').toLowerCase().includes(q)),
  );
}

/** Khóa định danh 1 dòng để trạng thái "đã gọi" cục bộ (không ghi DB). */
export function queueRowKey(r: QueueRow): string {
  return r.mzh ?? `${r.brxm ?? ''}|${r.queno ?? ''}`;
}
