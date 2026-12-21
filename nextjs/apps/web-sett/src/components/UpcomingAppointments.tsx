'use client';

import { bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { CsvExportButton } from './CsvExportButton';
import { bookRecordsToSection, buildCsvDocument, csvFileName } from '@/lib/csv-export';
import { printSectionClassName } from '@/lib/print';
import { formatDateTimeVi } from '@/lib/money';
import { dedupeRows, normalizeLookupCode, type Row } from '@/lib/patient-lookup';
import {
  daysUntil,
  partitionAppointments,
  upcomingMissingLabels,
  type UpcomingAppointment,
} from '@/lib/upcoming-appointments';
import {
  distinctMzhs,
  registrationCallsForMzhs,
  timelineRegRecordCalls,
} from '@/lib/visit-timeline';
import {
  formatBookingMoney,
  formatCountValue,
  formatDateVi,
  outDateOf,
  partitionBookRecords,
  todayStr,
  type BookingRow,
} from '@/lib/booking-esb';

function blockedById(id: string) {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

/**
 * Lịch khám sắp tới + nhắc hẹn (chỉ xem) — tính năng #10, nghiên cứu
 * 2026-12-12 §3 #10. Pattern: Elation "Upcoming and past appointments",
 * Zocdoc theo dõi lịch sắp tới + automatic reminders, VNPT Health quản lý
 * lịch hẹn — chỉ học pattern/flow, không copy thiết kế.
 *
 * Dữ liệu THẬT qua CHỈ 1 BFF đã wire (Sett.API 7002, không cần JWT):
 * registration (OutPatientRegistrationQuery: ksmc/ysxm/queno/mjzbz/ghsj),
 * lọc ghsj tương lai ở phía client (lib/upcoming-appointments.ts), gần
 * nhất lên đầu. 2 pha như /lich-su-kham (dot-10): pha 1 reg-record theo
 * kh/mzh lấy các mzh, pha 2 registration theo từng mzh — vì q=10000 trả
 * 0 dòng (keyword không khớp kh).
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện): demo chỉ có 1 lần đăng ký chờ
 * khám duy nhất (mzh 2410120860003, ghsj 2024-10-12 — ĐÃ QUA) nên danh
 * sách sắp tới trên demo RỖNG THẬT — hiển thị đúng trạng thái rỗng +
 * giải thích vì sao rỗng từ chính kết quả tra cứu, không bịa lịch khám
 * tương lai. Nhắc hẹn tự động SMS/email/push BỊ CHẶN (sett-reminder: không
 * endpoint gửi tin) + hủy/đổi lịch là ghi (sett-register BLOCKED-NO-API)
 * — chỉ panel chặn thật, không nút giả, không nút bấm được mà không làm gì.
 * Giá trị thô Sett.API giữ nguyên (vd mjzbzValue còn chữ Trung), không tự
 * dịch. Đây là view con của #3 (/hang-doi-kham) và #2 (/tra-cuu-benh-nhan):
 * cùng 1 endpoint đăng ký, khác chiều gom (chỉ các lần trong tương lai).
 *
 * BỔ SUNG dot-34 — mục "Lịch hẹn đã đặt — sổ đặt lịch (Y021)": nguồn đúng
 * cho lịch hẹn của bệnh nhân là mz_gh_book qua BookingESB Y021 (CHỈ ĐỌC,
 * user duyệt 2026-12-12 ~17:01 ICT), tra theo số thẻ (kh) lấy từ hồ sơ
 * đăng ký vừa tra (không tra Y021 bằng mzh — Y021 không có filter mzh).
 * Nội dung đăng ký chờ khám ở trên GIỮ NGUYÊN (Y021 không thay thế được
 * nó: demo mz_gh_book 0 dòng nên mục Y021 rỗng thật, còn đăng ký chờ khám
 * vẫn có 1 lần đã qua để đối chiếu).
 */
export function UpcomingAppointments({ initialCode = '' }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [upcoming, setUpcoming] = useState<UpcomingAppointment[] | null>(null);
  const [past, setPast] = useState<UpcomingAppointment[]>([]);
  const [unknown, setUnknown] = useState<UpcomingAppointment[]>([]);
  const [searchedCode, setSearchedCode] = useState<string | null>(null);
  const [foundRegistrations, setFoundRegistrations] = useState(0);
  const [regRecordTotal, setRegRecordTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [bookRecords, setBookRecords] = useState<BookingRow[] | null>(null);
  const [bookNote, setBookNote] = useState<string | null>(null);
  const [bookKh, setBookKh] = useState<string | null>(null);
  const seqRef = useRef(0); // dot-1692: Enter khi nút disabled vẫn submit, 3 pha tra cũ chậm ghi đè lịch BN mới

  // dot-1796: envelope unknown that (ok/note/error runtime la khong con
  // type noi doi boolean/string; consumer guard Array.isArray + bff*Text).
  async function fetchJson(url: string): Promise<{ ok?: unknown; data?: unknown; note?: unknown; error?: unknown }> {
    const res = await fetch(url);
    return (bffObject(await res.json().catch(() => null)) ?? { ok: false }) as { ok?: unknown; data?: unknown; note?: unknown; error?: unknown };
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const c = normalizeLookupCode(code);
    if (!c) {
      ++seqRef.current; // dot-1692: bản tra cũ không ghi đè lỗi validate, loading không kẹt
      setLoading(false);
      setError('Nhập số thẻ hoặc số khám bệnh để xem lịch khám sắp tới.');
      return;
    }
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setUpcoming(null);
    setPast([]);
    setUnknown([]);
    setSearchedCode(null);
    setFoundRegistrations(0);
    setRegRecordTotal(0);
    setNotes([]);
    setBookRecords(null);
    setBookNote(null);
    setBookKh(null);
    try {
      // Pha 1 — hồ sơ đăng ký (kh + mzh), gộp khử trùng, lấy các mzh.
      const phase1 = await Promise.all(
        timelineRegRecordCalls(c).map(async (call) => {
          try {
            const json = await fetchJson(call.url);
            if (json.ok === true && Array.isArray(json.data)) return { rows: bffObjectRows<Row>(json.data), note: bffNoteText(json?.note) };
            return { rows: [] as Row[], note: bffNoteText(json?.note) ?? bffNoteText(json?.error) };
          } catch {
            return { rows: [] as Row[], note: 'Không kết nối được máy chủ cho hồ sơ đăng ký.' };
          }
        }),
      );
      if (seq !== seqRef.current) return;
      const regRecords = dedupeRows(phase1.flatMap((p) => p.rows));
      const collectedNotes = phase1.map((p) => p.note).filter((n): n is string => !!n);
      // Pha 2 — đăng ký chờ khám theo từng mzh riêng (nguồn duy nhất có ghsj/khoa/bác sĩ/số thứ tự).
      const registrations: Row[] = [];
      const regCalls = registrationCallsForMzhs(distinctMzhs(regRecords));
      const phase2 = await Promise.all(
        regCalls.map(async (call) => {
          try {
            const json = await fetchJson(call.url);
            if (json.ok === true && Array.isArray(bffObject(json.data)?.list)) {
              return { rows: bffObjectRows<Row>(bffObject(json.data)?.list), note: bffNoteText(json?.note) };
            }
            return { rows: [] as Row[], note: bffNoteText(json?.note) ?? bffNoteText(json?.error) };
          } catch {
            return { rows: [] as Row[], note: 'Không kết nối được máy chủ cho đăng ký chờ khám.' };
          }
        }),
      );
      if (seq !== seqRef.current) return;
      registrations.push(...phase2.flatMap((p) => p.rows));
      // Bổ sung dot-34 — sổ đặt lịch Y021 theo số thẻ (kh) lấy từ hồ sơ
      // đăng ký vừa tra (Y021 không có filter mzh; không có kh thì dùng mã
      // vừa nhập làm kh). Chạy sau pha 1/2, không chặn kết quả đăng ký.
      const khs = [
        ...new Set(
          regRecords
            .map((r) => (typeof r.kh === 'string' ? r.kh.trim() : ''))
            .filter((k): k is string => k !== ''),
        ),
      ];
      const bookKhValue = khs[0] ?? c;
      let bookRows: BookingRow[] = [];
      let bookNoteText: string | null = null;
      try {
        const bookJson = await fetchJson(`/api/sett/book-record?kh=${encodeURIComponent(bookKhValue)}`);
        if (bookJson.ok === true && Array.isArray(bookJson.data)) {
          // dot-1796: entry null/so/chuoi/mang bo nhu moi section khac —
          // truoc day cast thang lam bookRecords.length/CSV/bang dem dong gia.
          bookRows = bffObjectRows<BookingRow>(bookJson.data);
          bookNoteText = bffNoteText(bookJson.note);
        } else {
          bookNoteText = bffNoteText(bookJson.note) ?? bffNoteText(bookJson.error);
        }
      } catch {
        bookNoteText = 'Không kết nối được máy chủ cho sổ đặt lịch.';
      }
      if (seq !== seqRef.current) return;
      setBookRecords(bookRows);
      setBookNote(bookNoteText);
      setBookKh(bookKhValue);
      const part = partitionAppointments(dedupeRows(registrations), Date.now());
      setNotes(collectedNotes);
      setRegRecordTotal(regRecords.length);
      setFoundRegistrations(dedupeRows(registrations).length);
      setUpcoming(part.upcoming);
      setPast(part.past);
      setUnknown(part.unknown);
      setSearchedCode(c);
    } catch {
      if (seq === seqRef.current) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  const reminderBlock = blockedById('sett-reminder');
  const registerBlock = blockedById('sett-register');
  const nowMs = Date.now();
  const bookPart = bookRecords ? partitionBookRecords(bookRecords, todayStr()) : null;

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">
          Nhập số thẻ hoặc số khám bệnh của một bệnh nhân để xem các lịch khám sắp tới của bệnh nhân đó —
          ngày/giờ, khoa, bác sĩ, số thứ tự, trạng thái — gần nhất lên đầu, để tự kiểm tra thay vì gọi điện hỏi lễ
          tân. Khác với{' '}
          <Link prefetch={false} href="/lich-su-kham" className="font-semibold text-teal-800 underline">
            Lịch sử khám ngoại trú
          </Link>{' '}
          (xem các lần đã khám), trang này chỉ xem các lần khám trong tương lai.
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
            {loading ? 'Đang tra cứu…' : 'Xem lịch khám sắp tới'}
          </AppButton>
        </div>
      </form>

      {error ? (
        <div data-testid="upcoming-appointments-result" className="mt-4">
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

      {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tra cứu qua Sett.API — hồ sơ đăng ký rồi đăng ký chờ khám theo từng mã khám bệnh…</p> : null}

      {upcoming && searchedCode ? (
        <div data-testid="upcoming-appointments-result" className="mt-4">
          <p className="text-sm text-slate-600">
            Lịch khám sắp tới của mã <strong className="text-slate-900">{searchedCode}</strong> —{' '}
            <strong className="text-slate-900">{upcoming.length} lịch khám sắp tới</strong>
            {` (tìm thấy ${foundRegistrations} đăng ký chờ khám, ${regRecordTotal} hồ sơ đăng ký).`}
          </p>

          {upcoming.length === 0 ? (
            <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
              <p className="font-semibold text-slate-900">Không có lịch khám sắp tới</p>
              <p className="mt-1 text-sm text-slate-600">
                {foundRegistrations === 0
                  ? 'Không tìm thấy đăng ký chờ khám nào khớp mã này — kết quả đúng, không phải lỗi. Kiểm tra lại số thẻ hoặc số khám bệnh.'
                  : past.length > 0
                    ? `Tìm thấy ${foundRegistrations} đăng ký chờ khám nhưng tất cả đã qua — lần gần nhất ngày ${formatDateTimeVi(past[0].visitDate)} (số khám bệnh ${past[0].mzh ?? '—'}) nên danh sách sắp tới rỗng thật. Dữ liệu mẫu hiện chỉ có các lần đăng ký từ tháng 10/2024, chưa có lịch khám tương lai.`
                    : 'Tìm thấy đăng ký chờ khám nhưng không xác định được ngày khám (ngày đăng ký không đọc được) nên không xếp được vào lịch sắp tới.'}
                {notes.length > 0 ? ` Sett.API: ${notes.join(' ')}` : ''}
              </p>
              {past.length > 0 ? (
                <p className="mt-2 text-sm text-slate-600">
                  Các lần đăng ký đã qua ({past.length}):{' '}
                  {past.map((p) => `${formatDateTimeVi(p.visitDate)}${p.mzh ? ` (${p.mzh})` : ''}`).join('; ')} — xem
                  lại ở{' '}
                  <Link prefetch={false} href="/lich-su-kham" className="font-semibold text-teal-800 underline">
                    Lịch sử khám ngoại trú
                  </Link>
                  .
                </p>
              ) : null}
              {unknown.length > 0 ? (
                <p className="mt-2 text-sm text-slate-600">
                  {unknown.length} đăng ký không xác định được ngày khám (ngày đăng ký không đọc được) — không đoán
                  tương lai hay quá khứ, cần đối chiếu lại dữ liệu gốc.
                </p>
              ) : null}
              {regRecordTotal > foundRegistrations ? (
                <p className="mt-2 text-sm text-slate-600">
                  Ngoài ra có {regRecordTotal - foundRegistrations} lần khám trong hồ sơ đăng ký không còn trong danh
                  sách chờ khám (đã khám xong hoặc đã hủy) nên không có lịch sắp tới.
                </p>
              ) : null}
            </div>
          ) : (
            <ol className="mt-4 flex flex-col gap-4" aria-label="Danh sách lịch khám sắp tới">
              {upcoming.map((entry, idx) => {
                const missing = upcomingMissingLabels(entry);
                const days = entry.visitMs !== null ? daysUntil(entry.visitMs, nowMs) : null;
                return (
                  <li key={`${entry.mzh ?? entry.visitDate ?? ''}-${idx}`} /* dot-1849: trung mzh that khong trung key (idx truoc chi khi thieu mzh) */ data-testid="upcoming-appointment-item" data-mzh={entry.mzh ?? ''} className="min-w-0">
                    <article className="min-w-0 rounded-md border border-slate-200 bg-white p-4">
                      <header className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
                        <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">
                          {formatDateTimeVi(entry.visitDate)}
                        </h2>
                        <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                          {days === null ? 'Sắp tới' : days === 0 ? 'Trong hôm nay' : `Còn ${days} ngày nữa`}
                        </span>
                      </header>
                      <p className="mt-1 break-words text-sm text-slate-600">
                        {entry.name ?? '—'}
                        {entry.mzh ? ` · Số khám bệnh: ${entry.mzh}` : ''}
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
                          <dt className="font-semibold text-slate-800">Loại đối tượng:</dt>
                          <dd className="min-w-0 break-words text-slate-600">{entry.brxzmc ?? '—'}</dd>
                        </div>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          <dt className="font-semibold text-slate-800">Trạng thái chờ khám:</dt>
                          <dd className="min-w-0 break-words text-slate-600">
                            {entry.jiuzhenbzValue ?? (entry.jiuzhenbz ? `Mã ${entry.jiuzhenbz}` : '—')}
                          </dd>
                        </div>
                      </dl>
                      {missing.length > 0 ? (
                        <p className="mt-3 text-xs text-slate-500">
                          Chưa có ở lịch khám này: {missing.join(', ')} — Sett.API không trả thêm; hiển thị đúng
                          field có được.
                        </p>
                      ) : null}
                      {entry.mzh ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Link prefetch={false}
                            href={`/tra-cuu-benh-nhan?code=${encodeURIComponent(entry.mzh)}`}
                            className="inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 text-sm font-semibold text-white"
                          >
                            Xem chi tiết bệnh nhân này
                          </Link>
                          <Link prefetch={false}
                            href="/lich-su-kham"
                            className="inline-flex min-h-[44px] items-center rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800"
                          >
                            Xem lịch sử khám
                          </Link>
                        </div>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ol>
          )}

          {bookRecords && bookKh && bookPart ? (
            <div data-testid="book-record-result" className="mt-6">
              <PrintHeader title="Lịch hẹn đã đặt — sổ đặt lịch" />
              <h2 className="text-lg font-semibold text-slate-900">Lịch hẹn đã đặt — sổ đặt lịch</h2>
              <p className="mt-1 text-sm text-slate-600">
                Lịch hẹn đã đặt của bệnh nhân từ sổ đặt lịch (mz_gh_book, BookingESB Y021 — chỉ đọc), tra theo số thẻ{' '}
                <strong className="text-slate-900">{bookKh}</strong> —{' '}
                <strong className="text-slate-900">
                  {bookRecords.length === 0
                    ? 'không có lịch hẹn đã đặt nào'
                    : `${bookPart.upcoming.length} lịch hẹn sắp tới / ${bookRecords.length} bản ghi đặt lịch`}
                </strong>
                . Trạng thái yyzt đã là chữ Việt do Sett.API trả về. Đây là nguồn đặt lịch thật (khác với đăng ký chờ
                khám ở trên — hai nguồn giữ riêng, không gộp).
              </p>
              {/* In / Lưu PDF + Xuất CSV — tính năng #42 (dot-37, mẫu #18/#28):
                  chỉ các bản ghi đặt lịch đang hiển thị; rỗng thì nút disabled,
                  không in/xuất khối rỗng. Mẫu rỗng thật (mz_gh_book 0 dòng). */}
              <PrintButton
                hasData={bookRecords.length > 0}
                loading={loading}
                testId="book-record-print-button"
              />
              <CsvExportButton
                csv={buildCsvDocument({
                  source: `Lịch hẹn đã đặt — sổ đặt lịch (/lich-kham-sap-toi) — số thẻ ${bookKh}`,
                  sections: [bookRecordsToSection(bookRecords)],
                })}
                fileName={csvFileName('lich-kham-sap-toi-so-dat-lich')}
                hasData={bookRecords.length > 0}
                loading={loading}
                testId="book-record-csv-button"
              />
              <div className={`mt-2 overflow-x-auto ${printSectionClassName(bookRecords.length)}`}>
                <AppTable
                  caption="Lịch hẹn đã đặt — sổ đặt lịch"
                  columns={[
                    {
                      key: 'OutDate',
                      header: 'Ngày hẹn',
                      render: (r: BookingRow) => formatDateVi(outDateOf(r)),
                    },
                    {
                      key: 'yyzt',
                      header: 'Trạng thái',
                      render: (r: BookingRow) =>
                        typeof r.yyzt === 'string' && r.yyzt.trim() ? r.yyzt.trim() : '—',
                    },
                    {
                      key: 'ks',
                      header: 'Khoa',
                      render: (r: BookingRow) => (typeof r.ks === 'string' && r.ks.trim() ? r.ks.trim() : '—'),
                    },
                    {
                      key: 'ys',
                      header: 'Bác sĩ',
                      render: (r: BookingRow) => (typeof r.ys === 'string' && r.ys.trim() ? r.ys.trim() : '—'),
                    },
                    {
                      key: 'QueueNo',
                      header: 'Số thứ tự',
                      // dot-1526: QueueNo short/int gốc, rỗng/NaN/object -> '—', giữ 0 thật.
                      render: (r: BookingRow) => formatCountValue(r.QueueNo),
                    },
                    {
                      key: 'RegFee',
                      header: 'Phí khám',
                      render: (r: BookingRow) => formatBookingMoney(r.RegFee),
                    },
                    {
                      key: 'PayFee',
                      header: 'Đã trả',
                      render: (r: BookingRow) => formatBookingMoney(r.PayFee),
                    },
                    {
                      key: 'mzh',
                      header: 'Số khám bệnh',
                      render: (r: BookingRow) =>
                        typeof r.mzh === 'string' && r.mzh.trim() ? r.mzh.trim() : '—',
                    },
                    {
                      key: 'BookId',
                      header: 'Mã đặt lịch',
                      // dot-1575: BookId object/array/bool/Infinity trước đây
                      // String() hiện "[object Object]"/"true"/"Infinity";
                      // mã thật (chuỗi có nội dung/số hữu hạn) giữ nguyên.
                      render: (r: BookingRow) =>
                        typeof r.BookId === 'string' && r.BookId.trim() !== ''
                          ? r.BookId.trim()
                          : typeof r.BookId === 'number' && Number.isFinite(r.BookId)
                            ? String(r.BookId)
                            : '—',
                    },
                  ]}
                  rows={bookRecords}
                  emptyTitle="Không có lịch hẹn đã đặt nào"
                  emptyDescription={
                    bookNote ??
                    'Sổ đặt lịch chưa có bản ghi nào cho số thẻ này — kết quả đúng, không phải lỗi. Dữ liệu mẫu hiện chưa có bản ghi đặt lịch nào (mz_gh_book 0 dòng).'
                  }
                />
              </div>
              {bookRecords.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">
                  {bookNote ? `Sett.API: ${bookNote}. ` : ''}
                  Trên dữ liệu mẫu, sổ đặt lịch (mz_gh_book) chưa có bản ghi nào nên mục này rỗng thật — khi bệnh
                  viện có lịch hẹn đã đặt, bảng trên sẽ liệt kê kèm trạng thái và phí khám.
                </p>
              ) : null}
              <PrintFooter />
            </div>
          ) : null}

          <p className="mt-4 text-xs text-slate-500">
            Giới hạn thật: trang này chỉ xem lịch khám sắp tới từ đăng ký chờ khám (OutPatientRegistrationQuery) —
            ngày/giờ, khoa, bác sĩ, số thứ tự, trạng thái. Giá trị thô từ Sett.API (vd mjzbzValue) giữ nguyên, không
            tự dịch.
          </p>

          <div className="mt-4">
            <h2 className="text-lg font-semibold text-slate-900">Nhắc hẹn / hủy / đổi lịch — trạng thái chặn thật</h2>
            <p className="mt-1 text-sm text-slate-600">
              Xem lịch ở trang này chỉ đọc dữ liệu. Nhắc hẹn tự động và hủy/đổi lịch chưa được mở — không có nút giả,
              không lưu giả, không gửi tin nhắn giả.
            </p>
            {reminderBlock ? (
              <BlockedPanel kind={reminderBlock.kind} title={reminderBlock.name} endpoint={reminderBlock.endpoint} unlock={reminderBlock.unlock} />
            ) : null}
            {registerBlock ? (
              <BlockedPanel kind={registerBlock.kind} title={registerBlock.name} endpoint={registerBlock.endpoint} unlock={registerBlock.unlock} />
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
