import { describe, expect, it } from 'vitest';
import {
  formatSnapshotTimeVi,
  isOpsSnapshotData,
  isQueueSnapshotData,
  loadOfflineSnapshot,
  OPS_SNAPSHOT_KEY,
  QUEUE_SNAPSHOT_KEY,
  saveOfflineSnapshot,
  type OfflineSnapshot,
} from '@/lib/offline-snapshot';
import type { StorageLike } from '@/lib/recent-lookups';

/** Fake localStorage cho môi trường node (vitest) — mẫu recent-lookups.test.ts. */
function fakeStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
    removeItem: (k: string) => {
      delete data[k];
    },
  };
}

const queueData = { rows: [{ mzh: '2410120860003', brxm: 'A Binh', queno: 3 }], total: 1 };
const opsData = {
  opdRows: [{ mzh: '2410120860003', brxm: 'A Binh', queno: 3 }],
  inHosRows: [{ zyh: '01000', xm: '阿炳', zyts: 8 }],
  feeGroups: [{ label: 'Tu chi tra', count: 1, totalFee: 15, feeCases: 1, avgFee: 15 }],
};

describe('offline-snapshot — lưu/đọc snapshot (dot-26 #30)', () => {
  it('save rồi load trả đúng dữ liệu + savedAt là ISO hợp lệ', () => {
    const s = fakeStorage();
    expect(saveOfflineSnapshot(QUEUE_SNAPSHOT_KEY, queueData, s)).toBe(true);
    const snap = loadOfflineSnapshot(QUEUE_SNAPSHOT_KEY, isQueueSnapshotData, s);
    expect(snap).not.toBeNull();
    expect((snap as OfflineSnapshot<typeof queueData>).data).toEqual(queueData);
    expect(Number.isNaN(Date.parse((snap as OfflineSnapshot<typeof queueData>).savedAt))).toBe(false);
  });

  it('load khi chưa có snapshot thì trả null', () => {
    expect(loadOfflineSnapshot(QUEUE_SNAPSHOT_KEY, isQueueSnapshotData, fakeStorage())).toBeNull();
  });

  it('JSON hỏng thì trả null và XÓA entry hỏng', () => {
    const s = fakeStorage({ [QUEUE_SNAPSHOT_KEY]: '{hong' });
    expect(loadOfflineSnapshot(QUEUE_SNAPSHOT_KEY, isQueueSnapshotData, s)).toBeNull();
    expect(s.data[QUEUE_SNAPSHOT_KEY]).toBeUndefined();
  });

  it('sai hình dữ liệu (rows không phải mảng) thì trả null và xóa entry', () => {
    const s = fakeStorage({
      [QUEUE_SNAPSHOT_KEY]: JSON.stringify({ savedAt: new Date().toISOString(), data: { rows: 'x', total: 1 } }),
    });
    expect(loadOfflineSnapshot(QUEUE_SNAPSHOT_KEY, isQueueSnapshotData, s)).toBeNull();
    expect(s.data[QUEUE_SNAPSHOT_KEY]).toBeUndefined();
  });

  it('savedAt không parse được thì trả null và xóa entry', () => {
    const s = fakeStorage({
      [QUEUE_SNAPSHOT_KEY]: JSON.stringify({ savedAt: 'khong-phai-ngay', data: queueData }),
    });
    expect(loadOfflineSnapshot(QUEUE_SNAPSHOT_KEY, isQueueSnapshotData, s)).toBeNull();
    expect(s.data[QUEUE_SNAPSHOT_KEY]).toBeUndefined();
  });

  it('snapshot dashboard: feeGroups null vẫn hợp lệ; feeGroups sai hình thì null', () => {
    const s = fakeStorage();
    expect(
      saveOfflineSnapshot(OPS_SNAPSHOT_KEY, { ...opsData, feeGroups: null }, s),
    ).toBe(true);
    const snap = loadOfflineSnapshot(OPS_SNAPSHOT_KEY, isOpsSnapshotData, s);
    expect(snap?.data.feeGroups).toBeNull();

    const bad = fakeStorage({
      [OPS_SNAPSHOT_KEY]: JSON.stringify({
        savedAt: new Date().toISOString(),
        data: { opdRows: [], inHosRows: [], feeGroups: [{ label: 1 }] },
      }),
    });
    expect(loadOfflineSnapshot(OPS_SNAPSHOT_KEY, isOpsSnapshotData, bad)).toBeNull();
  });

  it('save khi storage lỗi (setItem throw) thì trả false, không throw', () => {
    const throwing: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
    };
    expect(saveOfflineSnapshot(QUEUE_SNAPSHOT_KEY, queueData, throwing)).toBe(false);
  });

  it('isQueueSnapshotData / isOpsSnapshotData từ chối null, mảng, chuỗi', () => {
    for (const bad of [null, undefined, [], 'x', 42, {}, { rows: [] }]) {
      expect(isQueueSnapshotData(bad)).toBe(false);
      expect(isOpsSnapshotData(bad)).toBe(false);
    }
    expect(isQueueSnapshotData(queueData)).toBe(true);
    expect(isOpsSnapshotData(opsData)).toBe(true);
  });
});

describe('formatSnapshotTimeVi', () => {
  it('ISO UTC -> giờ Việt Nam "HH:MM ngày DD/MM/YYYY"', () => {
    // 2026-12-12T04:30:00Z = 11:30 giờ Việt Nam (+07).
    expect(formatSnapshotTimeVi('2026-12-12T04:30:00.000Z')).toBe('11:30 ngày 12/12/2026');
  });

  it('rỗng / null -> "—"; chuỗi lỗi -> trả nguyên chuỗi', () => {
    expect(formatSnapshotTimeVi(null)).toBe('—');
    expect(formatSnapshotTimeVi(undefined)).toBe('—');
    expect(formatSnapshotTimeVi('')).toBe('—');
    expect(formatSnapshotTimeVi('khong-phai-ngay')).toBe('khong-phai-ngay');
  });
});
