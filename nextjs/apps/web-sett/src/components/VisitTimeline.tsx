'use client';

import { bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { ContactIdentityBlock } from './ContactIdentityBlock';
import { contactIdentityFromEntry, newestEntryWithContactIdentity } from '@/lib/contact-identity';
import { CsvExportButton } from './CsvExportButton';
import { buildCsvDocument, csvFileName, visitTimelineToSection } from '@/lib/csv-export';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { printSectionClassName } from '@/lib/print';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';
import { formatCountValue } from '@/lib/booking-esb';
import { formatDateTimeVi, formatVND } from '@/lib/money';
import { dedupeRows, normalizeLookupCode, type Row } from '@/lib/patient-lookup';
import { RecentLookups } from './RecentLookups';
import {
  clearRecentLookups,
  loadRecentLookups,
  nameFromRows,
  recordRecentLookup,
  type RecentLookup,
} from '@/lib/recent-lookups';
import {
  compareVisits,
  distinctMzhs,
  mergeVisitTimeline,
  registrationCallsForMzhs,
  timelineRegRecordCalls,
  toggleCompareSelection,
  visitMissingLabels,
  visitTotalFee,
  type VisitTimelineEntry,
} from '@/lib/visit-timeline';

function blockedById(id: string) {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

function sourceLabel(entry: VisitTimelineEntry): string {
  if (entry.sources.includes('reg-record') && entry.sources.includes('registration')) {
    return 'Hồ sơ đăng ký + đăng ký chờ khám';
  }
  if (entry.sources.includes('reg-record')) return 'Chỉ có trong hồ sơ đăng ký';
  return 'Chỉ có trong đăng ký chờ khám';
}

/**
 * Lịch sử khám ngoại trú — timeline hành chính (tính năng #6, nghiên cứu
 * 2026-12-12). Pattern: Elation Patient Passport "Upcoming and past
 * appointments" + "Visit summaries", Practo health timeline, VNPT Health tra
 * cứu lịch sử khám — chỉ học pattern/flow, không copy thiết kế.
 *
 * Dữ liệu THẬT qua CHỈ 2 BFF đã wire (Sett.API 7002, không cần JWT):
 * reg-record (OutpatRegRecord: ghf/zlf/ghrq) + registration
 * (OutPatientRegistrationQuery: ksmc/ysxm/queno/mjzbz) — gộp theo khóa mzh
 * (lib/visit-timeline.ts, 2 pha: reg-record trước, registration theo từng
 * mzh sau). 40004 "không có bản ghi" ở BFF nào thì phần đó rỗng thật.
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện): chỉ hành chính + phí — ngày/giờ
 * đăng ký, khoa, bác sĩ, số thứ tự, phí khám đã trả, loại đối tượng, trạng
 * thái đăng ký. KHÔNG có chẩn đoán/ghi chú/vitals/đơn thuốc -> đây là
 * "timeline hành chính", KHÔNG phải "After Visit Summary" / "Tóm tắt sau
 * khám". Khác #2 (/tra-cuu-benh-nhan tra cứu MỘT lần): #6 xem CHUỖI nhiều
 * lần theo thời gian, mới nhất lên đầu. Bấm vào 1 lần khám -> nối sang
 * /tra-cuu-benh-nhan (#2) và /tra-cuu-xet-nghiem (#5) với mã mzh điền sẵn.
 * Nút thanh toán/đặt lịch KHÔNG có dạng bấm được: chỉ panel chặn thật
 * sett-write / sett-booking (xem lib/blocked.ts).
 *
 * In/tải hồ sơ (tính năng #18, dot-16): nút "In / Lưu PDF" dùng chung
 * (components/PrintButton.tsx) — chỉ BẬT khi có ít nhất một lần khám; khối
 * rỗng ẩn khỏi bản in; disclaimer bản sao hiện dưới nút + ở đầu/cuối bản in.
 * Giới hạn lâm sàng (không chẩn đoán/ghi chú/vitals/đơn thuốc) đã ghi rõ
 * trên trang + ở cuối bản in.
 * Xuất CSV (tính năng #28, dot-19): nút "Xuất CSV" cạnh nút in, chỉ các
 * lần khám đang hiển thị, thuần client-side, chống công thức ẩn.
 */
export function VisitTimeline() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<VisitTimelineEntry[] | null>(null);
  const [searchedCode, setSearchedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  /** Lịch sử tra cứu gần đây (#27): lưu cục bộ, nạp sau mount (tránh SSR). */
  const [recent, setRecent] = useState<RecentLookup[]>([]);
  const seqRef = useRef(0); // dot-1683: bấm recent khi tra cũ đang chạy -> hồ sơ BN cũ ghi đè + ghi lịch sử sai
  /** #33 — so sánh 2 lần khám: khóa = mzh (duy nhất sau khi gộp), tối đa 2. */
  const [compareKeys, setCompareKeys] = useState<string[]>([]);
  useEffect(() => {
    setRecent(loadRecentLookups());
  }, []);

  // dot-1796: envelope unknown that (ok/note/error runtime la khong con
  // type noi doi boolean/string; consumer guard Array.isArray + bff*Text).
  async function fetchJson(url: string): Promise<{ ok?: unknown; data?: unknown; note?: unknown; error?: unknown }> {
    const res = await fetch(url);
    return (bffObject(await res.json().catch(() => null)) ?? { ok: false }) as { ok?: unknown; data?: unknown; note?: unknown; error?: unknown };
  }

  /** Chạy tra cứu mới cho 1 mã (dùng chung cho submit form + chọn từ lịch sử gần đây). */
  async function runLookup(c: string) {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setEntries(null);
    setSearchedCode(null);
    setNotes([]);
    setCompareKeys([]);
    try {
      // Pha 1 — hồ sơ đăng ký (kh + mzh), gộp khử trùng.
      const phase1 = await Promise.all(
        timelineRegRecordCalls(c).map(async (call) => {
          try {
            const json = await fetchJson(call.url);
            if (json.ok === true && Array.isArray(json.data)) return { rows: bffObjectRows<Row>(json.data), note: bffNoteText(json?.note), failed: false };
            return { rows: [] as Row[], note: bffNoteText(json?.note) ?? bffNoteText(json?.error), failed: false };
          } catch {
            return { rows: [] as Row[], note: 'Không kết nối được máy chủ cho hồ sơ đăng ký.', failed: true };
          }
        }),
      );
      const regRecords = dedupeRows(phase1.flatMap((p) => p.rows));
      const collectedNotes = phase1.map((p) => p.note).filter((n): n is string => !!n);
      if (seq !== seqRef.current) return;
      // Pha 2 — đăng ký chờ khám theo từng mzh riêng (bổ sung khoa/bác sĩ/số thứ tự).
      const registrations: Row[] = [];
      const regCalls = registrationCallsForMzhs(distinctMzhs(regRecords));
      const phase2 = await Promise.all(
        regCalls.map(async (call) => {
          try {
            const json = await fetchJson(call.url);
            if (json.ok === true && Array.isArray(bffObject(json.data)?.list)) {
              return { rows: bffObjectRows<Row>(bffObject(json.data)?.list), note: bffNoteText(json?.note), failed: false };
            }
            return { rows: [] as Row[], note: bffNoteText(json?.note) ?? bffNoteText(json?.error), failed: false };
          } catch {
            return { rows: [] as Row[], note: 'Không kết nối được máy chủ cho đăng ký chờ khám.', failed: true };
          }
        }),
      );
      registrations.push(...phase2.flatMap((p) => p.rows));
      if (seq !== seqRef.current) return;
      setNotes(collectedNotes);
      setEntries(mergeVisitTimeline(regRecords, registrations));
      setSearchedCode(c);
      // Lịch sử tra cứu gần đây (#27): chỉ ghi khi tra cứu đã chạy xong (kể
      // cả 0 lần khám) và ít nhất một BFF đã trả lời — nếu TẤT CẢ đều lỗi
      // kết nối thì tra cứu chưa chạy, không ghi lịch sử. BFF trả ok:false
      // ở 1 pha (vd reg-record 502 kèm 40004 "không có bản ghi") vẫn là kết
      // quả rỗng thật, không chặn ghi khi pha còn lại đã trả lời. Tên lấy
      // từ hồ sơ đăng ký, null khi không có tên thật.
      if ([...phase1, ...phase2].some((p) => !p.failed)) {
        setRecent(
          recordRecentLookup({ code: c, name: nameFromRows(regRecords), at: new Date().toISOString() }),
        );
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const c = normalizeLookupCode(code);
    if (!c) {
      ++seqRef.current; // dot-1692: tra cũ không ghi đè lỗi nhập mã, loading không kẹt
      setLoading(false);
      setError('Nhập số thẻ hoặc số khám bệnh để xem lịch sử khám.');
      return;
    }
    await runLookup(c);
  }

  /** Bấm 1 dòng trong "Tra cứu gần đây": điền mã + chạy LẠI tra cứu mới (dữ liệu tươi, không snapshot cũ). */
  async function onSelectRecent(entry: RecentLookup) {
    const c = normalizeLookupCode(entry.code);
    if (!c) return;
    setCode(c);
    await runLookup(c);
  }

  function onClearRecent() {
    clearRecentLookups();
    setRecent([]);
  }

  const totalFees = entries ? entries.reduce((sum, e) => sum + (visitTotalFee(e) ?? 0), 0) : 0;
  const writeBlock = blockedById('sett-write');
  const bookingBlock = blockedById('sett-booking');
  /** #33 — khóa so sánh của 1 lần khám (mzh duy nhất; lần không có mzh khóa theo vị trí). */
  const compareKeyOf = (entry: VisitTimelineEntry, idx: number): string =>
    entry.mzh ?? `nokey-${idx}`;
  const compareEntries = entries
    ? entries.filter((e, i) => compareKeys.includes(compareKeyOf(e, i)))
    : [];
  const compareRows =
    compareEntries.length === 2 ? compareVisits(compareEntries[0], compareEntries[1]) : [];
  /**
   * #37 — khối liên hệ & nhân thân duy nhất ở đầu kết quả: lấy từ lần khám
   * mới nhất CÓ dữ liệu liên hệ (timeline đã sắp mới nhất lên đầu); không
   * lần nào có dữ liệu thì lấy lần khám mới nhất để hiện trạng thái trống
   * thật (không giấu khối, không bịa). Không đụng logic so sánh #33.
   */
  const identitySourceEntry =
    entries && entries.length > 0 ? newestEntryWithContactIdentity(entries) : null;
  const identityEntry = identitySourceEntry ?? (entries && entries.length > 0 ? entries[0] : null);

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">
          Nhập số thẻ hoặc số khám bệnh của một bệnh nhân để xem toàn bộ các lần khám ngoại trú của bệnh
          nhân đó theo thời gian — mới nhất lên đầu. Khác với tra cứu một lần ở{' '}
          <Link prefetch={false} href="/tra-cuu-benh-nhan" className="font-semibold text-teal-800 underline">
            Tra cứu bệnh nhân
          </Link>
          , trang này xem chuỗi nhiều lần khám.
        </p>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Số thẻ hoặc số khám bệnh
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Ví dụ: 10000 (số thẻ) hoặc 2410120860003 (số khám bệnh)"
            className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tra cứu…' : 'Xem lịch sử khám'}
          </AppButton>
        </div>
      </form>

      {/* Lịch sử tra cứu gần đây (#27): dropdown chung, lưu cục bộ trên máy này. */}
      <div className="mt-4">
        <RecentLookups lookups={recent} onSelect={onSelectRecent} onClear={onClearRecent} />
      </div>

      {error ? (
        <div data-testid="visit-timeline-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được dữ liệu"
            endpoint="Sett.API — hồ sơ đăng ký thật từ hệ thống gốc"
            unlock="Kiểm tra Sett.API đang chạy; nhập đúng mã kh/mzh."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tra cứu qua Sett.API — hồ sơ đăng ký rồi đăng ký chờ khám theo từng lần khám…</p> : null}

      {entries && searchedCode ? (
        <div data-testid="visit-timeline-result" className="mt-4">
          <PrintHeader title="Lịch sử khám ngoại trú" />
          <p className="text-sm text-slate-600">
            Lịch sử khám ngoại trú của mã <strong className="text-slate-900">{searchedCode}</strong> —{' '}
            <strong className="text-slate-900">{entries.length} lần khám</strong>
            {entries.length > 0 ? (
              <>
                {' '}
                · tổng phí khám đã trả <strong className="text-slate-900">{formatVND(totalFees)}</strong> (phí đăng ký + phí khám,
                dữ liệu thật từ Sett.API).
              </>
            ) : null}
          </p>
          <PrintButton hasData={entries.length > 0} loading={loading} error={error !== null} />
          {/* Xuất CSV — tính năng #28: các lần khám đang hiển thị, mới nhất lên đầu. */}
          <CsvExportButton
            csv={buildCsvDocument({
              source: `Lịch sử khám ngoại trú (/lich-su-kham) — mã ${searchedCode}`,
              sections: [visitTimelineToSection(entries)],
            })}
            fileName={csvFileName('lich-su-kham')}
            hasData={entries.length > 0}
            loading={loading}
            error={error !== null}
          />

          {/* #37 — Thông tin liên hệ & nhân thân (MỘT khối ở đầu kết quả). */}
          {identityEntry ? (
            <div className="mt-4">
              <ContactIdentityBlock
                identity={contactIdentityFromEntry(identityEntry)}
                mzh={identityEntry.mzh}
                sourceLabel={`Lấy từ lần khám ${identitySourceEntry ? 'mới nhất có dữ liệu liên hệ' : 'mới nhất'}${identityEntry.mzh ? ` (mzh ${identityEntry.mzh})` : ''}${identityEntry.visitDate ? ` — ${formatDateTimeVi(identityEntry.visitDate)}` : ''} — dữ liệu thật từ Sett.API, không gọi thêm.`}
              />
            </div>
          ) : null}

          {entries.length === 0 ? (
            <div className={`mt-4 rounded-md border border-slate-200 bg-white p-4 ${printSectionClassName(0)}`}>
              <p className="font-semibold text-slate-900">Không tìm thấy lần khám ngoại trú nào</p>
              <p className="mt-1 text-sm text-slate-600">
                Không có hồ sơ đăng ký nào khớp mã này — kết quả đúng, không phải lỗi. Kiểm tra lại số thẻ hoặc
                số khám bệnh.
                {notes.length > 0 ? ` Sett.API: ${notes.join(' ')}` : ''}
              </p>
            </div>
          ) : (
            <ol className="mt-4 flex flex-col gap-4 border-l-2 border-teal-700 pl-4 sm:pl-6" aria-label="Dòng thời gian các lần khám ngoại trú">
              {entries.map((entry, idx) => {
                const missing = visitMissingLabels(entry);
                const total = visitTotalFee(entry);
                return (
                  <li key={`${entry.mzh ?? entry.visitDate ?? ''}-${idx}`} /* dot-1849: trung mzh that khong trung key (idx truoc chi khi thieu mzh) */ data-testid="visit-timeline-item" data-mzh={entry.mzh ?? ''} className="min-w-0">
                    <article className="min-w-0 rounded-md border border-slate-200 bg-white p-4">
                      <header className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
                        <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">
                          {idx === 0 ? 'Mới nhất — ' : ''}
                          {formatDateTimeVi(entry.visitDate)}
                        </h2>
                        <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                          Lần khám {entries.length - idx}
                        </span>
                      </header>
                      <p className="mt-1 break-words text-sm text-slate-600">
                        {entry.name ?? '—'}
                        {entry.mzh ? ` · Số khám bệnh: ${entry.mzh}` : ''}
                        {entry.blh ? ` · Số bệnh án: ${entry.blh}` : ''}
                        {entry.kh ? ` · Số thẻ: ${entry.kh}` : ''}
                      </p>
                      <dl className="mt-3 grid min-w-0 grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Khoa:</dt>
                          <dd className="min-w-0 break-words text-slate-600">{entry.ksmc ?? '—'}</dd>
                        </div>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Bác sĩ:</dt>
                          <dd className="min-w-0 break-words text-slate-600">{entry.ysxm ? `BS ${entry.ysxm}` : '—'}</dd>
                        </div>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Số thứ tự:</dt>
                          <dd className="min-w-0 break-words text-slate-600">{formatCountValue(entry.queno)}</dd>
                        </div>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Trạng thái đăng ký:</dt>
                          <dd className="min-w-0 break-words text-slate-600">
                            {entry.mjzbzValue ?? (entry.mjzbz ? `Mã ${entry.mjzbz}` : '—')}
                          </dd>
                        </div>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Phí khám:</dt>
                          <dd className="min-w-0 break-words text-slate-600">{formatVND(entry.ghf)}</dd>
                        </div>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Phí chẩn đoán:</dt>
                          <dd className="min-w-0 break-words text-slate-600">{formatVND(entry.zlf)}</dd>
                        </div>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Tổng phí lần khám:</dt>
                          <dd className="min-w-0 break-words font-semibold text-slate-900">{formatVND(total)}</dd>
                        </div>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Loại đối tượng:</dt>
                          <dd className="min-w-0 break-words text-slate-600">
                            {entry.brxzmc ?? (entry.brxz ? `Mã ${entry.brxz}` : '—')}
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-3 text-xs text-slate-500">Nguồn dữ liệu: {sourceLabel(entry)}.</p>
                      {missing.length > 0 ? (
                        <p className="mt-1 text-xs text-slate-500">
                          Chưa có ở lần khám này: {missing.join(', ')} — chỉ có trong nguồn còn lại, Sett.API không
                          trả thêm; hiển thị đúng field có được.
                        </p>
                      ) : null}
                      {/* #33 — chọn tối đa 2 lần khám để so sánh cạnh nhau (bảng bên dưới). */}
                      <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                        <input
                          type="checkbox"
                          data-testid="visit-compare-checkbox"
                          checked={compareKeys.includes(compareKeyOf(entry, idx))}
                          disabled={compareKeys.length >= 2 && !compareKeys.includes(compareKeyOf(entry, idx))}
                          onChange={() =>
                            setCompareKeys((prev) => toggleCompareSelection(prev, compareKeyOf(entry, idx)))
                          }
                          className="h-5 w-5 accent-teal-700"
                        />
                        Chọn để so sánh
                      </label>
                      {entry.mzh ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Link prefetch={false}
                            href={`/tra-cuu-benh-nhan?code=${encodeURIComponent(entry.mzh)}`}
                            className="inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 text-sm font-semibold text-white"
                          >
                            Xem chi tiết lần khám này
                          </Link>
                          <Link prefetch={false}
                            href={`/tra-cuu-xet-nghiem?mzh=${encodeURIComponent(entry.mzh)}`}
                            className="inline-flex min-h-[44px] items-center rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800"
                          >
                            Xem xét nghiệm lần khám này
                          </Link>
                        </div>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ol>
          )}

          {/* #33 — So sánh 2 lần khám (chế độ xem thêm trong #6, không trang riêng). */}
          {entries.length > 0 ? (
            <section aria-labelledby="visit-compare-heading" data-testid="visit-compare-section" className="mt-6">
              <h2 id="visit-compare-heading" className="text-lg font-semibold text-slate-900">
                So sánh 2 lần khám
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Đánh dấu “Chọn để so sánh” ở 2 lần khám trong timeline trên để xem cạnh nhau trong một bảng:
                ngày/giờ đăng ký, khoa, bác sĩ, số thứ tự, phí khám (ghf/zlf), loại đối tượng, trạng thái đăng
                ký — ô nào khác nhau thì tô đậm. Chỉ so sánh dữ liệu hành chính + phí: không so sánh chẩn
                đoán, vitals hay đơn thuốc (Sett.API không trả các dữ liệu lâm sàng này).
              </p>
              {compareEntries.length < 2 ? (
                <p data-testid="visit-compare-hint" className="mt-3 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
                  Đã chọn {compareEntries.length}/2 lần khám — chọn thêm {2 - compareEntries.length} lần khám
                  nữa trong timeline trên để xem bảng so sánh.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table data-testid="visit-compare-table" className="w-full border-collapse border border-slate-300 bg-white text-sm">
                    <caption className="py-2 text-left font-semibold text-slate-900">
                      So sánh 2 lần khám — {formatDateTimeVi(compareEntries[0].visitDate)} (mzh{' '}
                      {compareEntries[0].mzh ?? '—'}) và {formatDateTimeVi(compareEntries[1].visitDate)} (mzh{' '}
                      {compareEntries[1].mzh ?? '—'})
                    </caption>
                    <thead>
                      <tr className="bg-slate-100">
                        <th scope="col" className="border border-slate-300 px-3 py-2 text-left font-semibold text-slate-900">
                          Tiêu chí
                        </th>
                        <th scope="col" className="border border-slate-300 px-3 py-2 text-left font-semibold text-slate-900">
                          Lần khám 1 — {formatDateTimeVi(compareEntries[0].visitDate)}
                        </th>
                        <th scope="col" className="border border-slate-300 px-3 py-2 text-left font-semibold text-slate-900">
                          Lần khám 2 — {formatDateTimeVi(compareEntries[1].visitDate)}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {compareRows.map((row) => (
                        <tr key={row.key} data-testid="visit-compare-row" data-field={row.key} data-different={row.different ? 'true' : 'false'}>
                          <th scope="row" className="border border-slate-300 px-3 py-2 text-left font-semibold text-slate-900">
                            {row.label}
                          </th>
                          <td
                            data-testid={row.different ? 'visit-compare-cell-diff' : 'visit-compare-cell'}
                            className={`border border-slate-300 px-3 py-2 break-words text-slate-700 ${row.different ? 'font-bold text-slate-900' : ''}`}
                          >
                            {row.a}
                          </td>
                          <td
                            data-testid={row.different ? 'visit-compare-cell-diff' : 'visit-compare-cell'}
                            className={`border border-slate-300 px-3 py-2 break-words text-slate-700 ${row.different ? 'font-bold text-slate-900' : ''}`}
                          >
                            {row.b}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}

          <p className="mt-4 text-xs text-slate-500">
            Giới hạn thật: đây là timeline hành chính — chỉ ngày/giờ đăng ký, khoa, bác sĩ, số thứ tự, phí khám đã trả
            và loại đối tượng. Không có chẩn đoán, ghi chú, vitals hay đơn thuốc nên KHÔNG phải bản tóm tắt sau khám
            (After Visit Summary). Giá trị thô từ Sett.API (vd mjzbzValue) giữ nguyên, không tự dịch.
          </p>

          <div className="no-print mt-4">
            <h2 className="text-lg font-semibold text-slate-900">Thanh toán / đặt lịch — trạng thái chặn thật</h2>
            <p className="mt-1 text-sm text-slate-600">
              Xem lịch sử ở trang này chỉ đọc dữ liệu. Thanh toán viện phí và đặt lịch khám là ghi tiền thật, chưa được
              mở — không có nút giả, không lưu giả.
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
