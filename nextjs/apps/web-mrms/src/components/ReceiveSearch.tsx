'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

/**
 * Tìm hồ sơ chờ ký nhận — form lọc thật (keyword / zyh / type / cyts / blzt /
 * kssj / jssj, đúng tên field gốc .NET Record.PatList). Submit gọi BFF
 * /api/records/receive; dữ liệu ở DB MRMS nội bộ (BLOCKED-NO-API) nên kết quả
 * là trạng thái chặn thật, bảng giữ trống có lý do.
 */
export function ReceiveSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);
  const [filters, setFilters] = useState({ keyword: '', zyh: '', type: '', cyts: '', blzt: '1', kssj: '', jssj: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/records/receive?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string };
      setResult(json);
    } catch {
      setResult({ ok: false, error: 'Không kết nối được máy chủ BFF, vui lòng thử lại' });
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    'min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
  const labelCls = 'flex flex-col gap-1 text-sm font-medium text-slate-800';

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <label className={labelCls}>
            Từ khóa (keyword)
            <input
              value={filters.keyword}
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              placeholder="Tên / số bệnh án / số nhập viện..."
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            Số nhập viện (zyh)
            <input
              value={filters.zyh}
              onChange={(e) => setFilters({ ...filters, zyh: e.target.value })}
              placeholder="Số nhập viện"
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            Loại hồ sơ (type)
            <input
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              placeholder="Loại bệnh án (để trống = tất cả)"
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            Số ngày xuất viện (cyts)
            <input
              value={filters.cyts}
              onChange={(e) => setFilters({ ...filters, cyts: e.target.value })}
              placeholder="vd. 7"
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            Trạng thái bệnh án (blzt)
            <select value={filters.blzt} onChange={(e) => setFilters({ ...filters, blzt: e.target.value })} className={inputCls}>
              <option value="1">1 — Đã gửi</option>
              <option value="2">2 — Đã trả lại</option>
              <option value="3">3 — Đã ký nhận</option>
              <option value="4">4 — Chưa gửi</option>
            </select>
          </label>
          <label className={labelCls}>
            Từ ngày (kssj)
            <input type="date" value={filters.kssj} onChange={(e) => setFilters({ ...filters, kssj: e.target.value })} className={inputCls} />
          </label>
          <label className={labelCls}>
            Đến ngày (jssj)
            <input type="date" value={filters.jssj} onChange={(e) => setFilters({ ...filters, jssj: e.target.value })} className={inputCls} />
          </label>
        </div>
        <div>
          <AppButton type="submit" loading={loading}>
            Tìm hồ sơ chờ ký nhận
          </AppButton>
        </div>
      </form>

      <div className="mt-4" data-testid="receive-search-result">
        {result && !result.ok ? (
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được danh sách hồ sơ chờ ký nhận"
            endpoint={result.endpoint ?? 'DB MRMS nội bộ (EMRDmnService.GetPagintionList — chỉ MRMS Web 5232 đọc được)'}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{result.detail ?? result.error}</p>
          </BlockedPanel>
        ) : null}
        {!result ? (
          <AppTable
            caption="Danh sách hồ sơ chờ ký nhận"
            columns={[
              { key: 'xm', header: 'Họ tên', render: () => '—' },
              { key: 'zyh', header: 'Số nhập viện', render: () => '—' },
              { key: 'ks', header: 'Khoa', render: () => '—' },
              { key: 'cyrq', header: 'Ngày xuất viện', render: () => '—' },
              { key: 'blzt', header: 'Trạng thái', render: () => '—' },
            ]}
            rows={[]}
            emptyTitle="Chưa có hồ sơ chờ ký nhận để hiển thị"
            emptyDescription="Nhập điều kiện lọc rồi bấm “Tìm hồ sơ chờ ký nhận”. Danh sách thật chỉ tải được khi MRMS Web 5232 chạy lại hoặc MRMS.API có endpoint nhận hồ sơ (BLOCKED-NO-API) — hiện chưa có dòng dữ liệu nào, không phải do bạn lọc sai."
          />
        ) : null}
      </div>
    </div>
  );
}
