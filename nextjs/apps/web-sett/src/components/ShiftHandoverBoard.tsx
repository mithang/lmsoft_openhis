'use client';

import { bffErrorText, bffNoteText, bffObjectRows } from '@/lib/bff-envelope';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';
import { formatDateVi, type BookingRow } from '@/lib/booking-esb';
import { formatBookingMoney, formatCountValue } from '@/lib/booking-esb';
import { formatDischargeDate, hasDischargeSummaryKey, inHosSummaryUrl } from '@/lib/in-hos-list';
import { partitionInHosByDischarge, todayStrVn } from '@/lib/shift-handover';
import type { DischargeEntry } from '@/lib/discharge-list';
import type { Row } from '@/lib/patient-lookup';

/** Đọc field của 1 dòng Y009 không phân biệt hoa/thường (Sett.API trả key lẫn lộn). */
function cell(row: BookingRow, name: string): unknown {
  // dot-1810: ban cell local cuoi chua guard nhu lib field/cell (dot-1611)
  // — entry null/mang runtime crash Object.keys khi render bang.
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
  const key = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? row[key] : undefined;
}

function textCell(row: BookingRow, name: string): string {
  const v = cell(row, name);
  if (typeof v === 'string' && v.trim()) return v.trim();
  // dot-1575: Infinity/NaN không phải mã/tên thật -> '—'.
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '—';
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

function blockedById(id: string) {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

/**
 * Bảng tin ca trực / bàn giao ca (chỉ đọc) — tính năng #74, cấu trúc
 * I-PASS, chỉ hiện phần dữ liệu đã có:
 * - I — Giới thiệu ca trực: lịch trực hôm nay (Y009, BFF đã wire).
 * - S — Tình huống an toàn: thông báo hệ thống — DỪNG, rỗng thật, không
 *   gọi BFF nào; link sang /thong-bao (trang tĩnh #32, tin mẫu).
 * - P — Bệnh nhân: BN nội trú tách "đang nằm" / "đã ra viện" theo cyrq.
 * - S — Tóm tắt & khuyến nghị: panel chặn thật (viết bàn giao là ghi —
 *   chờ quyết #1; không AI tóm tắt). Mục A — Đánh giá không có nguồn dữ
 *   liệu (không endpoint đánh giá) nên không render thành dữ liệu, chỉ
 *   ghi rõ ở cuối trang.
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện): demo lịch trực hôm nay RỖNG
 * THẬT (206 lịch trực toàn 10–11/2024, đã qua); demo 0 BN đang nằm, 1 BN
 * đã ra viện (zyh 01000); phiên đăng nhập hiện tại không chứa thông tin
 * khoa của tài khoản (CheckPwd session không có dept) nên chưa lọc được
 * "khoa mình" — hiện toàn bộ BN nội trú kèm tên khoa, không giả vờ đã
 * lọc theo khoa. Tên BN tiếng Trung giữ nguyên + nhãn "tên gốc".
 */
export function ShiftHandoverBoard() {
  const today = todayStrVn();
  const [scheduleRows, setScheduleRows] = useState<BookingRow[] | null>(null);
  const [scheduleNote, setScheduleNote] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [inHos, setInHos] = useState<DischargeEntry[] | null>(null);
  const [discharged, setDischarged] = useState<DischargeEntry[] | null>(null);
  const [inHosError, setInHosError] = useState<string | null>(null);
  const [inHosLoading, setInHosLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const seqRef = useRef(0); // dot-1675: Làm mới chồng load 2 pha, bản cũ không ghi đè
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setScheduleLoading(true);
    setInHosLoading(true);
    setScheduleError(null);
    setInHosError(null);
    try {
      const res = await fetch(`/api/sett/booking-schedule?ksrq=${today}&jsrq=${today}`);
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setScheduleError(bffErrorText(json?.error, 'Không tải được lịch trực hôm nay.'));
        setScheduleRows(null);
      } else {
        setScheduleRows(bffObjectRows<BookingRow>(json.data));
        setScheduleNote(bffNoteText(json?.note));
      }
    } catch {
      if (seq !== seqRef.current) return;
      setScheduleError('Không kết nối được máy chủ, vui lòng thử lại.');
      setScheduleRows(null);
    } finally {
      if (seq === seqRef.current) setScheduleLoading(false);
    }
    if (seq !== seqRef.current) return;
    try {
      const res = await fetch('/api/sett/in-hos-patients');
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setInHosError(bffErrorText(json?.error, 'Không tải được danh sách nội trú.'));
        setInHos(null);
        setDischarged(null);
      } else {
        const part = partitionInHosByDischarge(bffObjectRows<Row>(json.data));
        setInHos(part.inHos);
        setDischarged(part.discharged);
      }
    } catch {
      if (seq !== seqRef.current) return;
      setInHosError('Không kết nối được máy chủ, vui lòng thử lại.');
      setInHos(null);
      setDischarged(null);
    } finally {
      if (seq === seqRef.current) {
        setInHosLoading(false);
        setLastRefresh(new Date());
      }
    }
  }, [today]);

  useEffect(() => {
    void load();
  }, [load]);

  const handoverWriteBlock = blockedById('sett-handover-write');

  return (
    <div data-testid="shift-handover-board" className="mt-4 flex flex-col gap-6">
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
          Bảng tin chỉ đọc — không nhập bàn giao, không nhắn tin, không AI tóm tắt (xem chặn thật ở cuối trang).
        </p>
      </div>

      {/* I — Giới thiệu ca trực: lịch trực hôm nay (Y009). */}
      <section aria-label="Lịch trực hôm nay" data-testid="handover-schedule" className="min-w-0">
        <h2 className="text-lg font-semibold text-slate-900">I — Giới thiệu ca trực: Lịch trực hôm nay</h2>
        <p className="mt-1 text-sm text-slate-600">
          Lịch trực bác sĩ ngày hôm nay ({formatDateVi(today)}) qua BookingESB Y009 (chỉ đọc) — ngày trực, bác sĩ,
          khoa, hạng mục khám, buổi trực, phí khám, số khám tối đa / đã đặt.
        </p>
        {scheduleLoading ? (
          <p role="status" className="mt-4 text-sm text-slate-600">
            Đang tải lịch trực hôm nay qua Sett.API…
          </p>
        ) : null}
        {!scheduleLoading && scheduleError ? (
          <div className="mt-4">
            <BlockedPanel
              kind="BLOCKED-NO-API"
              title="Chưa tải được lịch trực hôm nay"
              endpoint="Sett.API — lịch trực từ hệ thống gốc"
              unlock="Kiểm tra Sett.API đang chạy."
            >
              <p className="mt-2 text-sm text-slate-600">{scheduleError}</p>
            </BlockedPanel>
          </div>
        ) : null}
        {!scheduleLoading && !scheduleError && scheduleRows !== null ? (
          <div className="mt-4">
            <p className="text-sm text-slate-600">
              Lịch trực ngày {formatDateVi(today)} —{' '}
              <strong className="text-slate-900">
                {scheduleRows.length === 0 ? 'không có lịch trực nào' : `tìm thấy ${scheduleRows.length} lịch trực`}
              </strong>
              .
            </p>
            <div className="mt-2 overflow-x-auto rounded-md border border-slate-200 bg-white">
              <AppTable
                caption="Lịch trực hôm nay"
                columns={[
                  {
                    key: 'OutDate',
                    header: 'Ngày trực',
                    render: (r: BookingRow) => formatDateVi(typeof cell(r, 'OutDate') === 'string' ? (cell(r, 'OutDate') as string) : null),
                  },
                  { key: 'ysxm', header: 'Bác sĩ', render: (r: BookingRow) => textCell(r, 'ysxm') },
                  { key: 'czksmc', header: 'Khoa', render: (r: BookingRow) => textCell(r, 'czksmc') },
                  { key: 'ghxmmc', header: 'Hạng mục khám', render: (r: BookingRow) => textCell(r, 'ghxmmc') },
                  { key: 'Period', header: 'Buổi trực', render: (r: BookingRow) => periodCell(r) },
                  { key: 'RegFee', header: 'Phí khám', render: (r: BookingRow) => formatBookingMoney(cell(r, 'RegFee')) },
                  { key: 'TotalNum', header: 'Số khám tối đa', render: (r: BookingRow) => formatCountValue(cell(r, 'TotalNum')) },
                  { key: 'YYNum', header: 'Đã đặt hẹn', render: (r: BookingRow) => formatCountValue(cell(r, 'YYNum')) },
                ]}
                rows={scheduleRows}
                emptyTitle="Không có lịch trực hôm nay"
                emptyDescription={
                  scheduleNote ??
                  'Không có lịch trực nào từ hôm nay trở đi — kết quả đúng, không phải lỗi. Dữ liệu mẫu hiện chỉ có 206 lịch trực toàn tháng 10–11/2024 (đã qua).'
                }
              />
            </div>
            {scheduleRows.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">
                {scheduleNote ? `Sett.API: ${scheduleNote}. ` : ''}
                Không có lịch trực từ hôm nay trở đi; 206 lịch trực mẫu toàn tháng 10–11/2024, đã qua — code gốc
                Sett.API chỉ trả lịch có ngày trực từ hôm nay trở đi nên các lịch 2024 không bao giờ hiện ở đây. Khi
                bệnh viện có lịch trực tương lai, bảng trên sẽ liệt kê kèm phí khám và số lượng đã đặt.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* S — Tình huống an toàn: thông báo hệ thống (DỪNG — không gọi BFF nào). */}
      <section aria-label="Thông báo hệ thống" data-testid="handover-notices" className="min-w-0">
        <h2 className="text-lg font-semibold text-slate-900">S — Tình huống an toàn: Thông báo hệ thống</h2>
        <p className="mt-1 text-sm text-slate-600">
          Thông báo hệ thống phục vụ bàn giao ca — nguồn dữ liệu thông báo đã DỪNG (quyết giữ nguyên), mục
          này không gọi máy chủ nào và không bịa tin.
        </p>
        <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
          <p className="font-semibold text-slate-900">Chưa có thông báo hệ thống nào</p>
          <p className="mt-1 text-sm text-slate-600">
            Bảng tin Msg_NoticeQueue trên mẫu đang trống (0 dòng — đã kiểm tra trực tiếp Sett.API 7002 + BaseAPI 8016,
            đều không trả bản ghi nào) nên mục này rỗng thật, không phải lỗi kết nối. Xem thêm trang{' '}
            <Link prefetch={false} href="/thong-bao" className="font-semibold text-teal-800 underline">
              Thông báo bệnh viện
            </Link>{' '}
            cho thông báo tĩnh của bệnh viện — trang đó là tin mẫu, không phải dữ liệu thật.
          </p>
        </div>
      </section>

      {/* P — Bệnh nhân: BN nội trú, tách đang nằm / đã ra viện theo cyrq. */}
      <section aria-label="Bệnh nhân nội trú" data-testid="handover-patients" className="min-w-0">
        <h2 className="text-lg font-semibold text-slate-900">P — Bệnh nhân: Bệnh nhân nội trú</h2>
        <p className="mt-1 text-sm text-slate-600">
          Bệnh nhân nội trú theo khu/buồng — tách &ldquo;đang nằm&rdquo; (chưa có ngày ra viện) và &ldquo;đã ra viện
          gần đây&rdquo; (đã có ngày ra viện) từ chính dữ liệu Sett.API trả về. Phiên đăng nhập hiện tại không chứa
          thông tin khoa của tài khoản (phiên đăng nhập không có khoa) nên chưa lọc được &ldquo;khoa mình&rdquo; —
          trang hiện toàn bộ bệnh nhân nội trú kèm tên khoa, không giả vờ đã lọc theo khoa.
        </p>
        {inHosLoading ? (
          <p role="status" className="mt-4 text-sm text-slate-600">
            Đang tải danh sách nội trú qua Sett.API…
          </p>
        ) : null}
        {!inHosLoading && inHosError ? (
          <div className="mt-4">
            <BlockedPanel
              kind="BLOCKED-NO-API"
              title="Chưa tải được danh sách nội trú"
              endpoint="Sett.API — bệnh nhân nội trú từ hệ thống gốc"
              unlock="Kiểm tra Sett.API đang chạy."
            >
              <p className="mt-2 text-sm text-slate-600">{inHosError}</p>
            </BlockedPanel>
          </div>
        ) : null}
        {!inHosLoading && !inHosError && inHos !== null && discharged !== null ? (
          <div className="mt-4 flex flex-col gap-6">
            <div data-testid="handover-in">
              <h3 className="text-base font-semibold text-slate-900">Đang nằm ({inHos.length})</h3>
              {inHos.length === 0 ? (
                <p className="mt-2 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
                  Mẫu không còn bệnh nhân nào đang nằm — cả {discharged.length} bệnh nhân nội trú trong dữ liệu đều
                  đã có ngày ra viện nên nhóm này rỗng thật, không phải lỗi kết nối.
                </p>
              ) : (
                <InHosTable entries={inHos} />
              )}
            </div>
            <div data-testid="handover-discharged">
              <h3 className="text-base font-semibold text-slate-900">Đã ra viện gần đây ({discharged.length})</h3>
              {discharged.length === 0 ? (
                <p className="mt-2 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
                  Chưa có bệnh nhân nào đã ra viện trong dữ liệu — danh sách nội trú hiện không có dòng nào có ngày
                  ra viện. Đây là trạng thái rỗng thật, không phải lỗi kết nối.
                </p>
              ) : (
                <InHosTable entries={discharged} />
              )}
            </div>
            <p className="text-sm text-slate-600">
              Tổng {inHos.length + discharged.length} bệnh nhân nội trú trong dữ liệu, {inHos.length} đang nằm,{' '}
              {discharged.length} đã ra viện. Tên bệnh nhân mẫu còn tiếng Trung — hiển thị thô, ghi rõ chưa dịch;
              số ngày nằm và ngày ra viện là dữ liệu thật từ Sett.API. Bấm tên một bệnh nhân để xem tóm tắt
              đợt nằm viện của bệnh nhân đó.
            </p>
          </div>
        ) : null}
      </section>

      {/* S — Tóm tắt & khuyến nghị: phần KHÔNG làm (ghi + AI). */}
      <section aria-label="Tóm tắt và khuyến nghị bàn giao" data-testid="handover-blocked" className="min-w-0">
        <h2 className="text-lg font-semibold text-slate-900">S — Tóm tắt &amp; khuyến nghị: phần chưa làm</h2>
        <p className="mt-1 text-sm text-slate-600">
          Trang này chỉ đọc dữ liệu bàn giao ca. Viết bàn giao và nhắn tin bàn giao là hành động ghi — chưa mở. Mục
          A — Đánh giá trong cấu trúc I-PASS không có nguồn dữ liệu (không điểm cuối đánh giá) nên không hiển thị thành
          dữ liệu, chỉ ghi rõ ở đây. Không có AI tóm tắt ca trực.
        </p>
        {handoverWriteBlock ? (
          <BlockedPanel
            kind={handoverWriteBlock.kind}
            title={handoverWriteBlock.name}
            endpoint={handoverWriteBlock.endpoint}
            unlock={handoverWriteBlock.unlock}
          />
        ) : null}
      </section>
    </div>
  );
}

function InHosTable({ entries }: { entries: DischargeEntry[] }) {
  return (
    <div className="mt-2 overflow-x-auto rounded-md border border-slate-200 bg-white">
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
          {entries.map((e, i) => (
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
                <div className="text-xs text-slate-500">
                  tên gốc — chưa dịch
                  {e.zybz === '3' ? ' · Đã xuất viện (mã 3)' : ''}
                </div>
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
  );
}
