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

/** Validate hình dạng snapshot bảng hàng đợi — sai hình thì coi như không có snapshot. */
export function isQueueSnapshotData(data: unknown): data is QueueSnapshotData {
  if (!isRecord(data)) return false;
  return isRowArray(data.rows) && typeof data.total === 'number';
}

/** Validate hình dạng snapshot dashboard — sai hình thì coi như không có snapshot. */
export function isOpsSnapshotData(data: unknown): data is OpsSnapshotData {
  if (!isRecord(data)) return false;
  if (!isRowArray(data.opdRows) || !isRowArray(data.inHosRows)) return false;
  const f = data.feeGroups;
  if (f !== null && !Array.isArray(f)) return false;
  if (Array.isArray(f) && !f.every((g) => isRecord(g) && typeof g.label === 'string')) return false;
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
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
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
