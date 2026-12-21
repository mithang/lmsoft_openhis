'use client';

import { bffErrorText, bffNoteText, bffObjectRows } from '@/lib/bff-envelope';
import { useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { decimalValueOf, formatVND } from '@/lib/money';

/**
 * Tra cứu đơn hàng — dữ liệu THẬT qua BFF /api/sett/orders
 * (Sett.API 7002 OrderQuery, không cần JWT). Đúng tên field gốc .NET
 * (ParaData): OrderNo / CardNo / VisitNo — cần ít nhất 1 khóa.
 * Demo chưa có đơn hàng nào: không có đơn khớp là kết quả đúng (40004).
 */
export function OrderSearch() {
  const [loading, setLoading] = useState(false);
  const seqRef = useRef(0); // dot-1692: Enter khi nút disabled vẫn submit, tra cũ chậm ghi đè tra mới
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ orderNo: '', cardNo: '', visitNo: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setNote(null);
    setRows(null);
    try {
      // dot-1819: khoa toan khoang trang khong gui lam khoa that (BFF
      // orders trim -> 400 can khoa), khoa that trim nhu BFF.
      const qs = new URLSearchParams(
        Object.fromEntries(
          Object.entries(filters)
            .filter(([, v]) => v.trim() !== '')
            .map(([k, v]) => [k, v.trim()] as const),
        ),
      );
      const res = await fetch(`/api/sett/orders?${qs.toString()}`);
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null; // dot-1778 envelope unknown
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setError(bffErrorText(json?.error, 'Không tải được dữ liệu'));
        return;
      }
      setRows(bffObjectRows<Record<string, unknown>>(json.data));
      setNote(bffNoteText(json?.note));
    } catch {
      if (seq === seqRef.current) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  const val = (r: Record<string, unknown>, key: string): string => {
    const v = r[key];
    if (v === null || v === undefined || v === '') return '—';
    // dot-439/dot-1317: chỉ OrderAmt (cột tiền thật của order_info) định dạng tiền (số hoặc chuỗi số);
    // số đơn/khám là mã, trạng thái chưa có nhãn chắc — giữ nguyên.
    // dot-1353: không còn cột 'Số thẻ' (CardNo là định danh nhạy cảm, payload
    // orders đã strip; ô nhập số thẻ vẫn là khóa tra cứu do người dùng tự gõ).
    // dot-1575: Number(v) ép bool/array thành tiền giả (true -> 1 ₫,
    // [] -> 0 ₫, [5] -> 5 ₫) và object/chữ thành "[object Object]"/chuỗi
    // thô ở cột tiền; cột mã object/array/toàn khoảng trắng/Infinity cũng
    // hiện thô. Chỉ số hữu hạn/chuỗi số thật mới là tiền, mã thật giữ thô.
    if (key === 'OrderAmt') {
      const n = decimalValueOf(v); // dot-1664: "0x10"/"1e3" không thành tiền đơn giả
      return n !== null ? formatVND(n) : '—';
    }
    // dot-1920: ma don/kham/trang thai dem quanh trim nhu
    // formatTextValue dot-1909 (OrderAmt tien o tren khong doi).
    if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
    if (typeof v === 'boolean') return v ? 'Có' : 'Không';
    return '—';
  };

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">Cần ít nhất một khóa tra cứu.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              ['orderNo', 'Số đơn hàng'],
              ['cardNo', 'Số thẻ'],
              ['visitNo', 'Số khám bệnh'],
            ] as const
          ).map(([name, label]) => (
            <label key={name} className="flex flex-col gap-1 text-sm font-medium text-slate-800">
              {label}
              <input
                value={filters[name]}
                onChange={(e) => setFilters({ ...filters, [name]: e.target.value })}
                placeholder={label}
                className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
              />
            </label>
          ))}
        </div>
        <div>
          <AppButton type="submit" disabled={loading}>{loading ? 'Đang tra cứu…' : 'Tra cứu đơn hàng'}</AppButton>
        </div>
      </form>
      {error ? (
        <div data-testid="order-search-result" className="mt-4">
          <BlockedPanel kind="BLOCKED-NO-API" title="Chưa tải được dữ liệu" endpoint="Sett.API — API gốc" unlock="Kiểm tra Sett.API đang chạy; cần ít nhất một khóa tra cứu.">
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}
      {rows ? (
        <div data-testid="order-search-result" className="mt-4">
          <div className="overflow-x-auto">
            <AppTable
              caption="Danh sách đơn hàng"
              columns={[
                { key: 'OrderNo', header: 'Số đơn', render: (r) => val(r, 'OrderNo') },
                { key: 'VisitNo', header: 'Số khám', render: (r) => val(r, 'VisitNo') },
                { key: 'OrderStu', header: 'Trạng thái', render: (r) => val(r, 'OrderStu') },
                { key: 'OrderAmt', header: 'Tổng tiền', render: (r) => val(r, 'OrderAmt') },
              ]}
              rows={rows}
              emptyTitle="Không tìm thấy đơn hàng"
              emptyDescription={note ?? 'Mẫu chưa có đơn hàng nào — không có đơn khớp là kết quả đúng, không phải lỗi.'}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
