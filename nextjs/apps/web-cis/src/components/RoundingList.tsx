'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ROUNDING_FILTER_LABELS,
  ROUNDING_LIMITS,
  doctorAdviceUrl,
  filterRoundingRows,
  formatRoundingDate,
  patient360Url,
  roundingStatus,
  roundingStatusText,
  wardOptions,
  type RoundingFilter,
  type RoundingRow,
} from '@/lib/rounding-list';
import { displayText, errorText } from '@/lib/text-normalize';
import { roundingListState } from '@/lib/rounding-page';
// dot-1892: ô chuỗi-số thô (zyh/xm/nl/bqmc/cw/zyts) cùng họ
// normalizeYplxCode; boolean/mảng sai kiểu hiện '—' thay 'Có'/'k, n',
// số thật nl/cw/zyts kể cả 0 giữ nguyên (không ô boolean thật).
import { normalizeYplxCode } from '@/lib/drug-usage-dict';

/**
 * Danh sách đi buồng nội trú — tính năng #121 (nghiên cứu đợt 12 §3 #121).
 *
 * Lấy toàn bộ census nội trú qua BFF mới /api/cis/danh-sach-noi-tru (đã
 * gộp số y lệnh dài hạn theo từng zyh ở server), lọc trạng thái +
 * khu/buồng client-side — không endpoint mới, không endpoint ghi.
 * 1 dòng/BN: tên (+ link hồ sơ 360° #116) + tuổi + khu/buồng + giường
 * (mã cw thô) + ngày nhập viện + số ngày nằm + trạng thái + số y lệnh
 * dài hạn (+ link y lệnh dot-101).
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang, không giấu): demo chỉ 1 BN nội trú
 * (đã xuất viện) nên lọc "Đang nằm" rỗng thật trên demo; `cw` là mã
 * khu/buồng thô, không phải số giường thật; tên BN demo còn tiếng Trung
 * — hiển thị thô; không có sinh hiệu/lab — cột "việc cần làm" chỉ có số
 * y lệnh + link.
 */
export function RoundingList() {
  const [entries, setEntries] = useState<RoundingRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [filter, setFilter] = useState<RoundingFilter>('all');
  const [ward, setWard] = useState('');

  // dot-1631: nút làm mới không khóa khi đang tải, bấm 2 lần response
  // cũ về muộn ghi đè danh sách + giờ cập nhật mới.
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/cis/danh-sach-noi-tru');
      const json = (await res.json().catch(() => null)) as
        | { ok: boolean; data?: unknown; error?: string }
        | null;
      if (seq !== seqRef.current) return;
      // dot-1631: HTTP lỗi kèm ok:true từng hiện danh sách như thành
      // công (điểm còn sót sau dot-1619); JSON hỏng cũng vào nhánh lỗi.
      // dot-1792/dot-2138: ok phải đúng true (ok:'false'/1 truthy từng
      // qua guard); bỏ tiền tố truthy thừa dot-1631.
      // dot-2193: payload lệch spec BFF (dòng không phải object,
      // cqCount không phải null/số nguyên >= 0) từng bị objectRows
      // lọc lặng + safeCount thành 0 giả; nay fail-closed lỗi tường
      // minh, rỗng thật [] (40004) giữ nguyên. Xem lib/rounding-page.
      const rows = roundingListState(json);
      if (!res.ok || json?.ok !== true || rows === null) {
        setError(errorText('Không tải được danh sách đi buồng.', json?.error));
        setEntries(null);
        return;
      }
      setEntries(rows);
      setLastRefresh(new Date());
    } catch {
      if (seq === seqRef.current) {
        setError('Không kết nối được máy chủ, vui lòng thử lại.');
        setEntries(null);
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    if (!entries) return { total: 0, inCount: 0, dischargedCount: 0 };
    const dischargedCount = entries.filter((e) => roundingStatus(e) === 'discharged').length;
    return { total: entries.length, inCount: entries.length - dischargedCount, dischargedCount };
  }, [entries]);

  const wards = useMemo(() => (entries ? wardOptions(entries) : []), [entries]);
  // dot-1640: khu đã chọn biến mất sau làm mới từng giữ state cũ
  // (select hiện 'Tất cả' nhưng bảng rỗng theo khu không còn).
  useEffect(() => {
    if (entries && ward && !wards.includes(ward)) setWard('');
  }, [entries, ward, wards]);

  const visible = useMemo(
    () => (entries ? filterRoundingRows(entries, filter, ward) : []),
    [entries, filter, ward],
  );

  const filterCounts: Record<RoundingFilter, number> = {
    all: counts.total,
    in: counts.inCount,
    discharged: counts.dischargedCount,
  };

  const emptyNote = (() => {
    if (!entries || visible.length > 0) return null;
    if (entries.length === 0) return 'Chưa có bệnh nhân nội trú trong dữ liệu.';
    if (ward) return 'Không có bệnh nhân ở khu/buồng đã chọn.';
    if (filter === 'in')
      return 'Không có bệnh nhân đang nằm. Trên dữ liệu mẫu, bệnh nhân nội trú duy nhất đã ra viện nên mục này rỗng thật — không phải lỗi, không bịa thêm bệnh nhân đang nằm.';
    if (filter === 'discharged') return 'Chưa có bệnh nhân nào đã ra viện.';
    return 'Không có bệnh nhân khớp bộ lọc.';
  })();

  return (
    <div data-testid="rounding-list" className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          aria-busy={loading}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {loading ? 'Đang tải…' : 'Làm mới ngay'}
        </button>
        <p className="text-sm text-slate-600">
          {lastRefresh
            ? `Cập nhật lần cuối: ${lastRefresh.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}. `
            : ''}
          {entries !== null ? `Tổng số: ${counts.total} bệnh nhân nội trú.` : ''}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo trạng thái">
        {(Object.keys(ROUNDING_FILTER_LABELS) as RoundingFilter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            data-testid={`rounding-filter-${f}`}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
              filter === f
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-teal-700'
            }`}
          >
            {ROUNDING_FILTER_LABELS[f]} ({filterCounts[f]})
          </button>
        ))}
        <label className="ml-1 flex items-center gap-2 text-sm text-slate-700">
          Khu/Buồng
          <select
            name="ward"
            value={ward}
            onChange={(e) => setWard(e.target.value)}
            aria-label="Lọc theo khu/buồng"
            data-testid="rounding-filter-ward"
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
          >
            <option value="">Tất cả khu/buồng</option>
            {wards.map((w, wi) => (
              <option key={`${w}-${wi}`} value={w}>
                {w}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-slate-600">Đang tải danh sách đi buồng…</p>
      ) : error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </div>
      ) : emptyNote ? (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          {emptyNote}
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2 font-medium">Họ tên</th>
                <th className="px-3 py-2 font-medium">Tuổi</th>
                <th className="px-3 py-2 font-medium">Khu/Buồng</th>
                <th className="px-3 py-2 font-medium">Giường (mã cw)</th>
                <th className="px-3 py-2 font-medium">Ngày nhập viện</th>
                <th className="px-3 py-2 font-medium">Số ngày nằm</th>
                <th className="px-3 py-2 font-medium">Trạng thái</th>
                <th className="px-3 py-2 font-medium">Y lệnh dài hạn</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row, rowIndex) => (
                <tr key={`${displayText(normalizeYplxCode(row.zyh))}-${rowIndex}`} className="border-b border-slate-100 last:border-0">
                  <td className="px-3 py-2">
                    <Link prefetch={false}
                      href={patient360Url(row)}
                      className="font-medium text-teal-700 hover:underline"
                      title="Mở hồ sơ bệnh nhân 360°"
                    >
                      {displayText(normalizeYplxCode(row.xm))}
                    </Link>
                    <div className="text-xs text-slate-500">Số nội trú: {displayText(normalizeYplxCode(row.zyh))}</div>
                  </td>
                  <td className="px-3 py-2">{displayText(normalizeYplxCode(row.nl))}</td>
                  <td className="px-3 py-2">{displayText(normalizeYplxCode(row.bqmc))}</td>
                  <td className="px-3 py-2">{displayText(normalizeYplxCode(row.cw))}</td>
                  <td className="px-3 py-2">{formatRoundingDate(row.ryrq)}</td>
                  <td className="px-3 py-2">{displayText(normalizeYplxCode(row.zyts))}</td>
                  <td className="px-3 py-2">{roundingStatusText(row)}</td>
                  <td className="px-3 py-2">
                    {row.cqCount === null ? (
                      <span title="Chưa đếm được y lệnh (máy chủ lỗi)">—</span>
                    ) : (
                      <>
                        {/* dot-2193: cqCount đã validate null/số nguyên
                            >= 0 ở roundingListState, hiện nguyên số. */}
                        <span className="font-medium">{row.cqCount}</span>{' '}
                        <Link prefetch={false} href={doctorAdviceUrl(row)} className="text-teal-700 hover:underline">
                          Xem y lệnh
                        </Link>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <h2 className="text-sm font-semibold text-amber-900">Giới hạn thật</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
          {ROUNDING_LIMITS.map((item, ii) => (
            <li key={`${item}-${ii}`}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
