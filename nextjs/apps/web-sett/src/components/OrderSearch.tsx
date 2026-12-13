'use client';

import { useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { formatVND } from '@/lib/money';

/**
 * Tra cứu đơn hàng — dữ liệu THẬT qua BFF /api/sett/orders
 * (Sett.API 7002 OrderQuery, không cần JWT). Đúng tên field gốc .NET
 * (ParaData): OrderNo / CardNo / VisitNo — cần ít nhất 1 khóa.
 * Demo chưa có đơn hàng nào: không có đơn khớp là kết quả đúng (40004).
 */
export function OrderSearch() {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ orderNo: '', cardNo: '', visitNo: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNote(null);
    setRows(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/sett/orders?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; note?: string; data?: Record<string, unknown>[] };
      if (!json.ok || !json.data) {
        setError(json.error ?? 'Không tải được dữ liệu');
        return;
      }
      setRows(json.data);
      setNote(json.note ?? null);
    } catch {
      setError('Không kết nối được máy chủ BFF, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  }

  const val = (r: Record<string, unknown>, key: string): string => {
    const v = r[key];
    if (v === null || v === undefined) return '—';
    if (typeof v === 'number') return formatVND(v);
    return String(v);
  };

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">Cần ít nhất một khóa tra cứu (đúng yêu cầu gốc của OrderQuery).</p>
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              ['orderNo', 'Số đơn hàng (OrderNo)'],
              ['cardNo', 'Số thẻ (CardNo)'],
              ['visitNo', 'Số khám bệnh (VisitNo)'],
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
          <AppButton type="submit" disabled={loading}>{loading ? 'Đang tra cứu...' : 'Tra cứu đơn hàng'}</AppButton>
        </div>
      </form>
      {error ? (
        <div data-testid="order-search-result" className="mt-4">
          <BlockedPanel kind="BLOCKED-NO-API" title="Chưa tải được dữ liệu" endpoint="Sett.API 7002 — POST api/OrderCenter/OrderQuery" unlock="Kiểm tra Sett.API 7002 đang chạy; cần ít nhất một khóa tra cứu.">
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
                { key: 'OrderNo', header: 'Số đơn (OrderNo)', render: (r) => val(r, 'OrderNo') },
                { key: 'CardNo', header: 'Số thẻ (CardNo)', render: (r) => val(r, 'CardNo') },
                { key: 'VisitNo', header: 'Số khám (VisitNo)', render: (r) => val(r, 'VisitNo') },
                { key: 'OrderStu', header: 'Trạng thái (OrderStu)', render: (r) => val(r, 'OrderStu') },
                { key: 'TotalAmount', header: 'Tổng tiền (TotalAmount)', render: (r) => val(r, 'TotalAmount') },
              ]}
              rows={rows}
              emptyTitle="Không tìm thấy đơn hàng"
              emptyDescription={note ?? 'Demo chưa có đơn hàng nào — không có đơn khớp là kết quả đúng, không phải lỗi.'}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
