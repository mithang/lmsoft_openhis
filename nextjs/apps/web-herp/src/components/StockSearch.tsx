'use client';

import { useRef, useState } from 'react';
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
  const stockSeq = useRef(0);

  // Sửa điều kiện lọc khi đang chờ: kết quả của bộ lọc cũ không được
  // hiện dưới bộ lọc mới; vô hiệu pending + tắt loading ngay (finally
  // của lần cũ bị guard nên không kẹt/không tắt loading lần mới).
  function updateFilter(patch: Partial<typeof filters>) {
    if (loading) {
      stockSeq.current += 1;
      setLoading(false);
    }
    setFilters((f) => ({ ...f, ...patch }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const seq = ++stockSeq.current;
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/herp/stock?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string };
      if (seq !== stockSeq.current) return;
      setResult(json);
    } catch {
      if (seq !== stockSeq.current) return;
      setResult({ ok: false, error: 'Không kết nối được máy chủ, vui lòng thử lại' });
    } finally {
      if (seq === stockSeq.current) setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Kho
            <input
              value={filters.kf}
              onChange={(e) => updateFilter({ kf: e.target.value })}
              placeholder="Mã kho hiện tại"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Mã vật tư
            <input
              value={filters.productCode}
              onChange={(e) => updateFilter({ productCode: e.target.value })}
              placeholder="Mã vật tư cần tra tồn kho"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ ngày
            <input
              type="date"
              value={filters.ksrq}
              onChange={(e) => updateFilter({ ksrq: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Đến ngày
            <input
              type="date"
              value={filters.jsrq}
              onChange={(e) => updateFilter({ jsrq: e.target.value })}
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
            emptyDescription="Nhập điều kiện lọc rồi bấm “Tìm tồn kho”. Danh sách thật chỉ tải được khi hệ thống Herp gốc mở khóa — hiện chưa có dòng dữ liệu nào, không phải do bạn lọc sai."
          />
        ) : null}
      </div>
    </div>
  );
}
