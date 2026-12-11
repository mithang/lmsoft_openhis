'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

/**
 * Tra cứu lượt khám — form lọc thật (đúng tên field gốc .NET). Submit gọi BFF /api/cis/encounter;
 * backend đang BLOCKED nên kết quả là trạng thái chặn thật, bảng giữ trống có lý do.
 */
export function EncounterSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);
  const [filters, setFilters] = useState({jzId: '', mzh: '', xm: ''});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/cis/encounter?${qs.toString()}`);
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
            Mã lượt khám (jzId)
            <input
              value={filters.jzId}
              onChange={(e) => setFilters({ ...filters, jzId: e.target.value })}
              placeholder="Mã lượt khám (jzId)"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Số khám bệnh (mzh)
            <input
              value={filters.mzh}
              onChange={(e) => setFilters({ ...filters, mzh: e.target.value })}
              placeholder="Số khám bệnh (mzh)"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Họ tên bệnh nhân (xm)
            <input
              value={filters.xm}
              onChange={(e) => setFilters({ ...filters, xm: e.target.value })}
              placeholder="Họ tên bệnh nhân (xm)"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" disabled={loading}>{loading ? 'Đang tra cứu...' : 'Tra cứu'}</AppButton>
        </div>
      </form>
      {result ? (
        <div data-testid="encounter-search-result" className="mt-4">
          {result.ok ? (
            <p className="text-sm text-slate-600">Đã tải dữ liệu.</p>
          ) : (
            <BlockedPanel
              kind="BLOCKED-NO-API"
              title="Chưa tải được dữ liệu"
              endpoint={result.endpoint ?? ''}
              unlock={result.unlock ?? ''}
            >
              <p className="mt-2 text-sm text-slate-600">{result.error ?? ''}{result.detail ? ` — ${result.detail}` : ''}</p>
            </BlockedPanel>
          )}
        </div>
      ) : null}
    </div>
  );
}
