'use client';

import { bffErrorText, bffObjectRows } from '@/lib/bff-envelope';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IN_HOS_FILTER_LABELS,
  filterInHosByStatus,
  formatDischargeDate,
  hasDischargeSummaryKey,
  inHosStatusText,
  inHosSummaryUrl,
  toDischargeEntry,
  type InHosEntry,
  type InHosFilter,
} from '@/lib/in-hos-list';
import type { Row } from '@/lib/patient-lookup';

/**
 * Danh sách bệnh nhân nội trú — tính năng #49 (nghiên cứu đợt 6 §3 #49).
 *
 * Lấy toàn bộ danh sách nội trú qua BFF ĐÃ WIRE /api/sett/in-hos-patients
 * (không tham số), lọc trạng thái client-side — không endpoint mới, không
 * endpoint ghi, không sửa BFF. Nối tiếp #45 (cùng dữ liệu, khác chiều lọc):
 * #45 chỉ giữ zybz=3, #49 giữ tất cả + lọc Tất cả / Đang nằm / Đã xuất
 * viện. Mỗi dòng bấm vào thì sang tóm tắt đợt nằm viện #7 (deep-link
 * `?zyh=`, trang #7 tự điền + tự tra cứu).
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang, không giấu): demo chỉ 1 BN nội trú
 * nên danh sách demo chỉ có 1 dòng — và dòng đó đã xuất viện, nên lọc
 * "Đang nằm" sẽ rỗng thật trên demo (ghi rõ để không bị hiểu là lỗi);
 * không có lọc ngày — đây là snapshot "trong dữ liệu", không phải "đang
 * nằm hôm nay".
 */
export function InHosList() {
  const [entries, setEntries] = useState<InHosEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [filter, setFilter] = useState<InHosFilter>('all');

  const seqRef = useRef(0); // dot-1675: nút Làm mới không disabled, load cũ chậm ghi đè bản mới
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sett/in-hos-patients');
      const json = (await res.json().catch(() => null)) as { ok?: unknown; data?: unknown; error?: unknown } | null;
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setError(bffErrorText(json?.error, 'Không tải được danh sách nội trú.'));
        setEntries(null);
        return;
      }
      const rows = bffObjectRows<Row>(json.data);
      setEntries(filterInHosByStatus(rows, 'all').map(toDischargeEntry));
      setLastRefresh(new Date());
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại.');
      setEntries(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    if (!entries) return { total: 0, inCount: 0, dischargedCount: 0 };
    const dischargedCount = entries.filter((e) => e.zybz === '3').length;
    return { total: entries.length, inCount: entries.length - dischargedCount, dischargedCount };
  }, [entries]);

  const visible = useMemo(() => {
    if (!entries) return [];
    if (filter === 'discharged') return entries.filter((e) => e.zybz === '3');
    if (filter === 'in') return entries.filter((e) => e.zybz !== '3');
    return entries;
  }, [entries, filter]);

  const filterCounts: Record<InHosFilter, number> = {
    all: counts.total,
    in: counts.inCount,
    discharged: counts.dischargedCount,
  };

  return (
    <div data-testid="in-hos-list" className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Làm mới ngay
        </button>
        <p className="text-sm text-slate-600">
          {lastRefresh
            ? `Cập nhật lần cuối: ${lastRefresh.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}. `
            : ''}
          {entries !== null
            ? `Tổng ${counts.total} BN nội trú trong dữ liệu, ${counts.inCount} đang nằm, ${counts.dischargedCount} đã xuất viện.`
            : ''}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo trạng thái nội trú">
        <span className="text-sm font-semibold text-slate-700">Trạng thái:</span>
        {(['all', 'in', 'discharged'] as InHosFilter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-md border px-3 py-1.5 text-sm font-semibold ${
              filter === f
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-teal-700'
            }`}
          >
            {IN_HOS_FILTER_LABELS[f]} ({filterCounts[f]})
          </button>
        ))}
      </div>

      {loading && <p className="mt-4 text-sm text-slate-600">Đang tải danh sách nội trú…</p>}

      {!loading && error && (
        <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}

      {!loading && !error && entries !== null && visible.length === 0 && (
        <p className="mt-4 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
          {filter === 'in'
            ? `Không có bệnh nhân nào đang nằm trong dữ liệu — cả ${counts.total} BN nội trú trong dữ liệu đều đã xuất viện. Đây là trạng thái rỗng thật, không phải lỗi kết nối.`
            : filter === 'discharged'
              ? 'Chưa có bệnh nhân nào đã xuất viện trong dữ liệu — danh sách nội trú hiện không có dòng nào đã xuất viện. Đây là trạng thái rỗng thật, không phải lỗi kết nối.'
              : 'Chưa có bệnh nhân nội trú nào trong dữ liệu — danh sách nội trú hiện đang trống. Đây là trạng thái rỗng thật, không phải lỗi kết nối.'}
        </p>
      )}

      {!loading && !error && entries !== null && visible.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Họ tên</th>
                <th className="px-4 py-3 font-semibold">Số nội trú</th>
                <th className="px-4 py-3 font-semibold">Ngày nhập viện</th>
                <th className="px-4 py-3 font-semibold">Ngày ra viện</th>
                <th className="px-4 py-3 font-semibold">Số ngày nằm</th>
                <th className="px-4 py-3 font-semibold">Khu / Giường</th>
                <th className="px-4 py-3 font-semibold">Đối tượng</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((e, i) => (
                <tr key={`${e.zyh ?? e.kh ?? 'row'}-${i}`} className="border-t border-slate-200">
                  <td className="px-4 py-3">
                    {/* dot-1832: thiếu zyh/kh thì tên thường, không link tóm tắt giả */}
                    {hasDischargeSummaryKey(e) ? (
                      <Link prefetch={false}
                        href={inHosSummaryUrl(e)}
                        className="font-semibold text-teal-700 hover:underline"
                        title="Xem tóm tắt đợt nằm viện"
                      >
                        {e.xm ?? '—'}
                      </Link>
                    ) : (
                      <span className="font-semibold text-slate-900">{e.xm ?? '—'}</span>
                    )}
                    <div className="text-xs text-slate-500">{inHosStatusText(e)}</div>
                  </td>
                  <td className="px-4 py-3 font-mono">{e.zyh ?? '—'}</td>
                  <td className="px-4 py-3">{formatDischargeDate(e.ryrq)}</td>
                  <td className="px-4 py-3">{formatDischargeDate(e.cyrq)}</td>
                  <td className="px-4 py-3">{e.zyts === null ? '—' : `${e.zyts} ngày`}</td>
                  <td className="px-4 py-3">
                    {e.bqmc ?? '—'}
                    {e.cw ? ` · Giường ${e.cw}` : ''}
                  </td>
                  <td className="px-4 py-3">{e.brxzmc ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-sm text-slate-600">
        Bấm tên một bệnh nhân để xem tóm tắt đợt nằm viện. Danh sách này là dữ liệu hiện có —
        không có lọc ngày nên chưa phải danh sách &ldquo;đang nằm hôm nay&rdquo;; khối công nợ ra viện
        vẫn chờ dòng tiền thật. Số ngày nằm và ngày ra viện là dữ liệu thật.
      </p>
    </div>
  );
}
