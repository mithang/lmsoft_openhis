'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  DISCHARGED_ZYBZ,
  dischargeSummaryUrl,
  filterDischarged,
  formatDischargeDate,
  toDischargeEntry,
  type DischargeEntry,
} from '@/lib/discharge-list';
import { PrintButton, PrintFooter, PrintHeader } from '@/components/PrintButton';
import { CsvExportButton } from '@/components/CsvExportButton';
import { buildCsvDocument, csvFileName, dischargeEntriesToSection } from '@/lib/csv-export';
import type { Row } from '@/lib/patient-lookup';

/**
 * Danh sách ra viện — tính năng #45 (nghiên cứu đợt 5 §3 #45).
 *
 * Lấy toàn bộ danh sách nội trú qua BFF ĐÃ WIRE /api/sett/in-hos-patients
 * (không tham số), lọc `zybz=3` client-side — không endpoint mới, không
 * endpoint ghi, không sửa BFF. Mỗi dòng bấm vào thì sang tóm tắt đợt nằm
 * viện #7 (deep-link `?zyh=`, trang #7 tự điền + tự tra cứu).
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang, không giấu): demo chỉ 1 BN nội trú nên
 * danh sách demo chỉ có 1 dòng; không có lọc ngày — đây là snapshot "đã
 * xuất viện trong dữ liệu", không phải "ra viện hôm nay"; khối công nợ ra
 * viện vẫn chờ dòng tiền thật như #4; tên BN demo còn tiếng Trung (阿炳) —
 * hiển thị thô, ghi rõ chưa dịch (như #37).
 */
export function DischargeList() {
  const [entries, setEntries] = useState<DischargeEntry[] | null>(null);
  const [totalInHos, setTotalInHos] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sett/in-hos-patients');
      const json = (await res.json()) as { ok: boolean; data?: unknown; error?: string };
      if (!json.ok || !Array.isArray(json.data)) {
        setError(json.error ?? 'Không tải được danh sách nội trú.');
        setEntries(null);
        return;
      }
      const rows = json.data as Row[];
      setTotalInHos(rows.length);
      setEntries(filterDischarged(rows).map(toDischargeEntry));
      setLastRefresh(new Date());
    } catch {
      setError('Không kết nối được máy chủ BFF, vui lòng thử lại.');
      setEntries(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // In/PDF (#18) + CSV (#28) — dot-48 (#55), đúng mẫu dot-37 (#42): chỉ
  // in/xuất đúng các dòng ĐANG HIỂN THỊ (đã lọc zybz=3), thuần client-side.
  const hasData = entries !== null && entries.length > 0;
  const csv =
    entries === null
      ? ''
      : buildCsvDocument({
          source: 'Danh sách ra viện (/danh-sach-ra-vien) — Viet HIS Sett',
          sections: [dischargeEntriesToSection(entries)],
        });

  return (
    <div data-testid="discharge-list" className="mt-4">
      <PrintHeader title="Danh sách ra viện" />
      <div className="no-print mt-3 flex flex-wrap items-start gap-4">
        <PrintButton testId="discharge-print-button" hasData={hasData} loading={loading} error={error !== null} />
        <CsvExportButton
          testId="discharge-csv-button"
          csv={csv}
          fileName={csvFileName('danh-sach-ra-vien')}
          hasData={hasData}
          loading={loading}
          error={error !== null}
        />
      </div>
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
          {totalInHos !== null
            ? `Tổng ${totalInHos} BN nội trú trong dữ liệu, ${entries === null ? '…' : entries.length} BN đã xuất viện (mã zybz=${DISCHARGED_ZYBZ}).`
            : ''}
        </p>
      </div>

      {loading && <p className="mt-4 text-sm text-slate-600">Đang tải danh sách ra viện…</p>}

      {!loading && error && (
        <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}

      {!loading && !error && entries !== null && entries.length === 0 && (
        <p className="mt-4 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
          Chưa có bệnh nhân nào đã xuất viện trong dữ liệu — danh sách nội trú hiện không có dòng nào có mã zybz=3.
          Đây là trạng thái rỗng thật, không phải lỗi kết nối.
        </p>
      )}

      {!loading && !error && entries !== null && entries.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Họ tên</th>
                <th className="px-4 py-3 font-semibold">Số nội trú (zyh)</th>
                <th className="px-4 py-3 font-semibold">Ngày nhập viện</th>
                <th className="px-4 py-3 font-semibold">Ngày ra viện</th>
                <th className="px-4 py-3 font-semibold">Số ngày nằm</th>
                <th className="px-4 py-3 font-semibold">Khu / Giường</th>
                <th className="px-4 py-3 font-semibold">Đối tượng</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={`${e.zyh ?? e.kh ?? 'row'}-${i}`} className="border-t border-slate-200">
                  <td className="px-4 py-3">
                    <Link
                      href={dischargeSummaryUrl(e)}
                      className="font-semibold text-teal-700 hover:underline"
                      title="Xem tóm tắt đợt nằm viện"
                    >
                      {e.xm ?? '—'}
                    </Link>
                    <div className="text-xs text-slate-500">Đã xuất viện (mã 3)</div>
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
        Bấm tên một bệnh nhân để xem tóm tắt đợt nằm viện (#7). Danh sách này chỉ là snapshot &ldquo;đã xuất viện
        trong dữ liệu&rdquo; — không có lọc ngày nên chưa phải danh sách &ldquo;ra viện hôm nay&rdquo;; khối công nợ ra
        viện vẫn chờ dòng tiền thật như tính năng #4. Tên bệnh nhân demo còn tiếng Trung (阿炳) — hiển thị thô, chưa
        dịch; số ngày nằm (zyts) và ngày ra viện (cyrq) là dữ liệu thật từ Sett.API.
      </p>

      <PrintFooter />
    </div>
  );
}
