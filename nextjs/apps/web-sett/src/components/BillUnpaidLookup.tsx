'use client';

import { bffErrorText, bffNoteText, bffObjectRows } from '@/lib/bff-envelope';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';
import { formatBookingMoney, formatCountValue, presIdOf, unpaidTotal, billItemsTotal, type BookingRow } from '@/lib/booking-esb';
import { formatStatementValue } from '@/lib/itemized-statement';
import { formatDateTimeVi } from '@/lib/money';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { CsvExportButton } from './CsvExportButton';
import { billItemsToSection, buildCsvDocument, csvFileName } from '@/lib/csv-export';
import { printSectionClassName } from '@/lib/print';

function blockedById(id: string) {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

function cell(row: BookingRow, name: string): unknown {
  // dot-1810: ban cell local cuoi chua guard nhu lib field/cell (dot-1611)
  // — entry null/mang runtime crash Object.keys khi render bang.
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
  const key = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? row[key] : undefined;
}

function moneyCell(row: BookingRow, name: string): string {
  return formatBookingMoney(cell(row, name));
}

function dateCell(row: BookingRow, name: string): string {
  const v = cell(row, name);
  return typeof v === 'string' && v.trim() ? formatDateTimeVi(v) : '—';
}

/**
 * Tra cứu thu phí ngoại trú — Y028 + Y029 (BookingESB CHỈ ĐỌC, dot-34,
 * user duyệt 2026-12-12 ~16:53 ICT).
 *
 * Luồng: nhập số khám bệnh (mzh) -> Y028 liệt kê đơn thuốc chưa thanh toán
 * (cfh/cflxmc/zje/ksmc/ysmc/klsj) -> bấm 1 đơn -> Y029 hiện chi tiết từng
 * hạng mục (mã thuốc yp, đơn giá dj, số lượng sl, thành tiền je, đơn vị dw).
 * Ngoài ra tra cứu chi tiết đơn trực tiếp theo mã đơn (cfnm/PresId) — cần
 * cho kiểm chứng Y029 bằng dữ liệu thật trên demo (Y028 rỗng thật nên
 * không có đơn nào để bấm: 4 đơn thuốc demo đều đã thu phí).
 *
 * GIỚI HẠN THẬT: trang này CHỈ TRA CỨU — không có nút thanh toán
 * (sett-write bị chặn #1). Y028 trên demo RỖNG THẬT — hiển thị đúng trạng
 * thái rỗng + giải thích, không bịa đơn mẫu. Chi tiết đơn hiện đúng field
 * Sett.API trả về; tên thuốc tiếng Việt không có trong Y029 (chỉ có mã yp)
 * nên chỉ hiện mã thuốc, không bịa tên.
 *
 * Drill-down từ bàn thu ngân (#41, dot-36): prop initialMzh (từ
 * ?mzh= của /tra-cuu-thu-phi) thì ô nhập được điền sẵn VÀ tự tra cứu 1 lần
 * khi mở trang — không có initialMzh thì hành vi cũ giữ nguyên.
 */
export function BillUnpaidLookup({ initialMzh = '' }: { initialMzh?: string }) {
  const [mzh, setMzh] = useState(initialMzh);
  const [loading, setLoading] = useState(false);
  const [unpaid, setUnpaid] = useState<BookingRow[] | null>(null);
  const [unpaidNote, setUnpaidNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchedMzh, setSearchedMzh] = useState<string | null>(null);

  const [presId, setPresId] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailRows, setDetailRows] = useState<BookingRow[] | null>(null);
  const [detailNote, setDetailNote] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailPresId, setDetailPresId] = useState<string | null>(null);
  const [detailMzh, setDetailMzh] = useState<string | null>(null);
  const seqRef = useRef(0); // dot-1683: 2 form dùng chung seq — chi tiết đơn cũ không hiện dưới tra cứu mzh mới và ngược lại

  async function fetchDetail(pid: string, forMzh?: string) {
    const seq = ++seqRef.current;
    setLoading(false);
    setDetailLoading(true);
    setDetailError(null);
    setDetailNote(null);
    setDetailRows(null);
    setDetailPresId(pid);
    setDetailMzh(forMzh ?? null);
    try {
      const qs = new URLSearchParams({ presId: pid });
      if (forMzh) qs.set('mzh', forMzh);
      const res = await fetch(`/api/sett/bill-items?${qs.toString()}`);
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setDetailError(bffErrorText(json?.error, 'Không tải được chi tiết đơn thuốc'));
        return;
      }
      setDetailRows(bffObjectRows<BookingRow>(json.data));
      setDetailNote(bffNoteText(json?.note));
    } catch {
      if (seq !== seqRef.current) return;
      setDetailError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setDetailLoading(false);
    }
  }

  const fetchUnpaid = useCallback(async (m: string) => {
    const seq = ++seqRef.current;
    setDetailLoading(false);
    setLoading(true);
    setError(null);
    setUnpaidNote(null);
    setUnpaid(null);
    setDetailRows(null);
    setDetailNote(null);
    setDetailError(null);
    setDetailPresId(null);
    setDetailMzh(null);
    setSearchedMzh(null);
    try {
      const res = await fetch(`/api/sett/bill-unpaid?mzh=${encodeURIComponent(m)}`);
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setError(bffErrorText(json?.error, 'Không tải được dữ liệu'));
        return;
      }
      setUnpaid(bffObjectRows<BookingRow>(json.data));
      setUnpaidNote(bffNoteText(json?.note));
      setSearchedMzh(m);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  async function onSubmitUnpaid(e: React.FormEvent) {
    e.preventDefault();
    const m = mzh.trim();
    if (!m) {
      ++seqRef.current; // dot-1692: tra/chi tiết cũ không ghi đè lỗi nhập mã, loading không kẹt
      setLoading(false);
      setDetailLoading(false);
      setError('Nhập số khám bệnh để tra cứu đơn thuốc chưa thanh toán.');
      return;
    }
    await fetchUnpaid(m);
  }

  // Drill-down từ bàn thu ngân (#41): ?mzh= thì tự tra cứu 1 lần khi mở
  // trang. Ref guard chống chạy 2 lần (StrictMode double-effect).
  const autoSearchedRef = useRef(false);
  useEffect(() => {
    const m = initialMzh.trim();
    if (m && !autoSearchedRef.current) {
      autoSearchedRef.current = true;
      void fetchUnpaid(m);
    }
  }, [fetchUnpaid, initialMzh]);

  async function onSubmitDetail(e: React.FormEvent) {
    e.preventDefault();
    const p = presId.trim();
    if (!p) {
      ++seqRef.current; // dot-1692: tra/chi tiết cũ không ghi đè lỗi nhập mã, loading không kẹt
      setLoading(false);
      setDetailLoading(false);
      setDetailError('Nhập mã đơn thuốc để xem chi tiết từng hạng mục.');
      return;
    }
    await fetchDetail(p, searchedMzh ?? undefined);
  }

  const writeBlock = blockedById('sett-write');

  return (
    <div className="mt-4">
      <form
        onSubmit={onSubmitUnpaid}
        className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
      >
        <p className="text-sm text-slate-600">
          Nhập số khám bệnh của một bệnh nhân để liệt kê các đơn thuốc ngoại trú chưa thanh toán của lần khám
          đó — số đơn, loại đơn, tổng tiền, khoa, bác sĩ, thời gian kê đơn. Bấm vào một đơn để xem chi tiết từng hạng
          mục (mã thuốc, đơn giá, số lượng, thành tiền, đơn vị). Chỉ tra cứu: thanh toán chưa được mở.
        </p>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Số khám bệnh
          <input
            value={mzh}
            onChange={(e) => setMzh(e.target.value)}
            placeholder="Ví dụ: 2410120860003"
            className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tra cứu…' : 'Tra cứu đơn chưa thanh toán'}
          </AppButton>
        </div>
      </form>

      {error ? (
        <div data-testid="bill-unpaid-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được dữ liệu"
            endpoint="Sett.API — API gốc"
            unlock="Kiểm tra Sett.API đang chạy; nhập đúng số khám bệnh."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tra cứu đơn chưa thanh toán qua Sett.API…</p> : null}

      {unpaid && searchedMzh ? (
        <div data-testid="bill-unpaid-result" className="mt-4">
          <p className="text-sm text-slate-600">
            Đơn thuốc chưa thanh toán của số khám bệnh{' '}
            <strong className="text-slate-900">{searchedMzh}</strong> —{' '}
            <strong className="text-slate-900">
              {unpaid.length === 0 ? 'không có đơn nào' : `tìm thấy ${unpaid.length} đơn`}
            </strong>
            {unpaid.length > 0 ? (
              <>
                {' '}
                · tổng tiền chưa thanh toán <strong className="text-slate-900">{formatBookingMoney(unpaidTotal(unpaid))}</strong>
              </>
            ) : null}
            .
          </p>
          <div className="mt-2 overflow-x-auto">
            <AppTable
              caption="Đơn thuốc ngoại trú chưa thanh toán"
              columns={[
                { key: 'cfh', header: 'Số đơn', render: (r: BookingRow) => formatStatementValue(cell(r, 'cfh')) },
                { key: 'cflxmc', header: 'Loại đơn', render: (r: BookingRow) => formatStatementValue(cell(r, 'cflxmc')) },
                { key: 'zje', header: 'Tổng tiền đơn', render: (r: BookingRow) => moneyCell(r, 'zje') },
                { key: 'ksmc', header: 'Khoa', render: (r: BookingRow) => formatStatementValue(cell(r, 'ksmc')) },
                { key: 'ysmc', header: 'Bác sĩ', render: (r: BookingRow) => formatStatementValue(cell(r, 'ysmc')) },
                { key: 'klsj', header: 'Thời gian kê đơn', render: (r: BookingRow) => dateCell(r, 'klsj') },
                {
                  key: '__detail',
                  header: 'Chi tiết từng hạng mục',
                  render: (r: BookingRow) => {
                    const pid = presIdOf(r);
                    return pid ? (
                      <AppButton type="button" disabled={detailLoading} onClick={() => fetchDetail(pid, searchedMzh)}>
                        Xem chi tiết
                      </AppButton>
                    ) : (
                      '—'
                    );
                  },
                },
              ]}
              rows={unpaid}
              emptyTitle="Không có đơn thuốc chưa thanh toán"
              emptyDescription={
                unpaidNote ??
                'Lần khám này không có đơn thuốc nào chưa thu phí — kết quả đúng, không phải lỗi. Mẫu hiện tại: cả 4 đơn thuốc đều đã thu phí nên mục này rỗng thật.'
              }
            />
          </div>
          {unpaid.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">
              {unpaidNote ? `Sett.API: ${unpaidNote}. ` : ''}
              Trên dữ liệu mẫu, tất cả đơn thuốc ngoại trú đều đã thu phí nên không còn đơn chưa thanh toán
              nào — khi có đơn chưa thu phí, bảng trên sẽ liệt kê kèm tổng tiền từng đơn.
            </p>
          ) : null}
        </div>
      ) : null}

      <form
        onSubmit={onSubmitDetail}
        className="mt-6 flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
      >
        <h2 className="text-lg font-semibold text-slate-900">Chi tiết đơn thuốc theo mã đơn</h2>
        <p className="text-sm text-slate-600">
          Nhập mã đơn thuốc (cfnm — mã nội bộ của 1 đơn, vd 100000) để xem chi tiết từng hạng mục: mã thuốc, đơn
          giá, số lượng, thành tiền, đơn vị. Dùng khi đã biết mã đơn mà không cần tra cứu lại theo số khám bệnh.
        </p>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Mã đơn thuốc
          <input
            value={presId}
            onChange={(e) => setPresId(e.target.value)}
            placeholder="Ví dụ: 100000"
            className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton type="submit" disabled={detailLoading}>
            {detailLoading ? 'Đang tải chi tiết…' : 'Xem chi tiết đơn'}
          </AppButton>
        </div>
      </form>

      {detailError ? (
        <div data-testid="bill-items-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được chi tiết đơn thuốc"
            endpoint="Sett.API — API gốc"
            unlock="Kiểm tra Sett.API đang chạy; mã đơn phải là mã đơn có trong dữ liệu."
          >
            <p className="mt-2 text-sm text-slate-600">{detailError}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {detailRows ? (
        <div data-testid="bill-items-result" className="mt-4">
          <PrintHeader title="Chi tiết đơn thuốc ngoại trú" />
          <h2 className="text-lg font-semibold text-slate-900">
            Chi tiết từng hạng mục{detailPresId ? ` — đơn ${detailPresId}` : ''}
            {detailMzh ? ` (số khám bệnh ${detailMzh})` : ''}
          </h2>
          {detailLoading ? <p role="status" className="mt-2 text-sm text-slate-600">Đang tải chi tiết…</p> : null}
          <p className="mt-1 text-sm text-slate-600">
            {detailRows.length === 0
              ? 'Đơn này không có hạng mục chi tiết nào — kết quả đúng, không phải lỗi.'
              : `Tìm thấy ${detailRows.length} hạng mục · tổng thành tiền ${formatBookingMoney(billItemsTotal(detailRows))}. Tên thuốc tiếng Việt không có trong dữ liệu Y029 (chỉ có mã thuốc yp) nên bảng chỉ hiện mã thuốc, không bịa tên.`}
          </p>
          {/* In / Lưu PDF + Xuất CSV — tính năng #42 (dot-37, mẫu #18/#28): đúng
              các hạng mục đang hiển thị; rỗng thì nút disabled, không in/xuất khối rỗng. */}
          <PrintButton
            hasData={detailRows.length > 0}
            loading={detailLoading}
            error={detailError !== null}
            testId="bill-items-print-button"
          />
          <CsvExportButton
            csv={buildCsvDocument({
              source: `Chi tiết đơn thuốc ngoại trú (/tra-cuu-thu-phi) — đơn ${detailPresId ?? '—'}`,
              sections: [billItemsToSection(detailRows, detailPresId)],
            })}
            fileName={csvFileName('tra-cuu-thu-phi-chi-tiet-don')}
            hasData={detailRows.length > 0}
            loading={detailLoading}
            error={detailError !== null}
            testId="bill-items-csv-button"
          />
          <div className={`mt-2 overflow-x-auto ${printSectionClassName(detailRows.length)}`}>
            <AppTable
              caption="Chi tiết từng hạng mục của đơn thuốc"
              columns={[
                { key: 'yp', header: 'Mã thuốc', render: (r: BookingRow) => formatStatementValue(cell(r, 'yp')) },
                { key: 'dj', header: 'Đơn giá', render: (r: BookingRow) => moneyCell(r, 'dj') },
                { key: 'sl', header: 'Số lượng', render: (r: BookingRow) => formatCountValue(cell(r, 'sl')) },
                { key: 'je', header: 'Thành tiền', render: (r: BookingRow) => moneyCell(r, 'je') },
                { key: 'dw', header: 'Đơn vị', render: (r: BookingRow) => formatStatementValue(cell(r, 'dw')) },
                { key: 'yl', header: 'Liều dùng', render: (r: BookingRow) => formatStatementValue(cell(r, 'yl')) },
                { key: 'yfCode', header: 'Mã cách dùng', render: (r: BookingRow) => formatStatementValue(cell(r, 'yfCode')) },
                { key: 'cfh', header: 'Số đơn', render: (r: BookingRow) => formatStatementValue(cell(r, 'cfh')) },
                { key: 'cflxmc', header: 'Loại đơn', render: (r: BookingRow) => formatStatementValue(cell(r, 'cflxmc')) },
              ]}
              rows={detailRows}
              emptyTitle="Không tìm thấy chi tiết đơn thuốc"
              emptyDescription={detailNote ?? 'Đơn này không có hạng mục chi tiết — kết quả đúng, không phải lỗi.'}
            />
          </div>
          {detailNote ? <p className="mt-2 text-sm text-slate-600">Sett.API: {detailNote}</p> : null}
          <PrintFooter />
        </div>
      ) : null}

      <div className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Thanh toán — trạng thái chặn thật</h2>
        <p className="mt-1 text-sm text-slate-600">
          Trang này chỉ tra cứu đơn chưa thanh toán và chi tiết từng hạng mục. Thanh toán đơn chưa được mở — không có
          nút thanh toán giả.
        </p>
        {writeBlock ? (
          <BlockedPanel kind={writeBlock.kind} title={writeBlock.name} endpoint={writeBlock.endpoint} unlock={writeBlock.unlock} />
        ) : null}
      </div>
    </div>
  );
}
