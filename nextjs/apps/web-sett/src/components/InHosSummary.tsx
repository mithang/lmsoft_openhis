'use client';

import { bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { fieldLabel, formatCellValue } from '@his-next/i18n';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { printSectionClassName } from '@/lib/print';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';
import { formatCountVi, formatDateTimeVi, formatDecimalVi } from '@/lib/money';
import { dedupeRows, normalizeLookupCode, type Row } from '@/lib/patient-lookup';
import {
  dynamicColumns,
  mergeInHosSummary,
  summaryCalls,
  summaryMissingLabels,
  zybzLabel,
  type InHosSummaryEntry,
} from '@/lib/in-hos-summary';

function blockedById(id: string) {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

/** Giá trị ô bảng động: số theo vi-VN, không gán đơn vị tiền (cột tiền thật chỉ biết khi có dòng).
 * dot-439: chuỗi ngày ISO + mã theo khóa qua formatCellValue (trước hiện ISO thô). */
function cellValue(v: unknown, key: string): string {
  // dot-1575: số không hữu hạn trước đây hiện "Infinity" (khóa mã) hoặc
  // "∞", toàn khoảng trắng hiện ô trống, object/array qua formatCellValue
  // thành JSON thô. Fail-closed -> '—'; chuỗi thật vẫn qua formatCellValue
  // (ngày ISO/mã trạng thái dot-439), số hữu hạn giữ nguyên cách format cũ.
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return '—';
    if (/(^id$|id$|code|dm$|bh$|hm$|nm$|zyh|mzh|fph)/i.test(key)) return String(v);
    return Number.isInteger(v) ? formatCountVi(v) : formatDecimalVi(v, 2);
  }
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  if (typeof v !== 'string' || v.trim() === '') return '—';
  return formatCellValue(v, key);
}

/**
 * Tóm tắt đợt nằm viện — chỉ hành chính + viện phí (tính năng #7, nghiên cứu
 * 2026-12-12 §3 #7). Pattern: Elation visit summaries / health summary,
 * StewardCONNECT "Generate Patient Summary", BMC/Phelps After Visit Summary —
 * chỉ học pattern/flow, không copy thiết kế.
 *
 * Dữ liệu THẬT qua CHỈ 3 BFF đã wire (Sett.API 7002, không cần JWT):
 * in-hos-patients (InHosPatientQuery: khung hành chính), in-hos-bill-unpaid
 * (InHosBillUnpaid: hóa đơn chưa thanh toán), lis-report ywlx=2
 * (PatientLisReport nội trú: xét nghiệm trong đợt). Gộp theo mã zyh/kh ở
 * phía client (lib/in-hos-summary.ts). 40004 "không có bản ghi" ở BFF nào
 * thì khối đó rỗng thật.
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện): đây là "Tóm tắt hành chính đợt nằm
 * viện" — ngày nhập/ra viện, số ngày nằm, khu/giường, đối tượng, trạng thái,
 * hóa đơn chưa thanh toán, xét nghiệm trong đợt. KHÔNG có chẩn đoán, điều
 * trị, thuốc trong đợt, ghi chú bác sĩ nên KHÔNG phải discharge summary lâm
 * sàng. Demo: 2/3 khối đang rỗng thật (hóa đơn + xét nghiệm 0 dòng với
 * zyh 01000) — hiển thị đúng trạng thái empty, không bịa số tiền, không
 * hiện 0 ₫ giả thành tiền đã trả. Nút thanh toán/quyết toán ra viện KHÔNG
 * có dạng bấm được: chỉ panel chặn thật sett-write / sett-booking.
 *
 * In/tải hồ sơ (tính năng #18, dot-16): nút "In / Lưu PDF" dùng chung
 * (components/PrintButton.tsx) — chỉ BẬT khi có đợt nằm viện thật; 2 khối
 * rỗng (hóa đơn, xét nghiệm) ẩn khỏi bản in; disclaimer bản sao hiện dưới
 * nút + ở đầu/cuối bản in.
 */
export function InHosSummary() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [entry, setEntry] = useState<InHosSummaryEntry | null>(null);
  const [unpaidBills, setUnpaidBills] = useState<Row[] | null>(null);
  const [lisReports, setLisReports] = useState<Row[] | null>(null);
  const [searchedCode, setSearchedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<{ patients: string[]; bills: string[]; lis: string[] }>({
    patients: [],
    bills: [],
    lis: [],
  });
  /** Deep-link đã tự chạy 1 lần chưa (tránh chạy lại khi StrictMode gọi effect 2 lần). */
  const autoRanRef = useRef(false);
  const seqRef = useRef(0); // dot-1692: deep-link tự tra + Enter tra mã khác, bản cũ chậm ghi đè tóm tắt mới

  // dot-1796: envelope unknown that (ok/note/error runtime la khong con
  // type noi doi boolean/string; consumer guard Array.isArray + bff*Text).
  async function fetchJson(url: string): Promise<{ ok?: unknown; data?: unknown; note?: unknown; error?: unknown }> {
    const res = await fetch(url);
    return (bffObject(await res.json().catch(() => null)) ?? { ok: false }) as { ok?: unknown; data?: unknown; note?: unknown; error?: unknown };
  }

  async function fetchSection(url: string): Promise<{ rows: Row[]; note: string | null }> {
    try {
      const json = await fetchJson(url);
      if (json.ok === true && Array.isArray(json.data)) return { rows: bffObjectRows<Row>(json.data), note: bffNoteText(json?.note) };
      return { rows: [] as Row[], note: bffNoteText(json?.note) ?? bffNoteText(json?.error) };
    } catch {
      return { rows: [] as Row[], note: 'Không kết nối được máy chủ.' };
    }
  }

  async function runLookup(c: string) {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setEntry(null);
    setUnpaidBills(null);
    setLisReports(null);
    setSearchedCode(null);
    setNotes({ patients: [], bills: [], lis: [] });
    try {
      const calls = summaryCalls(c);
      const results = await Promise.all(calls.map((call) => fetchSection(call.url)));
      if (seq !== seqRef.current) return;
      const bySection = (section: string) =>
        results.filter((_, i) => calls[i].section === section);
      const notesOf = (section: string) =>
        bySection(section)
          .map((r) => r.note)
          .filter((n): n is string => !!n);
      const patients = dedupeRows(bySection('in-hos-patients').flatMap((r) => r.rows));
      const bills = dedupeRows(bySection('in-hos-bill-unpaid').flatMap((r) => r.rows));
      const lis = dedupeRows(bySection('lis-report').flatMap((r) => r.rows));
      setNotes({ patients: notesOf('in-hos-patients'), bills: notesOf('in-hos-bill-unpaid'), lis: notesOf('lis-report') });
      setEntry(mergeInHosSummary(patients));
      setUnpaidBills(bills);
      setLisReports(lis);
      setSearchedCode(c);
    } catch {
      if (seq === seqRef.current) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const c = normalizeLookupCode(code);
    if (!c) {
      ++seqRef.current; // dot-1692: bản tra cũ không ghi đè lỗi validate, loading không kẹt
      setLoading(false);
      setError('Nhập số nội trú hoặc số thẻ để xem tóm tắt đợt nằm viện.');
      return;
    }
    await runLookup(c);
  }

  /**
   * Deep-link từ danh sách ra viện #45 (dot-41): `/tom-tat-nam-vien?zyh=01000`
   * (hoặc `?code=`) tự điền mã + tự tra cứu ngay khi mở trang, để bấm một
   * dòng ở danh sách ra viện là xem được tóm tắt đợt nằm viện, không phải
   * gõ lại mã. Đọc `window.location.search` trong effect thay vì
   * useSearchParams để không cần bọc <Suspense> ở page server (Next yêu cầu
   * Suspense boundary cho useSearchParams). Chỉ chạy 1 lần.
   */
  useEffect(() => {
    if (autoRanRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const deepCode = normalizeLookupCode(params.get('zyh') ?? params.get('code') ?? '');
    if (!deepCode) return;
    autoRanRef.current = true;
    setCode(deepCode);
    void runLookup(deepCode);
  }, []);

  const missing = entry ? summaryMissingLabels(entry) : [];
  const writeBlock = blockedById('sett-write');
  const bookingBlock = blockedById('sett-booking');

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">
          Nhập số nội trú hoặc số thẻ của một bệnh nhân để xem tóm tắt hành chính của đợt nằm viện đó —
          ngày nhập/ra viện, số ngày nằm, khu/giường, đối tượng, trạng thái, hóa đơn chưa thanh toán và xét nghiệm
          trong đợt. Đây <strong className="text-slate-900">không phải</strong> bản tóm tắt ra viện lâm sàng
          (discharge summary): không có chẩn đoán, điều trị hay thuốc trong đợt.
        </p>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Số nội trú hoặc số thẻ
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Ví dụ: 01000 (số nội trú) hoặc 10000 (số thẻ)"
            className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tra cứu…' : 'Xem tóm tắt đợt nằm viện'}
          </AppButton>
        </div>
      </form>

      {error ? (
        <div data-testid="in-hos-summary-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được dữ liệu"
            endpoint="Sett.API — dữ liệu nội trú, viện phí chưa thanh toán và xét nghiệm thật từ hệ thống gốc"
            unlock="Kiểm tra Sett.API đang chạy; nhập đúng mã zyh/kh."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tra cứu qua Sett.API — bệnh nhân nội trú, hóa đơn chưa thanh toán rồi xét nghiệm trong đợt…</p> : null}

      {entry === null && searchedCode && unpaidBills !== null && lisReports !== null ? (
        <div data-testid="in-hos-summary-result" className="mt-4">
          <PrintHeader title="Tóm tắt đợt nằm viện" />
          <PrintButton hasData={false} loading={loading} error={error !== null} />
          <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-900">Không tìm thấy đợt nằm viện nào</p>
            <p className="mt-1 text-sm text-slate-600">
              Không có bệnh nhân nội trú nào khớp mã <strong className="text-slate-900">{searchedCode}</strong> — kết
              quả đúng, không phải lỗi. Kiểm tra lại số nội trú hoặc số thẻ.
              {notes.patients.length > 0 ? ` Sett.API: ${notes.patients.join(' ')}` : ''}
            </p>
          </div>
          <PrintFooter />
        </div>
      ) : null}

      {entry && searchedCode ? (
        <div data-testid="in-hos-summary-result" className="mt-4">
          <PrintHeader title="Tóm tắt đợt nằm viện" />
          <article className="min-w-0 rounded-md border border-slate-200 bg-white p-4" data-testid="in-hos-summary-admin">
            <header className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
              <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">
                Tóm tắt hành chính đợt nằm viện — {entry.xm ?? '—'}
              </h2>
              <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                {zybzLabel(entry.zybz)}
              </span>
            </header>
            <p className="mt-1 break-words text-sm text-slate-600">
              Số nội trú: <strong className="text-slate-900">{entry.zyh ?? '—'}</strong>
              {entry.kh ? ` · Số thẻ: ${entry.kh}` : ''}
              {entry.nl ? ` · Tuổi: ${entry.nl}` : ''}
              {entry.xb ? ` · Giới tính (mã xb): ${entry.xb}` : ''}
            </p>
            <dl className="mt-3 grid min-w-0 grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <div className="flex min-w-0 flex-wrap gap-1">
                <dt className="font-semibold text-slate-800">Họ tên:</dt>
                <dd className="min-w-0 break-words text-slate-600">{entry.xm ?? '—'}</dd>
              </div>
              <div className="flex min-w-0 flex-wrap gap-1">
                <dt className="font-semibold text-slate-800">Khu:</dt>
                <dd className="min-w-0 break-words text-slate-600">{entry.bqmc ?? '—'}</dd>
              </div>
              <div className="flex min-w-0 flex-wrap gap-1">
                <dt className="font-semibold text-slate-800">Giường:</dt>
                <dd className="min-w-0 break-words text-slate-600">{entry.cw ?? '—'}</dd>
              </div>
              <div className="flex min-w-0 flex-wrap gap-1">
                <dt className="font-semibold text-slate-800">Ngày nhập viện:</dt>
                <dd className="min-w-0 break-words text-slate-600">{formatDateTimeVi(entry.ryrq)}</dd>
              </div>
              <div className="flex min-w-0 flex-wrap gap-1">
                <dt className="font-semibold text-slate-800">Ngày ra viện:</dt>
                <dd className="min-w-0 break-words text-slate-600">{formatDateTimeVi(entry.cyrq)}</dd>
              </div>
              <div className="flex min-w-0 flex-wrap gap-1">
                <dt className="font-semibold text-slate-800">Số ngày nằm viện:</dt>
                <dd className="min-w-0 break-words text-slate-600">{entry.zyts === null ? '—' : formatCountVi(entry.zyts)}</dd>
              </div>
              <div className="flex min-w-0 flex-wrap gap-1">
                <dt className="font-semibold text-slate-800">Đối tượng:</dt>
                <dd className="min-w-0 break-words text-slate-600">{entry.brxzmc ?? '—'}</dd>
              </div>
              <div className="flex min-w-0 flex-wrap gap-1">
                <dt className="font-semibold text-slate-800">Trạng thái:</dt>
                <dd className="min-w-0 break-words text-slate-600">{zybzLabel(entry.zybz)}</dd>
              </div>
            </dl>
            {missing.length > 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Chưa có ở đợt này: {missing.join(', ')} — Sett.API không trả thêm; hiển thị đúng field có được.
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <Link prefetch={false}
                href={`/tra-cuu-benh-nhan?code=${encodeURIComponent(entry.zyh ?? entry.kh ?? searchedCode)}`}
                className="inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 text-sm font-semibold text-white"
              >
                Xem tra cứu tổng hợp bệnh nhân này
              </Link>
              <Link prefetch={false}
                href="/lich-su-kham"
                className="inline-flex min-h-[44px] items-center rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800"
              >
                Xem lịch sử khám ngoại trú
              </Link>
            </div>
          </article>

          <PrintButton hasData={entry !== null} loading={loading} error={error !== null} />

          <section
            className={`mt-4 rounded-md border border-slate-200 bg-white p-4 ${printSectionClassName(unpaidBills?.length ?? 0)}`}
            data-testid="in-hos-summary-bills"
          >
            <h2 className="text-lg font-semibold text-slate-900">Hóa đơn chưa thanh toán</h2>
            {unpaidBills === null ? (
              <p role="status" className="mt-1 text-sm text-slate-600">Đang tải hóa đơn chưa thanh toán…</p>
            ) : unpaidBills.length === 0 ? (
              <p className="mt-1 text-sm text-slate-600">
                Chưa có hóa đơn chưa thanh toán cho đợt này — Sett.API trả 0 dòng (không có bản ghi khớp), đây là kết
                quả đúng, không phải đã trả hết và không hiển thị số tiền giả.
                {notes.bills.length > 0 ? ` Sett.API: ${notes.bills.join(' ')}` : ''}
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-slate-600">
                  {unpaidBills.length} hóa đơn chưa thanh toán — bảng hiển thị đúng key/value Sett.API trả về (cột
                  tiền thật chỉ biết khi có dòng, không ghi cứng tên cột tiền).
                </p>
                <div className="mt-2 overflow-x-auto">
                  <AppTable
                    caption="Hóa đơn chưa thanh toán của đợt nằm viện"
                    columns={dynamicColumns(unpaidBills).map((k) => ({
                      key: k,
                      header: fieldLabel(k),
                      render: (r: Row) => cellValue(r[k], k),
                    }))}
                    rows={unpaidBills}
                    emptyTitle="Chưa có hóa đơn chưa thanh toán cho đợt này"
                    emptyDescription="Sett.API trả 0 dòng — kết quả đúng, không phải đã trả hết."
                  />
                </div>
              </>
            )}
          </section>

          <section
            className={`mt-4 rounded-md border border-slate-200 bg-white p-4 ${printSectionClassName(lisReports?.length ?? 0)}`}
            data-testid="in-hos-summary-lis"
          >
            <h2 className="text-lg font-semibold text-slate-900">Xét nghiệm trong đợt</h2>
            {lisReports === null ? (
              <p role="status" className="mt-1 text-sm text-slate-600">Đang tải báo cáo xét nghiệm trong đợt…</p>
            ) : lisReports.length === 0 ? (
              <p className="mt-1 text-sm text-slate-600">
                Chưa có báo cáo xét nghiệm trong đợt này — Sett.API trả 0 dòng (“Không tìm thấy báo cáo xét nghiệm”),
                đây là kết quả đúng, không phải lỗi.
                {notes.lis.length > 0 ? ` Sett.API: ${notes.lis.join(' ')}` : ''}
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-slate-600">
                  {lisReports.length} báo cáo xét nghiệm trong đợt — bảng hiển thị đúng key/value Sett.API trả về.
                </p>
                <div className="mt-2 overflow-x-auto">
                  <AppTable
                    caption="Báo cáo xét nghiệm trong đợt nằm viện"
                    columns={dynamicColumns(lisReports).map((k) => ({
                      key: k,
                      header: fieldLabel(k),
                      render: (r: Row) => cellValue(r[k], k),
                    }))}
                    rows={lisReports}
                    emptyTitle="Chưa có báo cáo xét nghiệm trong đợt này"
                    emptyDescription="Sett.API trả 0 dòng — kết quả đúng, không phải lỗi."
                  />
                </div>
              </>
            )}
          </section>

          <p className="mt-4 text-xs text-slate-500">
            Giới hạn thật: đây là tóm tắt hành chính — chỉ ngày nhập/ra viện, số ngày nằm, khu/giường, đối tượng,
            trạng thái, hóa đơn chưa thanh toán và xét nghiệm trong đợt. Không có chẩn đoán, điều trị, thuốc trong đợt
            hay ghi chú bác sĩ nên KHÔNG phải bản tóm tắt ra viện lâm sàng (discharge summary). Giá trị thô từ
            Sett.API (vd họ tên còn chữ Trung) giữ nguyên, không tự dịch.
          </p>

          <div className="no-print mt-4">
            <h2 className="text-lg font-semibold text-slate-900">Thanh toán / quyết toán ra viện — trạng thái chặn thật</h2>
            <p className="mt-1 text-sm text-slate-600">
              Xem tóm tắt ở trang này chỉ đọc dữ liệu. Thanh toán viện phí và quyết toán ra viện là ghi tiền thật,
              chưa được mở — không có nút giả, không lưu giả.
            </p>
            {writeBlock ? (
              <BlockedPanel kind={writeBlock.kind} title={writeBlock.name} endpoint={writeBlock.endpoint} unlock={writeBlock.unlock} />
            ) : null}
            {bookingBlock ? (
              <BlockedPanel kind={bookingBlock.kind} title={bookingBlock.name} endpoint={bookingBlock.endpoint} unlock={bookingBlock.unlock} />
            ) : null}
          </div>
          <PrintFooter />
        </div>
      ) : null}
    </div>
  );
}
