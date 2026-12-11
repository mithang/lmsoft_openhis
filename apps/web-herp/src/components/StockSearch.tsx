'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

/**
 * Tìm tồn kho vật tư — form lọc thật (kf / productCode / ksrq / jsrq, đúng tên
 * field của StorageController.WarehouseStorageQuery / GetWarehouseStorage).
 * Submit gọi BFF /api/herp/stock; backend đang BLOCKED-NO-API (chỉ Herp Web
 * 5236 đọc được kf_kcxx qua StorageManageDmnService) nên kết quả là trạng
 * thái chặn thật, bảng giữ trống có lý do. Không hiển thị giá trị kho tiếng
 * Trung trong Base DB (K27-D1 — data decision, không tự dịch bừa).
 */
export function StockSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);
  const [filters, setFilters] = useState({ kf: '', productCode: '', ksrq: '', jsrq: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/herp/stock?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string };
      setResult(json);
    } catch {
      setResult({ ok: false, error: 'Không kết nối được máy chủ BFF, vui lòng thử lại' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Kho (kf)
            <input
              value={filters.kf}
              onChange={(e) => setFilters({ ...filters, kf: e.target.value })}
              placeholder="Mã kho hiện tại"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Mã vật tư (productCode)
            <input
              value={filters.productCode}
              onChange={(e) => setFilters({ ...filters, productCode: e.target.value })}
              placeholder="Mã vật tư cần tra tồn kho"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ ngày (ksrq)
            <input
              type="date"
              value={filters.ksrq}
              onChange={(e) => setFilters({ ...filters, ksrq: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Đến ngày (jsrq)
            <input
              type="date"
              value={filters.jsrq}
              onChange={(e) => setFilters({ ...filters, jsrq: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" loading={loading}>
            Tìm tồn kho
          </AppButton>
        </div>
      </form>

      <div className="mt-4" data-testid="stock-search-result">
        {result && !result.ok ? (
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được tồn kho vật tư"
            endpoint={result.endpoint ?? 'StorageController.WarehouseStorageQuery (Herp Web 5236)'}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{result.detail ?? result.error}</p>
          </BlockedPanel>
        ) : null}
        {!result ? (
          <AppTable
            caption="Danh sách tồn kho vật tư"
            columns={[
              { key: 'code', header: 'Mã vật tư', render: () => '—' },
              { key: 'name', header: 'Tên vật tư', render: () => '—' },
              { key: 'batch', header: 'Lô / hạn dùng', render: () => '—' },
              { key: 'qty', header: 'Số lượng tồn', render: () => '—' },
              { key: 'kf', header: 'Kho', render: () => '—' },
            ]}
            rows={[]}
            emptyTitle="Chưa có vật tư để hiển thị"
            emptyDescription="Nhập điều kiện lọc rồi bấm “Tìm tồn kho”. Danh sách thật chỉ tải được khi Herp Web mở khóa (BLOCKED-NO-API) — hiện chưa có dòng dữ liệu nào, không phải do bạn lọc sai."
          />
        ) : null}
      </div>
    </div>
  );
}
