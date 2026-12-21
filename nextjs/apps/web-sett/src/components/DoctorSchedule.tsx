'use client';

import { bffCount, bffErrorText, bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { addDaysStr, todayStr, type BookingRow } from '@/lib/booking-esb';
import { formatBookingMoney, formatCountValue } from '@/lib/booking-esb';
import { formatStatementValue } from '@/lib/itemized-statement';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { CsvExportButton } from './CsvExportButton';
import { buildCsvDocument, csvFileName, doctorScheduleToSection } from '@/lib/csv-export';
import { printSectionClassName } from '@/lib/print';
import { formatCellValue } from '@his-next/i18n';

function cell(row: BookingRow, name: string): unknown {
  // dot-1810: ban cell local cuoi chua guard nhu lib field/cell (dot-1611)
  // — entry null/mang runtime crash Object.keys khi render bang.
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
  const key = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? row[key] : undefined;
}

function periodCell(row: BookingRow): string {
  const start = cell(row, 'PeriodStart');
  const end = cell(row, 'PeriodEnd');
  const desc = cell(row, 'PeriodDesc');
  const span =
    typeof start === 'string' && start.trim() && typeof end === 'string' && end.trim()
      ? `${start.trim()} – ${end.trim()}`
      : '—';
  return typeof desc === 'string' && desc.trim() ? `${desc.trim()} (${span})` : span;
}

/**
 * Lịch trực bác sĩ — Y009 (BookingESB CHỈ ĐỌC, dot-34, user duyệt
 * 2026-12-12 ~16:53 ICT). CHỈ XEM lịch trực theo khoa / bác sĩ / khoảng
 * ngày, phân trang phía server (optype=1, 20 dòng/trang).
 *
 * GIỚI HẠN THẬT: demo TRỐNG THẬT — 206 dòng lịch trực toàn ngày
 * 2024-10-12 → 2024-11-21 (đã qua), 0 dòng tương lai đủ điều kiện
 * (IsBook=1, IsCancel=0, OutDate>=hôm nay) — hiển thị đúng trạng thái rỗng
 * + giải thích, không bịa lịch trực tương lai. Đặt lịch thật (Y022) là ghi
 * — VẪN CHẶN, không làm ở đây (xem panel chặn trên trang /dat-lich-kham).
 */
export function DoctorSchedule() {
  const today = todayStr();
  const [filters, setFilters] = useState({
    ksrq: today,
    jsrq: addDaysStr(today, 30) ?? today,
    ks: '',
    ysgh: '',
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<BookingRow[] | null>(null);
  const [pagination, setPagination] = useState<{ page: number; rows: number; records: number | null } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState<string | null>(null);
  // dot-1963: snapshot bộ lọc ĐÃ submit (applied) cho phân trang — như
  // ChargeItemCatalog searchedKeyword / DrugUsageDictionary appliedQ /
  // UsersClient appliedKeyword. Trước đây fetchPage đọc thẳng filters
  // hiện tại nên sửa khoa/bác sĩ/ngày mà chưa bấm Xem rồi bấm Trang
  // sau là áp bộ lọc mới ở trang N (bỏ qua trang 1 của bộ lọc mới,
  // totalPages/records của bộ lọc mới ghép page cũ), xóa ngày rồi
  // Trang sau còn bypass validate onSubmit: BFF booking-schedule
  // trim ngày rỗng thành undefined (route đã kiểm) nên gửi khoảng
  // mặc định phía gốc thay vì báo chọn khoảng ngày.
  const [appliedFilters, setAppliedFilters] = useState<{
    ksrq: string;
    jsrq: string;
    ks: string;
    ysgh: string;
  } | null>(null);
  const seqRef = useRef(0); // dot-1692: Enter/đổi trang khi nút disabled, trang/tra cũ chậm ghi đè mới

  async function fetchPage(p: number, f: { ksrq: string; jsrq: string; ks: string; ysgh: string }) {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setNote(null);
    try {
      const qs = new URLSearchParams({
        ksrq: f.ksrq,
        jsrq: f.jsrq,
        page: String(p),
        rows: '20',
      });
      if (f.ks) qs.set('ks', f.ks);
      if (f.ysgh) qs.set('ysgh', f.ysgh);
      const res = await fetch(`/api/sett/booking-schedule?${qs.toString()}`);
      const raw = (await res.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        note?: unknown;
        data?: unknown;
        pagination?: unknown;
      } | null;
      // dot-1786: pagination chưa tin cậy -> bffObject (mảng -> null, cùng
      // fallback page/rows/records như nhánh typeof object cũ).
      const json = raw
        ? { ok: raw.ok, error: raw.error, note: raw.note, data: raw.data, pagination: bffObject(raw.pagination) }
        : null;
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setError(bffErrorText(json?.error, 'Không tải được lịch trực'));
        return;
      }
      setRows(bffObjectRows<BookingRow>(json.data));
      setPagination(
        json.pagination && typeof json.pagination === 'object'
          ? {
              page: Math.max(1, bffCount(json.pagination.page, p)),
              rows: Math.max(1, bffCount(json.pagination.rows, 20)),
              records:
                typeof json.pagination.records === 'number' &&
                Number.isInteger(json.pagination.records) &&
                json.pagination.records >= 0
                  ? json.pagination.records
                  : null,
            }
          : { page: p, rows: 20, records: null },
      );
      setNote(bffNoteText(json?.note));
      setPage(p);
      setSearched(`${formatCellValue(f.ksrq)} → ${formatCellValue(f.jsrq)}`);
    } catch {
      if (seq === seqRef.current) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!filters.ksrq.trim() || !filters.jsrq.trim()) {
      ++seqRef.current; // dot-1692: bản tra cũ không ghi đè lỗi validate
      setLoading(false);
      setError('Chọn khoảng ngày (từ ngày – đến ngày) để xem lịch trực.');
      return;
    }
    // dot-1963: chốt applied (đã trim như BFF route trim từng param)
    // trước khi tra trang 1; phân trang sau đó chỉ dùng bản này.
    const applied = {
      ksrq: filters.ksrq.trim(),
      jsrq: filters.jsrq.trim(),
      ks: filters.ks.trim(),
      ysgh: filters.ysgh.trim(),
    };
    setAppliedFilters(applied);
    setRows(null);
    setPagination(null);
    await fetchPage(1, applied);
  }

  const totalPages =
    pagination && pagination.records !== null ? Math.max(1, Math.ceil(pagination.records / pagination.rows)) : null;

  return (
    <div className="mt-4">
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
      >
        <h2 className="text-lg font-semibold text-slate-900">Lịch trực bác sĩ</h2>
        <p className="text-sm text-slate-600">
          Xem lịch trực khám của bác sĩ theo khoa, bác sĩ và khoảng ngày — ngày trực, bác sĩ, khoa, hạng mục khám,
          buổi trực, giờ trực, phí khám, số lượng khám tối đa / đã đặt. Chỉ xem lịch trực; đặt lịch hẹn là hành động
          ghi nên vẫn chặn (xem bên dưới).
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Từ ngày
            <input
              type="date"
              value={filters.ksrq}
              onChange={(e) => setFilters({ ...filters, ksrq: e.target.value })}
              className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Đến ngày
            <input
              type="date"
              value={filters.jsrq}
              onChange={(e) => setFilters({ ...filters, jsrq: e.target.value })}
              className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Mã khoa — để trống là tất cả khoa
            <input
              value={filters.ks}
              onChange={(e) => setFilters({ ...filters, ks: e.target.value })}
              placeholder="Ví dụ: 01"
              className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Mã bác sĩ — để trống là tất cả bác sĩ
            <input
              value={filters.ysgh}
              onChange={(e) => setFilters({ ...filters, ysgh: e.target.value })}
              placeholder="Ví dụ: mã nhân viên bác sĩ"
              className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tra cứu…' : 'Xem lịch trực'}
          </AppButton>
        </div>
      </form>

      {error ? (
        <div data-testid="doctor-schedule-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được lịch trực"
            endpoint="Sett.API — API gốc"
            unlock="Kiểm tra Sett.API đang chạy; khoảng ngày phải đúng định dạng yyyy-MM-dd."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tra cứu lịch trực qua Sett.API…</p> : null}

      {rows && searched ? (
        <div data-testid="doctor-schedule-result" className="mt-4">
          <PrintHeader title="Lịch trực bác sĩ" />
          <p className="text-sm text-slate-600">
            Lịch trực bác sĩ {searched} —{' '}
            <strong className="text-slate-900">
              {rows.length === 0
                ? 'không có lịch trực nào'
                : pagination?.records !== null && pagination?.records !== undefined
                  ? `tìm thấy ${pagination.records} lịch trực (trang ${pagination.page}${totalPages ? `/${totalPages}` : ''})`
                  : `tìm thấy ${rows.length} lịch trực`}
            </strong>
            .
          </p>
          {/* In / Lưu PDF + Xuất CSV — tính năng #42 (dot-37, mẫu #18/#28): chỉ
              các dòng ĐANG HIỂN THỊ ở trang hiện tại; rỗng thì nút disabled,
              không in/xuất khối rỗng. Mẫu rỗng thật (lịch 2024 đã qua). */}
          <PrintButton hasData={rows.length > 0} loading={loading} error={error !== null} testId="schedule-print-button" />
          <CsvExportButton
            csv={buildCsvDocument({
              source: `Lịch trực bác sĩ (/dat-lich-kham) — ${searched} (trang ${pagination?.page ?? 1})`,
              sections: [doctorScheduleToSection(rows)],
            })}
            fileName={csvFileName('dat-lich-kham-lich-truc')}
            hasData={rows.length > 0}
            loading={loading}
            error={error !== null}
            testId="schedule-csv-button"
          />
          <div className={`mt-2 overflow-x-auto ${printSectionClassName(rows.length)}`}>
            <AppTable
              caption="Lịch trực bác sĩ"
              columns={[
                { key: 'OutDate', header: 'Ngày trực', render: (r: BookingRow) => formatStatementValue(cell(r, 'OutDate')) },
                { key: 'ysxm', header: 'Bác sĩ', render: (r: BookingRow) => formatStatementValue(cell(r, 'ysxm')) },
                { key: 'czksmc', header: 'Khoa', render: (r: BookingRow) => formatStatementValue(cell(r, 'czksmc')) },
                { key: 'ghxmmc', header: 'Hạng mục khám', render: (r: BookingRow) => formatStatementValue(cell(r, 'ghxmmc')) },
                { key: 'Period', header: 'Buổi trực', render: (r: BookingRow) => periodCell(r) },
                { key: 'RegFee', header: 'Phí khám', render: (r: BookingRow) => formatBookingMoney(cell(r, 'RegFee')) },
                { key: 'TotalNum', header: 'Số khám tối đa', render: (r: BookingRow) => formatCountValue(cell(r, 'TotalNum')) },
                { key: 'YYNum', header: 'Đã đặt hẹn', render: (r: BookingRow) => formatCountValue(cell(r, 'YYNum')) },
              ]}
              rows={rows}
              emptyTitle="Không có lịch trực nào"
              emptyDescription={
                note ??
                'Không có lịch trực nào trong khoảng ngày này — kết quả đúng, không phải lỗi. Dữ liệu mẫu hiện chỉ có lịch trực từ tháng 10–11/2024 (đã qua), chưa có lịch trực tương lai.'
              }
            />
          </div>
          {rows.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">
              {note ? `Sett.API: ${note}. ` : ''}
              Lịch trực mẫu toàn ngày 2024-10-12 → 2024-11-21, đều đã qua nên mục này rỗng thật — khi bệnh viện có
              lịch trực tương lai, bảng trên sẽ liệt kê kèm phí khám và số lượng đã đặt.
            </p>
          ) : null}
          {totalPages !== null && totalPages > 1 ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <AppButton type="button" disabled={loading || page <= 1} onClick={() => appliedFilters && fetchPage(page - 1, appliedFilters)}>
                Trang trước
              </AppButton>
              <span className="text-sm text-slate-600">
                Trang {page}/{totalPages}
              </span>
              <AppButton type="button" disabled={loading || page >= totalPages} onClick={() => appliedFilters && fetchPage(page + 1, appliedFilters)}>
                Trang sau
              </AppButton>
            </div>
          ) : null}
          <PrintFooter />
        </div>
      ) : null}
    </div>
  );
}
