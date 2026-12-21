'use client';

import { bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { hasPrintableData, printSectionClassName } from '@/lib/print';
import { formatCountValue } from '@/lib/booking-esb';
import { formatCountVi, formatDateTimeVi, formatVND } from '@/lib/money';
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
  buildRecordSummary,
  RECORD_SUMMARY_LIMIT,
  RECORD_SUMMARY_RECENT_VISITS,
  type RecordSummary,
} from '@/lib/record-summary';
import { summaryCalls, zybzLabel } from '@/lib/in-hos-summary';
import {
  distinctMzhs,
  registrationCallsForMzhs,
  timelineRegRecordCalls,
  visitMissingLabels,
  visitTotalFee,
} from '@/lib/visit-timeline';

/**
 * Tóm tắt hồ sơ hành chính một trang (tính năng #35, nghiên cứu 2026-12-12
 * §#35). Pattern: MyChart Health Summary — vấn đề sức khỏe, thuốc, dị ứng,
 * tiêm chủng trong một trang (Planned Parenthood, S22); MyChart "Review
 * summaries of your previous appointments" (UW Medicine, S21) — chỉ học
 * pattern/flow, không copy thiết kế.
 *
 * Ghép sẵn các khối ĐÃ CÓ thành một trang duy nhất để in/mang đi tái khám:
 * (1) thông tin định danh BN (từ #2), (2) 4 lần khám ngoại trú gần nhất
 * (#6), (3) đợt nằm viện gần nhất (#7), (4) số tiền khám đã trả (ghf/zlf).
 * Không thêm dữ liệu mới — chỉ là cách trình bày ghép của các trang đã có.
 *
 * Dữ liệu THẬT qua CHỈ các BFF đã wire cho #2/#6/#7 (Sett.API 7002, không
 * cần JWT): reg-record + registration (ngoại trú) + in-hos-patients +
 * in-hos-bill-unpaid + lis-report ywlx=2 (nội trú). Gộp ở phía client
 * (lib/record-summary.ts). 40004 "không có bản ghi" ở BFF nào thì khối đó
 * rỗng thật.
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện + cuối bản in): đây là tóm tắt HÀNH
 * CHÍNH + VIỆN PHÍ — KHÔNG có chẩn đoán, dị ứng, tiêm chủng, thuốc đang
 * dùng vì không có endpoint nào trả các dữ liệu đó; không phải bản sao hồ sơ
 * chính thức có đóng dấu (như #18). Khối xét nghiệm/nợ nội trú trên demo
 * rỗng (0 dòng) thì hiện trạng thái rỗng thật, không bịa số tiền.
 *
 * In/tải hồ sơ (tính năng #18, dot-16): nút "In / Lưu PDF" dùng chung
 * (components/PrintButton.tsx) — chỉ BẬT khi có ít nhất một khối có dữ liệu
 * thật; khối 0 dòng ẩn khỏi bản in; disclaimer bản sao hiện dưới nút + ở
 * đầu/cuối bản in. Bản nội bộ cho lễ tân/thu ngân (session nhân viên qua
 * requireOperator ở page).
 */
export function RecordSummary() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<RecordSummary | null>(null);
  const [searchedCode, setSearchedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  /** Lịch sử tra cứu gần đây (#27): lưu cục bộ, nạp sau mount (tránh SSR). */
  const [recent, setRecent] = useState<RecentLookup[]>([]);
  const seqRef = useRef(0); // dot-1683: bấm recent khi tra cũ đang chạy -> hồ sơ BN cũ ghi đè + ghi lịch sử sai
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
    setSummary(null);
    setSearchedCode(null);
    setNotes([]);
    try {
      // Pha 1 — hồ sơ đăng ký ngoại trú (kh + mzh) + đợt nằm viện (zyh + kh,
      // nợ nội trú, xét nghiệm ywlx=2): chạy song song, cùng 1 mã.
      const [phase1, phaseInHos] = await Promise.all([
        Promise.all(
          timelineRegRecordCalls(c).map(async (call) => {
            try {
              const json = await fetchJson(call.url);
              if (json.ok === true && Array.isArray(json.data)) return { rows: bffObjectRows<Row>(json.data), note: bffNoteText(json?.note), failed: false };
              return { rows: [] as Row[], note: bffNoteText(json?.note) ?? bffNoteText(json?.error), failed: false };
            } catch {
              return { rows: [] as Row[], note: 'Không kết nối được máy chủ cho hồ sơ đăng ký.', failed: true };
            }
          }),
        ),
        Promise.all(
          summaryCalls(c).map(async (call) => {
            try {
              const json = await fetchJson(call.url);
              if (json.ok === true && Array.isArray(json.data)) return { section: call.section, rows: bffObjectRows<Row>(json.data), note: bffNoteText(json?.note), failed: false };
              return { section: call.section, rows: [] as Row[], note: bffNoteText(json?.note) ?? bffNoteText(json?.error), failed: false };
            } catch {
              return { section: call.section, rows: [] as Row[], note: 'Không kết nối được máy chủ cho đợt nằm viện.', failed: true };
            }
          }),
        ),
      ]);
      const regRecords = dedupeRows(phase1.flatMap((p) => p.rows));
      const collectedNotes = [...phase1, ...phaseInHos].map((p) => p.note).filter((n): n is string => !!n);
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
      const bySection = (section: string) => phaseInHos.filter((r) => r.section === section);
      setNotes(collectedNotes);
      setSummary(
        buildRecordSummary({
          regRecords,
          registrations,
          inHosPatients: dedupeRows(bySection('in-hos-patients').flatMap((r) => r.rows)),
          unpaidBills: dedupeRows(bySection('in-hos-bill-unpaid').flatMap((r) => r.rows)),
          lisReports: dedupeRows(bySection('lis-report').flatMap((r) => r.rows)),
        }),
      );
      setSearchedCode(c);
      // Lịch sử tra cứu gần đây (#27): chỉ ghi khi tra cứu đã chạy xong (kể
      // cả 0 kết quả) và ít nhất một BFF đã trả lời.
      if ([...phase1, ...phaseInHos, ...phase2].some((p) => !p.failed)) {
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
      setError('Nhập số thẻ, số khám bệnh hoặc số nhập viện để xem tóm tắt hồ sơ.');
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

  /** Có dữ liệu thật để in khi ít nhất một khối (định danh / lần khám / đợt nằm viện) có dữ liệu. */
  const hasPrintData = summary
    ? hasPrintableData([
        summary.identity ? 1 : 0,
        summary.recentVisits.length,
        summary.inHos ? 1 : 0,
      ])
    : false;

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">
          Nhập một mã duy nhất — số thẻ, số khám bệnh hoặc số nhập viện — để xem tóm tắt một trang
          của bệnh nhân đó: thông tin định danh, {RECORD_SUMMARY_RECENT_VISITS} lần khám ngoại trú gần nhất, đợt nằm
          viện gần nhất và số tiền khám đã trả. Mang bản in này đi tái khám hoặc nộp cơ quan.
        </p>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Mã tra cứu (kh / mzh / zyh)
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Ví dụ: 10000 (số thẻ) hoặc 01000 (số nhập viện)"
            className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tra cứu…' : 'Xem tóm tắt hồ sơ'}
          </AppButton>
        </div>
      </form>

      {/* Lịch sử tra cứu gần đây (#27): dropdown chung, lưu cục bộ trên máy này. */}
      <div className="mt-4">
        <RecentLookups lookups={recent} onSelect={onSelectRecent} onClear={onClearRecent} />
      </div>

      {/* Giới hạn thật — hiện luôn, cả trước khi tra cứu. */}
      <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4" data-testid="record-summary-limit">
        <p className="text-sm font-semibold text-amber-900">{RECORD_SUMMARY_LIMIT}</p>
        <p className="mt-1 text-sm text-amber-800">
          Bản in này không phải bản sao hồ sơ chính thức có đóng dấu. Cần bản sao chính thức, liên hệ quầy hồ sơ
         .
        </p>
      </div>

      {error ? (
        <div data-testid="record-summary-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được dữ liệu"
            endpoint="Sett.API — hồ sơ đăng ký, nội trú, viện phí và xét nghiệm thật từ hệ thống gốc"
            unlock="Kiểm tra Sett.API đang chạy; nhập đúng mã kh/mzh/zyh."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tra cứu qua Sett.API — định danh, lịch sử khám ngoại trú rồi đợt nằm viện…</p> : null}

      {summary && searchedCode ? (
        <div data-testid="record-summary-result" aria-live="polite" className="mt-4 flex flex-col gap-6">
          <PrintHeader title="Tóm tắt hồ sơ hành chính" />
          <p className="text-sm text-slate-600">
            Tóm tắt hồ sơ hành chính một trang của mã <strong className="text-slate-900">{searchedCode}</strong> (dữ
            liệu thật từ Sett.API 7002 qua máy chủ — phần nào không có bản ghi khớp thì hiển thị rỗng thật, không phải
            lỗi).
          </p>
          <PrintButton hasData={hasPrintData} loading={loading} error={error !== null} />

          {!summary.hasData ? (
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <p className="font-semibold text-slate-900">Không tìm thấy hồ sơ nào khớp mã này</p>
              <p className="mt-1 text-sm text-slate-600">
                Không có hồ sơ đăng ký ngoại trú hay đợt nằm viện nào khớp mã{' '}
                <strong className="text-slate-900">{searchedCode}</strong> — kết quả đúng, không phải lỗi. Kiểm tra
                lại số thẻ, số khám bệnh hoặc số nhập viện.
                {notes.length > 0 ? ` Sett.API: ${notes.join(' ')}` : ''}
              </p>
            </div>
          ) : (
            <>
              {/* (1) Thông tin định danh BN (từ #2). */}
              <section data-testid="record-summary-identity" aria-label="Thông tin định danh bệnh nhân">
                <h2 className="text-lg font-semibold text-slate-900">1. Thông tin định danh bệnh nhân</h2>
                {summary.identity ? (
                  <dl className="mt-2 grid min-w-0 grid-cols-1 gap-2 rounded-md border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
                    <div className="flex min-w-0 flex-wrap gap-1">
                      <dt className="font-semibold text-slate-800">Họ tên:</dt>
                      <dd className="min-w-0 break-words text-slate-600">{summary.identity.name ?? '—'}</dd>
                    </div>
                    <div className="flex min-w-0 flex-wrap gap-1">
                      <dt className="font-semibold text-slate-800">Số thẻ:</dt>
                      <dd className="min-w-0 break-words text-slate-600">{summary.identity.kh ?? '—'}</dd>
                    </div>
                    <div className="flex min-w-0 flex-wrap gap-1">
                      <dt className="font-semibold text-slate-800">Số khám bệnh:</dt>
                      <dd className="min-w-0 break-words text-slate-600">{summary.identity.mzh ?? '—'}</dd>
                    </div>
                    <div className="flex min-w-0 flex-wrap gap-1">
                      <dt className="font-semibold text-slate-800">Số bệnh án:</dt>
                      <dd className="min-w-0 break-words text-slate-600">{summary.identity.blh ?? '—'}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
                    Không có thông tin định danh khớp mã này.
                  </p>
                )}
              </section>

              {/* (2) 4 lần khám ngoại trú gần nhất (#6). */}
              <section data-testid="record-summary-visits" aria-label="Các lần khám ngoại trú gần nhất" className={printSectionClassName(summary.recentVisits.length)}>
                <h2 className="text-lg font-semibold text-slate-900">
                  2. {RECORD_SUMMARY_RECENT_VISITS} lần khám ngoại trú gần nhất
                  {summary.totalVisitCount > 0 ? ` (trong tổng ${summary.totalVisitCount} lần khám)` : ''}
                </h2>
                {summary.recentVisits.length === 0 ? (
                  <p className="mt-2 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
                    Không tìm thấy lần khám ngoại trú nào khớp mã này — kết quả đúng, không phải lỗi.
                  </p>
                ) : (
                  <ol className="mt-2 flex flex-col gap-4">
                    {summary.recentVisits.map((entry, idx) => {
                      const missing = visitMissingLabels(entry);
                      const total = visitTotalFee(entry);
                      return (
                        <li key={`${entry.mzh ?? entry.visitDate ?? ''}-${idx}`} /* dot-1849: trung mzh that khong trung key (idx truoc chi khi thieu mzh) */ data-testid="record-summary-visit-item" data-mzh={entry.mzh ?? ''} className="min-w-0">
                          <article className="min-w-0 rounded-md border border-slate-200 bg-white p-4">
                            <header className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
                              <h3 className="min-w-0 break-words text-base font-bold text-slate-900">
                                {idx === 0 ? 'Mới nhất — ' : ''}
                                {formatDateTimeVi(entry.visitDate)}
                              </h3>
                              <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                                Lần khám {summary.totalVisitCount - idx}
                              </span>
                            </header>
                            <p className="mt-1 break-words text-sm text-slate-600">
                              {entry.name ?? '—'}
                              {entry.mzh ? ` · Số khám bệnh: ${entry.mzh}` : ''}
                              {entry.blh ? ` · Số bệnh án: ${entry.blh}` : ''}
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
                            </dl>
                            {missing.length > 0 ? (
                              <p className="mt-3 text-xs text-slate-500">
                                Chưa có ở lần khám này: {missing.join(', ')} — Sett.API không trả thêm; hiển thị đúng
                                field có được.
                              </p>
                            ) : null}
                          </article>
                        </li>
                      );
                    })}
                  </ol>
                )}
                <p className="mt-2 text-sm text-slate-600">
                  Xem toàn bộ lịch sử khám ngoại trú tại{' '}
                  <Link prefetch={false} href="/lich-su-kham" className="font-semibold text-teal-800 underline">
                    Lịch sử khám ngoại trú
                  </Link>
                  .
                </p>
              </section>

              {/* (3) Đợt nằm viện gần nhất (#7). */}
              <section data-testid="record-summary-inhos" aria-label="Đợt nằm viện gần nhất" className={printSectionClassName(summary.inHos ? 1 : 0)}>
                <h2 className="text-lg font-semibold text-slate-900">3. Đợt nằm viện gần nhất</h2>
                {summary.inHos ? (
                  <article className="mt-2 min-w-0 rounded-md border border-slate-200 bg-white p-4">
                    <header className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
                      <h3 className="min-w-0 break-words text-base font-bold text-slate-900">
                        Đợt nằm viện — {summary.inHos.xm ?? '—'}
                      </h3>
                      <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                        {zybzLabel(summary.inHos.zybz)}
                      </span>
                    </header>
                    <dl className="mt-3 grid min-w-0 grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                      <div className="flex min-w-0 flex-wrap gap-1">
                        <dt className="font-semibold text-slate-800">Số nhập viện:</dt>
                        <dd className="min-w-0 break-words text-slate-600">{summary.inHos.zyh ?? '—'}</dd>
                      </div>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        <dt className="font-semibold text-slate-800">Khu:</dt>
                        <dd className="min-w-0 break-words text-slate-600">{summary.inHos.bqmc ?? '—'}</dd>
                      </div>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        <dt className="font-semibold text-slate-800">Giường:</dt>
                        <dd className="min-w-0 break-words text-slate-600">{summary.inHos.cw ?? '—'}</dd>
                      </div>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        <dt className="font-semibold text-slate-800">Ngày nhập viện:</dt>
                        <dd className="min-w-0 break-words text-slate-600">{formatDateTimeVi(summary.inHos.ryrq)}</dd>
                      </div>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        <dt className="font-semibold text-slate-800">Ngày ra viện:</dt>
                        <dd className="min-w-0 break-words text-slate-600">{formatDateTimeVi(summary.inHos.cyrq)}</dd>
                      </div>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        <dt className="font-semibold text-slate-800">Số ngày nằm viện:</dt>
                        <dd className="min-w-0 break-words text-slate-600">{summary.inHos.zyts === null ? '—' : formatCountVi(summary.inHos.zyts)}</dd>
                      </div>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        <dt className="font-semibold text-slate-800">Đối tượng:</dt>
                        <dd className="min-w-0 break-words text-slate-600">{summary.inHos.brxzmc ?? '—'}</dd>
                      </div>
                      <div className="flex min-w-0 flex-wrap gap-1">
                        <dt className="font-semibold text-slate-800">Trạng thái:</dt>
                        <dd className="min-w-0 break-words text-slate-600">{zybzLabel(summary.inHos.zybz)}</dd>
                      </div>
                    </dl>
                    <p className="mt-3 text-sm text-slate-600">
                      Xem chi tiết đợt nằm viện tại{' '}
                      <Link prefetch={false} href="/tom-tat-nam-vien" className="font-semibold text-teal-800 underline">
                        Tóm tắt đợt nằm viện
                      </Link>
                      .
                    </p>
                  </article>
                ) : (
                  <p className="mt-2 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
                    Không tìm thấy đợt nằm viện nào khớp mã này — kết quả đúng, không phải lỗi.
                  </p>
                )}
              </section>

              {/* (4) Số tiền khám đã trả (ghf/zlf). */}
              <section data-testid="record-summary-fees" aria-label="Số tiền khám đã trả">
                <h2 className="text-lg font-semibold text-slate-900">4. Số tiền khám đã trả</h2>
                <dl className="mt-2 grid min-w-0 grid-cols-1 gap-2 rounded-md border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
                  <div className="flex min-w-0 flex-wrap gap-1">
                    <dt className="font-semibold text-slate-800">Tổng phí {RECORD_SUMMARY_RECENT_VISITS} lần khám gần nhất (ghf + zlf):</dt>
                    <dd className="min-w-0 break-words font-semibold text-slate-900">{formatVND(summary.recentVisitsTotalFee)}</dd>
                  </div>
                  <div className="flex min-w-0 flex-wrap gap-1">
                    <dt className="font-semibold text-slate-800">Tổng phí tất cả {summary.totalVisitCount} lần khám (ghf + zlf):</dt>
                    <dd className="min-w-0 break-words font-semibold text-slate-900">{formatVND(summary.allVisitsTotalFee)}</dd>
                  </div>
                </dl>
                <p className="mt-2 text-sm text-slate-600">
                  Phí khám và phí chẩn đoán theo từng lần khám ở khối 2. Đây là số tiền khám ngoại trú đã
                  trả theo hồ sơ đăng ký — không bao gồm tiền thuốc, xét nghiệm hay viện phí nội trú (xem khối 3 và
                  sao kê viện phí).
                </p>
              </section>

              {/* Nợ nội trú + xét nghiệm trong đợt: demo rỗng thật (0 dòng). */}
              <section data-testid="record-summary-bills" aria-label="Hóa đơn nội trú chưa thanh toán" className={printSectionClassName(summary.unpaidBillCount)}>
                <h2 className="text-lg font-semibold text-slate-900">Hóa đơn nội trú chưa thanh toán</h2>
                <p className="mt-2 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
                  {summary.unpaidBillCount === 0
                    ? 'Chưa có hóa đơn chưa thanh toán cho đợt này — Sett.API trả 0 dòng (không có bản ghi khớp), đây là kết quả đúng, không phải đã trả hết và không hiển thị số tiền giả.'
                    : `${summary.unpaidBillCount} hóa đơn chưa thanh toán — xem chi tiết ở Tóm tắt đợt nằm viện.`}
                </p>
              </section>

              <section data-testid="record-summary-lis" aria-label="Xét nghiệm trong đợt" className={printSectionClassName(summary.lisReportCount)}>
                <h2 className="text-lg font-semibold text-slate-900">Xét nghiệm trong đợt nằm viện</h2>
                <p className="mt-2 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
                  {summary.lisReportCount === 0
                    ? 'Chưa có báo cáo xét nghiệm trong đợt này — Sett.API trả 0 dòng (“Không tìm thấy báo cáo xét nghiệm”), đây là kết quả đúng, không phải lỗi.'
                    : `${summary.lisReportCount} báo cáo xét nghiệm trong đợt — xem chi tiết ở Tóm tắt đợt nằm viện.`}
                </p>
              </section>

              <p className="text-xs text-slate-500">
                Giới hạn thật: đây là tóm tắt hành chính + viện phí — chỉ thông tin định danh, ngày/giờ đăng ký, khoa,
                bác sĩ, số thứ tự, phí khám đã trả, ngày nhập/ra viện, số ngày nằm, khu/giường và trạng thái nợ/xét
                nghiệm. Không có chẩn đoán, dị ứng, tiêm chủng hay thuốc đang dùng nên KHÔNG phải tóm tắt y khoa
                (Health Summary chuẩn). Giá trị thô từ Sett.API giữ nguyên, không tự dịch.
              </p>
            </>
          )}
          <PrintFooter />
        </div>
      ) : null}
    </div>
  );
}
