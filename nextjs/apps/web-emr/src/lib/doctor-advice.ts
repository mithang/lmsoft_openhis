/**
 * Y lệnh bệnh nhân chỉ-đọc EMR (dot-134 #147) — logic thuần cho trang
 * /xem-y-lenh, copy mẫu MRQC /y-lenh dot-60. Dữ liệu thật từ WebAPI.Manage
 * 8016 `GetDoctorAdviceRecore` qua BFF /api/xem-y-lenh; file này chỉ chứa
 * whitelist tham số + cấu hình cột, không chứa dữ liệu bệnh nhân.
 */

export const YZLX_OPTIONS = [
  { value: 'cq', label: 'cq — Dài hạn' },
  { value: 'ls', label: 'ls — Tạm thời' },
  { value: 'dr', label: 'dr — Trong ngày' },
  { value: 'zx', label: 'zx — Đang thực hiện' },
] as const;

export type Yzlx = (typeof YZLX_OPTIONS)[number]['value'];

export const DEFAULT_ZYH = '01000';
export const DEFAULT_YZLX: Yzlx = 'cq';

export interface DoctorAdviceQuery {
  zyh: string;
  yzlx: Yzlx;
}

/**
 * Parse tham số tra cứu: thiếu → mặc định zyh=01000, yzlx=cq (demo đã probe
 * 4 dòng). zyh rỗng sau trim hoặc yzlx ngoài whitelist → null (BFF trả 400).
 */
export function parseDoctorAdviceQuery(params: URLSearchParams): DoctorAdviceQuery | null {
  const rawZyh = params.get('zyh');
  const zyh = rawZyh === null ? DEFAULT_ZYH : rawZyh.trim();
  if (!zyh) return null;
  const rawYzlx = params.get('yzlx');
  const yzlx = rawYzlx === null ? DEFAULT_YZLX : rawYzlx.trim();
  if (!YZLX_OPTIONS.some((o) => o.value === yzlx)) return null;
  return { zyh, yzlx: yzlx as Yzlx };
}

export interface AdviceColumn {
  field: string;
  label: string;
}

/** Cột bảng chính — copy MRQC /y-lenh dot-60. */
export const ADVICE_COLUMNS: AdviceColumn[] = [
  { field: 'Yzlb', label: 'Loại y lệnh' },
  { field: 'Yzmc', label: 'Tên y lệnh / thuốc' },
  { field: 'Yzjl', label: 'Liều lượng' },
  { field: 'Yfmc', label: 'Cách dùng' },
  { field: 'Yzpcmc', label: 'Tần suất' },
  { field: 'Kssj', label: 'Bắt đầu' },
];

/** Chi tiết một dòng y lệnh — copy MRQC /y-lenh dot-60. */
export const ADVICE_DETAILS: AdviceColumn[] = [
  { field: 'Yzlb', label: 'Loại y lệnh' },
  { field: 'Yzlx', label: 'Loại y lệnh' },
  { field: 'Yzmc', label: 'Tên y lệnh / thuốc' },
  { field: 'Yzjl', label: 'Liều lượng' },
  { field: 'Yfmc', label: 'Cách dùng' },
  { field: 'Yzpcmc', label: 'Tần suất' },
  { field: 'Sl', label: 'Số lượng' },
  { field: 'Zycldw', label: 'Đơn vị' },
  { field: 'Xmdm', label: 'Mã thuốc' },
  { field: 'Ysmc', label: 'Bác sĩ kê' },
  { field: 'Kssj', label: 'Bắt đầu' },
  { field: 'Tzsj', label: 'Dừng' },
  { field: 'Zxr', label: 'Người thực hiện' },
  { field: 'Zxsj', label: 'Giờ thực hiện' },
  { field: 'Shsj', label: 'Giờ duyệt' },
  { field: 'Yzzt', label: 'Trạng thái' },
];

/**
 * dot-2202 (partial-fix155, fail-closed): spec BFF GET /api/xem-y-lenh —
 * thành công luôn {ok:true, data, count: data.length}, lỗi luôn
 * {ok:false, error: chuỗi}. Nguồn .NET MedicalDoctorsAdviceController
 * GetDoctorAdviceRecore trả BusResult<List<MedicalDoctorsAdviceVo>>
 * SUCCESS + Data=list (service query SQL trả list, [] là rỗng thật);
 * BFF qua typedRows(DoctorAdviceSchema) nên data luôn mảng object,
 * field trong dòng nullable hợp lệ (Zh/Tzr/DeptName... null) giữ nguyên.
 * Trước đây client `res?.data ?? []` + `count ?? rows.length`: ok:true mà
 * data thiếu/không phải mảng thành "Không tìm thấy y lệnh nào" giả, dòng
 * null/rác crash render, count thiếu/hỏng lùi thành tổng tự suy hoặc hiện
 * nguyên số âm/thập phân. Nay lệch spec → error tường minh, rows/count
 * rỗng; [] thật + count 0 giữ nguyên.
 */
export function adviceListState(json: unknown): {
  rows: Record<string, unknown>[];
  count: number;
  error: string | null;
} {
  const fail = (error: string) => ({ rows: [], count: 0, error });
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return fail('Không tải được danh sách y lệnh');
  }
  const d = json as { ok?: unknown; error?: unknown; data?: unknown; count?: unknown };
  if (d.ok !== true) {
    return fail(
      typeof d.error === 'string' && d.error.trim()
        ? d.error.trim()
        : 'Không tải được danh sách y lệnh',
    );
  }
  // ok:true mà vẫn kèm error thật là envelope mâu thuẫn (mẫu dot-2162).
  if (typeof d.error === 'string' && d.error.trim()) return fail(d.error.trim());
  if (d.error !== undefined && d.error !== null && typeof d.error !== 'string') {
    return fail('Không tải được danh sách y lệnh');
  }
  if (!Array.isArray(d.data)) return fail('Không tải được danh sách y lệnh');
  const rows: Record<string, unknown>[] = [];
  for (const r of d.data) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) {
      return fail('Không tải được danh sách y lệnh');
    }
    rows.push(r as Record<string, unknown>);
  }
  const safeCount = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : undefined;
  // BFF luôn gửi count = data.length; thiếu/lệch là lệch spec, không lùi
  // thành rows.length (tổng tự suy che payload hỏng).
  if (safeCount(d.count) !== rows.length) {
    return fail('Không tải được danh sách y lệnh');
  }
  return { rows, count: rows.length, error: null };
}

/** Hiển thị ô bảng: null/rỗng → '—', còn lại nguyên văn API trả. */
export function adviceCellText(value: unknown): string {
  // dot-2056: object/mảng/bool/Infinity trước đây String(value) thành
  // '[object Object]'/'a,b'/'true'/'Infinity'; bool hiện Có/Không như
  // text() các portal, rác còn lại coi như thiếu.
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (typeof value === 'string') return value.trim() === '' ? '—' : value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '—';
}
