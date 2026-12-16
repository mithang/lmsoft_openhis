'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

/**
 * Tìm trang đầu bệnh án — form lọc thật (ksrq / jsrq / bazt / keyword / sfzh /
 * cykb, đúng tên field gốc .NET MainRecord.GetGridList). Submit gọi BFF
 * /api/records/patients; dữ liệu ở DB MRMS nội bộ (BLOCKED-NO-API) nên kết quả
 * là trạng thái chặn thật, bảng giữ trống có lý do.
 */
export function RecordSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);
  const [filters, setFilters] = useState({ ksrq: '', jsrq: '', bazt: '', keyword: '', sfzh: '', cykb: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/records/patients?${qs.toString()}`);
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
            Từ ngày (ksrq)
            <input type="date" value={filters.ksrq} onChange={(e) => setFilters({ ...filters, ksrq: e.target.value })} className={inputCls} />
          </label>
          <label className={labelCls}>
            Đến ngày (jsrq)
            <input type="date" value={filters.jsrq} onChange={(e) => setFilters({ ...filters, jsrq: e.target.value })} className={inputCls} />
          </label>
          <label className={labelCls}>
            Trạng thái bệnh án (bazt)
            <select value={filters.bazt} onChange={(e) => setFilters({ ...filters, bazt: e.target.value })} className={inputCls}>
              <option value="">Tất cả</option>
              <option value="1">1 — Chờ nhập</option>
              <option value="2">2 — Đã nhập</option>
              <option value="3">3 — Đã lưu trữ</option>
            </select>
          </label>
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
            Số CMND/CCCD (sfzh)
            <input
              value={filters.sfzh}
              onChange={(e) => setFilters({ ...filters, sfzh: e.target.value })}
              placeholder="Số CMND/CCCD của bệnh nhân"
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            Khoa xuất viện (cykb)
            <input
              value={filters.cykb}
              onChange={(e) => setFilters({ ...filters, cykb: e.target.value })}
              placeholder="Mã khoa xuất viện (để trống = tất cả)"
              className={inputCls}
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" loading={loading}>
            Tìm hồ sơ
          </AppButton>
        </div>
      </form>

      <div className="mt-4" data-testid="record-search-result">
        {result && !result.ok ? (
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được danh sách trang đầu bệnh án"
            endpoint={result.endpoint ?? 'DB MRMS nội bộ (MainRecordDmnService.PatMainList — chỉ MRMS Web 5232 đọc được)'}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{result.detail ?? result.error}</p>
          </BlockedPanel>
        ) : null}
        {!result ? (
          <AppTable
            caption="Danh sách trang đầu bệnh án"
            columns={[
              { key: 'bah', header: 'Số bệnh án', render: () => '—' },
              { key: 'xm', header: 'Họ tên', render: () => '—' },
              { key: 'zyh', header: 'Số nhập viện', render: () => '—' },
              { key: 'ks', header: 'Khoa', render: () => '—' },
              { key: 'bazt', header: 'Trạng thái', render: () => '—' },
            ]}
            rows={[]}
            emptyTitle="Chưa có hồ sơ để hiển thị"
            emptyDescription="Nhập điều kiện lọc rồi bấm “Tìm hồ sơ”. Danh sách thật chỉ tải được khi MRMS Web 5232 chạy lại hoặc MRMS.API có endpoint hồ sơ (BLOCKED-NO-API) — hiện chưa có dòng dữ liệu nào, không phải do bạn lọc sai."
          />
        ) : null}
      </div>
    </div>
  );
}
