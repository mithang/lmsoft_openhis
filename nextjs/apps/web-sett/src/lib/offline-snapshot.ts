/**
 * Snapshot offline cho bảng hàng đợi + dashboard — tính năng #30, Sett dot-26.
 *
 * GIỚI HẠN THẬT (bắt buộc): CHỈ snapshot 2 bộ dữ liệu CÔNG KHAI đã hiện trên
 * màn hình chờ / dashboard (số thứ tự + tên + khoa + phí khám đã trả của ca
 * đang chờ) — KHÔNG snapshot dữ liệu BN cá nhân (tra cứu #2, xét nghiệm #5,
 * sao kê #9, tóm tắt #7). Snapshot lưu ở localStorage máy nhân viên, luôn kèm
 * giờ lưu (savedAt, ISO) — giao diện BẮT BUỘC hiện rõ giờ đó, không bao giờ
 * hiện dữ liệu cũ mà không ghi giờ. Không đồng bộ offline, không tự xóa khi
 * đăng xuất (snapshot hàng đợi là dữ liệu công khai nên không cần xóa — ghi rõ
 * trong banner).
 *
 * Dùng StorageLike (mẫu recent-lookups.ts) để test được trong môi trường node.
 */

import { hasNonexistentIsoDate, hasRollingSettDateTime } from './money';
import type { StorageLike } from './recent-lookups';
import type { QueueRow } from './queue-board';
import type { InHosRow, OpdRow } from './ops-dashboard';
import type { PaymentObjectGroup } from './payment-object-groups';

/** Khóa localStorage cho snapshot (đổi version nếu đổi hình dạng dữ liệu). */
export const QUEUE_SNAPSHOT_KEY = 'sett-queue-snapshot-v1';
export const OPS_SNAPSHOT_KEY = 'sett-ops-snapshot-v1';

export interface OfflineSnapshot<T> {
  /** Giờ lưu snapshot, ISO 8601 (giờ UTC — hiển thị quy về Asia/Ho_Chi_Minh). */
  savedAt: string;
  data: T;
}

/** Dữ liệu snapshot bảng hàng đợi: đúng dòng BFF /api/sett/registration đã trả. */
export interface QueueSnapshotData {
  rows: QueueRow[];
  total: number;
}

/** Dữ liệu snapshot dashboard: 2 BFF đã wire + nhóm phí #36 (nếu đã tải xong). */
export interface OpsSnapshotData {
  opdRows: OpdRow[];
  inHosRows: InHosRow[];
  feeGroups: PaymentObjectGroup[] | null;
}

function browserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    return null;
  }
  return null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isRowArray(v: unknown): v is Record<string, unknown>[] {
  return Array.isArray(v) && v.every((r) => isRecord(r));
}

// dot-1590 (residual dot-1575): validator snapshot chỉ kiểm rows là
// mảng object + total là number — localStorage hỏng/cũ mang field
// object/array/bool (brxm/ksmc/xm render crash React), queno/zyts
// không hữu hạn, total âm/lẻ/Infinity, feeGroups số giả vẫn qua và
// hiện như dữ liệu thật kèm giờ lưu. Kiểm field đã biết của
// QueueRow/OpdRow/InHosRow/PaymentObjectGroup; field lạ giữ nguyên.
const SNAPSHOT_TEXT_FIELDS = [
  'mzh', 'blh', 'brxm', 'ksmc', 'ysxm', 'ghsj', 'mjzbz', 'mjzbzValue',
  'brxzmc', 'zjh', 'py', 'zyh', 'xm', 'bqmc', 'cw', 'ryrq', 'cyrq', 'zybz',
] as const;
function isSnapshotRow(r: Record<string, unknown>): boolean {
  for (const k of SNAPSHOT_TEXT_FIELDS) {
    const v = r[k];
    if (v !== undefined && v !== null && typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) {
      return false;
    }
  }
  for (const k of ['queno', 'zyts'] as const) {
    const v = r[k];
    if (v !== undefined && v !== null && !(typeof v === 'number' && Number.isFinite(v))) return false;
  }
  return true;
}
function isSnapshotRowArray(v: unknown): v is Record<string, unknown>[] {
  return isRowArray(v) && v.every(isSnapshotRow);
}
function isCount(v: unknown): boolean {
  // dot-2108: total/count 1e21 trong localStorage cũ là integer nhưng
  // không safe — snapshot hỏng, không hiện tổng giả kèm giờ lưu.
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

/** Validate hình dạng snapshot bảng hàng đợi — sai hình thì coi như không có snapshot. */
export function isQueueSnapshotData(data: unknown): data is QueueSnapshotData {
  if (!isRecord(data)) return false;
  return isSnapshotRowArray(data.rows) && isCount(data.total);
}

/** Validate hình dạng snapshot dashboard — sai hình thì coi như không có snapshot. */
export function isOpsSnapshotData(data: unknown): data is OpsSnapshotData {
  if (!isRecord(data)) return false;
  if (!isSnapshotRowArray(data.opdRows) || !isSnapshotRowArray(data.inHosRows)) return false;
  const f = data.feeGroups;
  if (f !== null && !Array.isArray(f)) return false;
  if (
    Array.isArray(f) &&
    !f.every(
      (g) =>
        isRecord(g) &&
        typeof g.label === 'string' &&
        g.label.trim() !== '' &&
        isCount(g.count) &&
        typeof g.totalFee === 'number' &&
        Number.isFinite(g.totalFee) &&
        isCount(g.feeCases) &&
        (g.avgFee === null || (typeof g.avgFee === 'number' && Number.isFinite(g.avgFee))),
    )
  ) {
    return false;
  }
  return true;
}

/** Lưu snapshot (ghi đè bản cũ). Trả false khi không có storage / quota đầy — không throw. */
export function saveOfflineSnapshot<T>(
  key: string,
  data: T,
  storage?: StorageLike,
): boolean {
  try {
    const s = storage ?? browserStorage();
    if (!s) return false;
    const snap: OfflineSnapshot<T> = { savedAt: new Date().toISOString(), data };
    s.setItem(key, JSON.stringify(snap));
    return true;
  } catch {
    return false;
  }
}

/**
 * Đọc snapshot. Trả null khi chưa có / JSON hỏng / sai hình / savedAt không
 * parse được — đồng thời XÓA entry hỏng khỏi storage để lần sau không đọc lại.
 */
export function loadOfflineSnapshot<T>(
  key: string,
  validate: (data: unknown) => data is T,
  storage?: StorageLike,
): OfflineSnapshot<T> | null {
  try {
    const s = storage ?? browserStorage();
    if (!s) return null;
    const raw = s.getItem(key);
    if (!raw) return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      s.removeItem(key);
      return null;
    }
    if (!isRecord(parsed)) {
      s.removeItem(key);
      return null;
    }
    const { savedAt, data } = parsed;
    if (
      typeof savedAt !== 'string' ||
      hasNonexistentIsoDate(savedAt) || hasRollingSettDateTime(savedAt) || // dot-1664/1675: 31/02 + 24:00 lăn thành giờ snapshot giả
      Number.isNaN(Date.parse(savedAt)) ||
      !validate(data)
    ) {
      s.removeItem(key);
      return null;
    }
    return { savedAt, data };
  } catch {
    return null;
  }
}

/**
 * Giờ snapshot -> "HH:MM ngày DD/MM/YYYY" (giờ Việt Nam). Chuỗi lỗi / rỗng
 * thì trả nguyên chuỗi (hoặc '—') để giao diện không bịa giờ.
 */
export function formatSnapshotTimeVi(iso: string | null | undefined): string {
  if (typeof iso !== 'string' || iso.trim() === '') return '—';
  if (hasNonexistentIsoDate(iso.trim()) || hasRollingSettDateTime(iso.trim())) return iso.trim(); // dot-1664/1675
  const d = new Date(iso.trim());
  if (Number.isNaN(d.getTime())) return iso.trim();
  const time = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  const date = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
  return `${time} ngày ${date}`;
}
