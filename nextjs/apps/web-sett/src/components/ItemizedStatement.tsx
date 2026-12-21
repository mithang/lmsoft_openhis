'use client';

import { bffErrorText, bffNoteText, bffObjectRows } from '@/lib/bff-envelope';
import { fieldLabel } from '@his-next/i18n';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { printSectionClassName } from '@/lib/print';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';
import {
  columnsOf,
  formatStatementValue,
  orderNoOf,
  type StatementRow,
} from '@/lib/itemized-statement';
import {
  formatBookingMoney,
  formatCountValue,
  presIdOf,
  unpaidTotal,
  type BookingRow,
} from '@/lib/booking-esb';

function blockedById(id: string) {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

/**
 * Sao kê chi tiết viện phí (itemized statement) — tính năng #9, nghiên cứu
 * 2026-12-12 §3 #9. Pattern: Phoenix Children's Patient Portal > Billing >
 * Itemized Statements; UR Medicine statement theo ngày/dịch vụ; LifeStance
 * statement từng dòng phí + breakdown số dư — chỉ học pattern/flow, không
 * copy thiết kế.
 *
 * Dữ liệu THẬT qua CHỈ 2 BFF đã wire (Sett.API 7002, không cần JWT):
 * /api/sett/orders (OrderQuery: ngày, mã đơn, từng dòng phí) + bấm 1 đơn ->
 * /api/sett/order-detail (OrderDetailQuery: chi tiết từng dòng phí của đơn
 * đó). Không BFF mới, không endpoint mới, không endpoint ghi.
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện): demo chưa có đơn hàng nào (probe
 * 2026-12-12: VisitNo/CardNo đều 40004) nên bảng sao kê trên demo RỖNG
 * THẬT — hiển thị đúng trạng thái rỗng + giải thích, không bịa đơn mẫu,
 * không mock dữ liệu production. Schema passthrough nên bảng render
 * key/value ĐỘNG (như dot-6): không hardcode tên cột tiền — tổng tiền và
 * trạng thái đã/chưa trả chỉ hiện khi có dữ liệu thật (nằm trong chính các
 * cột Sett.API trả về). KHÔNG có nút "Thanh toán" (sett-write bị chặn #1);
 * lịch sử đã thu tiền không có endpoint đọc nên không hiển thị.
 *
 * In/tải hồ sơ (tính năng #18, dot-16): nút "In / Lưu PDF" dùng chung
 * (components/PrintButton.tsx) thay cho nút "In sao kê" window.print() riêng
 * của dot-13 — MỘT nút duy nhất trên trang, chỉ BẬT khi có đơn hàng hoặc
 * chi tiết dòng phí thật; demo 0 đơn nên nút disabled kèm ghi chú; khối rỗng
 * ẩn khỏi bản in; disclaimer bản sao hiện dưới nút + ở đầu/cuối bản in.
 */
export function ItemizedStatement({ initialVisitNo = '' }: { initialVisitNo?: string }) {
  const [filters, setFilters] = useState({ orderNo: '', cardNo: '', visitNo: initialVisitNo });
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<StatementRow[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchedKeys, setSearchedKeys] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailRows, setDetailRows] = useState<StatementRow[] | null>(null);
  const [detailNote, setDetailNote] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailOrderNo, setDetailOrderNo] = useState<string | null>(null);

  // Đơn thuốc chưa thanh toán (Y028/Y029, dot-34) — theo số khám bệnh đã
  // tra cứu ở form trên (visitNo). Chỉ tra khi có visitNo; demo rỗng thật.
  const [unpaidMzh, setUnpaidMzh] = useState<string | null>(null);
  const [unpaidLoading, setUnpaidLoading] = useState(false);
  const [unpaidRows, setUnpaidRows] = useState<BookingRow[] | null>(null);
  const [unpaidNote, setUnpaidNote] = useState<string | null>(null);
  const [unpaidError, setUnpaidError] = useState<string | null>(null);
  const [unpaidDetailLoading, setUnpaidDetailLoading] = useState(false);
  const [unpaidDetailRows, setUnpaidDetailRows] = useState<BookingRow[] | null>(null);
  const [unpaidDetailNote, setUnpaidDetailNote] = useState<string | null>(null);
  const [unpaidDetailError, setUnpaidDetailError] = useState<string | null>(null);
  const [unpaidDetailPresId, setUnpaidDetailPresId] = useState<string | null>(null);
  const seqRef = useRef(0); // dot-1683: tra mới khi chi tiết/chưa-thanh-toán cũ đang chạy -> chi tiết BN/đơn cũ ghi đè sao kê mới

  async function fetchUnpaidDetail(presId: string, forMzh: string) {
    const seq = ++seqRef.current;
    setLoading(false);
    setUnpaidLoading(false);
    setDetailLoading(false);
    setUnpaidDetailLoading(true);
    setUnpaidDetailError(null);
    setUnpaidDetailNote(null);
    setUnpaidDetailRows(null);
    setUnpaidDetailPresId(presId);
    try {
      const qs = new URLSearchParams({ presId, mzh: forMzh });
      const res = await fetch(`/api/sett/bill-items?${qs.toString()}`);
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setUnpaidDetailError(bffErrorText(json?.error, 'Không tải được chi tiết đơn thuốc'));
        return;
      }
      setUnpaidDetailRows(bffObjectRows<BookingRow>(json.data));
      setUnpaidDetailNote(bffNoteText(json?.note));
    } catch {
      if (seq !== seqRef.current) return;
      setUnpaidDetailError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setUnpaidDetailLoading(false);
    }
  }

  async function fetchUnpaid(forMzh: string, seq: number) {
    setUnpaidDetailLoading(false);
    setUnpaidLoading(true);
    setUnpaidError(null);
    setUnpaidNote(null);
    setUnpaidRows(null);
    setUnpaidDetailRows(null);
    setUnpaidDetailNote(null);
    setUnpaidDetailError(null);
    setUnpaidDetailPresId(null);
    setUnpaidMzh(forMzh);
    try {
      const res = await fetch(`/api/sett/bill-unpaid?mzh=${encodeURIComponent(forMzh)}`);
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setUnpaidError(bffErrorText(json?.error, 'Không tải được đơn chưa thanh toán'));
        return;
      }
      setUnpaidRows(bffObjectRows<BookingRow>(json.data));
      setUnpaidNote(bffNoteText(json?.note));
    } catch {
      if (seq !== seqRef.current) return;
      setUnpaidError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setUnpaidLoading(false);
    }
  }

  async function fetchDetail(orderNo: string) {
    const seq = ++seqRef.current;
    setLoading(false);
    setUnpaidLoading(false);
    setUnpaidDetailLoading(false);
    setDetailLoading(true);
    setDetailError(null);
    setDetailNote(null);
    setDetailRows(null);
    setDetailOrderNo(orderNo);
    try {
      const qs = new URLSearchParams({ orderNo });
      const res = await fetch(`/api/sett/order-detail?${qs.toString()}`);
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setDetailError(bffErrorText(json?.error, 'Không tải được chi tiết đơn hàng'));
        return;
      }
      setDetailRows(bffObjectRows<StatementRow>(json.data));
      setDetailNote(bffNoteText(json?.note));
    } catch {
      if (seq !== seqRef.current) return;
      setDetailError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setDetailLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // dot-1819: da loc blank tu truoc nhung gia tri quanh khoang trang
    // van gui/hien searchedKeys nguyen van; trim nhu BFF orders.
    const keys = Object.fromEntries(
      Object.entries(filters)
        .filter(([, v]) => v.trim() !== '')
        .map(([k, v]) => [k, v.trim()] as const),
    );
    if (Object.keys(keys).length === 0) {
      ++seqRef.current; // dot-1692: tra/chi tiết cũ không ghi đè lỗi nhập khóa, loading không kẹt
      setLoading(false);
      setDetailLoading(false);
      setUnpaidLoading(false);
      setUnpaidDetailLoading(false);
      setError('Cần nhập ít nhất một khóa tra cứu: số đơn hàng, số thẻ hoặc số khám bệnh.');
      return;
    }
    const seq = ++seqRef.current;
    setDetailLoading(false);
    setUnpaidLoading(false);
    setUnpaidDetailLoading(false);
    setLoading(true);
    setError(null);
    setNote(null);
    setOrders(null);
    setDetailRows(null);
    setDetailNote(null);
    setDetailError(null);
    setDetailOrderNo(null);
    setSearchedKeys(null);
    setUnpaidRows(null);
    setUnpaidNote(null);
    setUnpaidError(null);
    setUnpaidDetailRows(null);
    setUnpaidDetailNote(null);
    setUnpaidDetailError(null);
    setUnpaidDetailPresId(null);
    setUnpaidMzh(null);
    try {
      const qs = new URLSearchParams(keys);
      const res = await fetch(`/api/sett/orders?${qs.toString()}`);
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setError(bffErrorText(json?.error, 'Không tải được dữ liệu'));
        return;
      }
      setOrders(bffObjectRows<StatementRow>(json.data));
      setNote(bffNoteText(json?.note));
      setSearchedKeys(
        Object.entries(keys)
          .map(([k, v]) => `${k}=${v}`)
          .join(', '),
      );
      // Mục bổ sung dot-34: đơn thuốc chưa thanh toán (Y028) theo số khám
      // bệnh vừa tra cứu — chỉ khi tra theo visitNo; demo rỗng thật.
      const visitNo = (keys as Record<string, string>).visitNo;
      if (visitNo && visitNo.trim()) {
        await fetchUnpaid(visitNo.trim(), seq);
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  const writeBlock = blockedById('sett-write');

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">
          Tra cứu sao kê chi tiết viện phí của một bệnh nhân theo 1 trong 3 khóa — số đơn hàng, số thẻ hoặc số khám
          bệnh. Bấm vào một đơn hàng để xem chi tiết từng dòng phí (dịch vụ/thuốc, số lượng, đơn giá, thành tiền) của
          đơn đó. Tổng tiền và trạng thái đã/chưa trả chỉ hiện khi có dữ liệu thật — Sett.API trả đúng field nào thì
          bảng hiện đúng field đó, không đoán trước tên cột tiền.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              ['orderNo', 'Số đơn hàng'],
              ['cardNo', 'Số thẻ'],
              ['visitNo', 'Số khám bệnh'],
            ] as const
          ).map(([name, label]) => (
            <label key={name} className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
              {label}
              <input
                value={filters[name]}
                onChange={(e) => setFilters({ ...filters, [name]: e.target.value })}
                placeholder={label}
                className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
              />
            </label>
          ))}
        </div>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tra cứu…' : 'Tra cứu sao kê'}
          </AppButton>
        </div>
      </form>

      {error ? (
        <div data-testid="itemized-statement-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được dữ liệu"
            endpoint="Sett.API 7002 — API gốc"
            unlock="Kiểm tra Sett.API 7002 đang chạy; cần ít nhất một khóa tra cứu."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tra cứu đơn hàng qua Sett.API…</p> : null}

      {orders && searchedKeys ? (
        <>
          <PrintHeader title="Sao kê chi tiết viện phí" />
          <div data-testid="itemized-statement-result" className={`mt-4 ${printSectionClassName(orders.length)}`}>
            <p className="text-sm text-slate-600">
              Sao kê theo khóa <strong className="text-slate-900">{searchedKeys}</strong> —{' '}
              <strong className="text-slate-900">
                {orders.length === 0 ? 'không có đơn hàng nào' : `tìm thấy ${orders.length} đơn hàng`}
              </strong>
              .
            </p>
            <PrintButton
              hasData={orders.length > 0 || (detailRows?.length ?? 0) > 0}
              loading={loading || detailLoading}
              error={error !== null}
            />
          <div className="mt-2 overflow-x-auto">
            <AppTable
              caption="Bảng sao kê từng đơn hàng"
              columns={[
                ...columnsOf(orders).map((k) => ({
                  key: k,
                  header: fieldLabel(k),
                  render: (r: StatementRow) => formatStatementValue(r[k]),
                })),
                {
                  key: '__detail',
                  header: 'Chi tiết từng dòng phí',
                  render: (r: StatementRow) => {
                    const orderNo = orderNoOf(r);
                    return orderNo ? (
                      <AppButton type="button" disabled={detailLoading} onClick={() => fetchDetail(orderNo)}>
                        Xem chi tiết
                      </AppButton>
                    ) : (
                      '—'
                    );
                  },
                },
              ]}
              rows={orders}
              emptyTitle="Không tìm thấy đơn hàng"
              emptyDescription={
                note ?? 'Mẫu chưa có đơn hàng nào — không có đơn khớp là kết quả đúng, không phải lỗi.'
              }
            />
          </div>
          {orders.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">
              Mẫu chưa có đơn hàng nào nên chưa chứng minh được cột tiền/trạng thái đã trả trên giao diện — các cột
              đó chỉ hiện khi Sett.API trả dòng đơn thật. Kiểm tra lại số đơn / số thẻ / số khám bệnh, hoặc xem{' '}
              <Link prefetch={false} href="/don-hang" className="font-semibold text-teal-800 underline">
                Tra cứu đơn hàng
              </Link>{' '}
              (cùng dữ liệu OrderQuery).
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              Bảng trên hiện đúng các field Sett.API trả về cho mỗi đơn (ngày, mã đơn, từng dòng phí, tổng cộng, trạng
              thái đã/chưa trả nếu có). Bấm “Xem chi tiết” ở một đơn để xem chi tiết từng dòng phí của đơn đó.
            </p>
          )}
          {note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {note}</p> : null}
          </div>
        </>
      ) : null}

      {unpaidMzh ? (
        <div data-testid="itemized-statement-unpaid-result" className="mt-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Đơn thuốc chưa thanh toán — số khám bệnh {unpaidMzh}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Bổ sung (BookingESB Y028/Y029, chỉ đọc): đơn thuốc ngoại trú chưa thu phí của lần khám vừa tra
            cứu — bấm một đơn để xem chi tiết từng hạng mục (mã thuốc, đơn giá, số lượng, thành tiền, đơn vị). Chỉ
            tra cứu, không thanh toán.
          </p>
          {unpaidLoading ? (
            <p role="status" className="mt-2 text-sm text-slate-600">Đang tra cứu đơn chưa thanh toán qua Sett.API…</p>
          ) : null}
          {unpaidError ? (
            <BlockedPanel
              kind="BLOCKED-NO-API"
              title="Chưa tải được đơn chưa thanh toán"
              endpoint="Sett.API 7002 — API gốc"
              unlock="Kiểm tra Sett.API 7002 đang chạy; số khám bệnh phải đúng."
            >
              <p className="mt-2 text-sm text-slate-600">{unpaidError}</p>
            </BlockedPanel>
          ) : null}
          {unpaidRows ? (
            <>
              <p className="mt-2 text-sm text-slate-600">
                {unpaidRows.length === 0 ? (
                  <>Không có đơn thuốc chưa thanh toán nào cho lần khám này.</>
                ) : (
                  <>
                    Tìm thấy <strong className="text-slate-900">{unpaidRows.length} đơn</strong> · tổng tiền chưa
                    thanh toán{' '}
                    <strong className="text-slate-900">{formatBookingMoney(unpaidTotal(unpaidRows))}</strong>.
                  </>
                )}
              </p>
              <div className="mt-2 overflow-x-auto">
                <AppTable
                  caption="Đơn thuốc chưa thanh toán của lần khám"
                  columns={[
                    {
                      key: 'cfh',
                      header: 'Số đơn',
                      render: (r: BookingRow) => formatStatementValue(r.cfh ?? r.CFH),
                    },
                    {
                      key: 'cflxmc',
                      header: 'Loại đơn',
                      render: (r: BookingRow) => formatStatementValue(r.cflxmc ?? r.CFLXMC),
                    },
                    {
                      key: 'zje',
                      header: 'Tổng tiền đơn',
                      render: (r: BookingRow) => formatBookingMoney(r.zje ?? r.ZJE),
                    },
                    {
                      key: 'ksmc',
                      header: 'Khoa',
                      render: (r: BookingRow) => formatStatementValue(r.ksmc ?? r.KSMC),
                    },
                    {
                      key: 'ysmc',
                      header: 'Bác sĩ',
                      render: (r: BookingRow) => formatStatementValue(r.ysmc ?? r.YSMC),
                    },
                    {
                      key: '__detail',
                      header: 'Chi tiết từng hạng mục',
                      render: (r: BookingRow) => {
                        const pid = presIdOf(r);
                        return pid ? (
                          <AppButton
                            type="button"
                            disabled={unpaidDetailLoading}
                            onClick={() => fetchUnpaidDetail(pid, unpaidMzh)}
                          >
                            Xem chi tiết
                          </AppButton>
                        ) : (
                          '—'
                        );
                      },
                    },
                  ]}
                  rows={unpaidRows}
                  emptyTitle="Không có đơn thuốc chưa thanh toán"
                  emptyDescription={
                    unpaidNote ??
                    'Lần khám này không có đơn thuốc nào chưa thu phí — kết quả đúng, không phải lỗi. Mẫu hiện tại: cả 4 đơn thuốc đều đã thu phí nên mục này rỗng thật.'
                  }
                />
              </div>
              {unpaidNote ? <p className="mt-2 text-sm text-slate-600">Sett.API: {unpaidNote}</p> : null}
            </>
          ) : null}
          {unpaidDetailError ? (
            <div data-testid="itemized-statement-unpaid-detail-result" className="mt-4">
              <BlockedPanel
                kind="BLOCKED-NO-API"
                title="Chưa tải được chi tiết đơn thuốc"
                endpoint="Sett.API 7002 — API gốc"
                unlock="Kiểm tra Sett.API 7002 đang chạy; mã đơn phải là mã đơn có trong dữ liệu."
              >
                <p className="mt-2 text-sm text-slate-600">{unpaidDetailError}</p>
              </BlockedPanel>
            </div>
          ) : null}
          {unpaidDetailRows ? (
            <div data-testid="itemized-statement-unpaid-detail-result" className="mt-4">
              <h3 className="text-base font-semibold text-slate-900">
                Chi tiết từng hạng mục{unpaidDetailPresId ? ` — đơn ${unpaidDetailPresId}` : ''}
              </h3>
              {unpaidDetailLoading ? <p role="status" className="mt-2 text-sm text-slate-600">Đang tải chi tiết…</p> : null}
              <div className="mt-2 overflow-x-auto">
                <AppTable
                  caption="Chi tiết từng hạng mục của đơn thuốc chưa thanh toán"
                  columns={[
                    {
                      key: 'yp',
                      header: 'Mã thuốc',
                      render: (r: BookingRow) => formatStatementValue(r.yp ?? r.YP),
                    },
                    {
                      key: 'dj',
                      header: 'Đơn giá',
                      render: (r: BookingRow) => formatBookingMoney(r.dj ?? r.DJ),
                    },
                    {
                      key: 'sl',
                      header: 'Số lượng',
                      render: (r: BookingRow) => formatCountValue(r.sl ?? r.SL),
                    },
                    {
                      key: 'je',
                      header: 'Thành tiền',
                      render: (r: BookingRow) => formatBookingMoney(r.je ?? r.JE),
                    },
                    {
                      key: 'dw',
                      header: 'Đơn vị',
                      render: (r: BookingRow) => formatStatementValue(r.dw ?? r.DW),
                    },
                  ]}
                  rows={unpaidDetailRows}
                  emptyTitle="Không tìm thấy chi tiết đơn thuốc"
                  emptyDescription={unpaidDetailNote ?? 'Đơn này không có hạng mục chi tiết — kết quả đúng, không phải lỗi.'}
                />
              </div>
              {unpaidDetailNote ? <p className="mt-2 text-sm text-slate-600">Sett.API: {unpaidDetailNote}</p> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {detailError ? (
        <div data-testid="itemized-statement-detail-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được chi tiết đơn hàng"
            endpoint="Sett.API 7002 — API gốc"
            unlock="Kiểm tra Sett.API 7002 đang chạy; số đơn phải là số đơn có trong bảng sao kê."
          >
            <p className="mt-2 text-sm text-slate-600">{detailError}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {detailRows ? (
        <div data-testid="itemized-statement-detail-result" className={`mt-4 ${printSectionClassName(detailRows.length)}`}>
          <h2 className="text-lg font-semibold text-slate-900">
            Chi tiết từng dòng phí{detailOrderNo ? ` — đơn ${detailOrderNo}` : ''}
          </h2>
          {detailLoading ? <p role="status" className="mt-2 text-sm text-slate-600">Đang tải chi tiết…</p> : null}
          <div className="mt-2 overflow-x-auto">
            <AppTable
              caption="Chi tiết từng dòng phí của đơn hàng"
              columns={columnsOf(detailRows).map((k) => ({
                key: k,
                header: fieldLabel(k),
                render: (r: StatementRow) => formatStatementValue(r[k]),
              }))}
              rows={detailRows}
              emptyTitle="Không tìm thấy chi tiết đơn hàng"
              emptyDescription={
                detailNote ?? 'Đơn này không có dòng phí chi tiết — kết quả đúng, không phải lỗi.'
              }
            />
          </div>
          {detailNote ? <p className="mt-2 text-sm text-slate-600">Sett.API: {detailNote}</p> : null}
        </div>
      ) : null}

      {orders && searchedKeys ? <PrintFooter /> : null}

      <div className="no-print mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Thanh toán / lịch sử đã thu tiền — trạng thái chặn thật</h2>
        <p className="mt-1 text-sm text-slate-600">
          Trang này chỉ xem sao kê. Thanh toán đơn hàng chưa được mở, và lịch sử đã thu tiền không có điểm cuối đọc nên
          không hiển thị — không có nút giả, không bịa lịch sử thu tiền.
        </p>
        {writeBlock ? (
          <BlockedPanel kind={writeBlock.kind} title={writeBlock.name} endpoint={writeBlock.endpoint} unlock={writeBlock.unlock} />
        ) : null}
        <p className="mt-3 text-sm text-slate-600">
          Xem thêm bệnh nhân này ở{' '}
          <Link prefetch={false} href="/tra-cuu-benh-nhan" className="font-semibold text-teal-800 underline">
            Tra cứu bệnh nhân (tổng hợp)
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
