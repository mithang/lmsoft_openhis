'use client';

import { useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

/**
 * Tra cứu tồn kho thuốc — form lọc thật (ypCode / keyword / fybm, đúng tên
 * field của DrugStorageController.GetYpKcslAndYpdw). Submit gọi BFF
 * /api/pds/inventory; backend đang BLOCKED-NO-API (chỉ PDS Web 5237 đọc
 * thẳng DB PDS; PDS.API Stock.Query cần token Redis) nên kết quả là trạng
 * thái chặn thật, bảng giữ trống có lý do.
 */
export function DrugSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);
  const [filters, setFilters] = useState({ ypCode: '', keyword: '', fybm: '' });
  const seqRef = useRef(0);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // dot-1967: seq guard + snapshot lọc đã nộp (trim) — nộp 2 lần liên
    // tiếp, response cũ không đè kết quả/loading của lần mới.
    const seq = ++seqRef.current;
    const isLatest = () => seq === seqRef.current;
    const submitted = {
      ypCode: filters.ypCode.trim(),
      keyword: filters.keyword.trim(),
      fybm: filters.fybm.trim(),
    };
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(submitted).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/pds/inventory?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string };
      if (!isLatest()) return;
      setResult(json);
    } catch {
      if (!isLatest()) return;
      setResult({ ok: false, error: 'Không kết nối được máy chủ, vui lòng thử lại' });
    } finally {
      if (isLatest()) setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Mã thuốc
            <input
              value={filters.ypCode}
              onChange={(e) => setFilters({ ...filters, ypCode: e.target.value })}
              placeholder="Mã thuốc tra cứu tồn kho"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Mã dược
            <input
              value={filters.fybm}
              onChange={(e) => setFilters({ ...filters, fybm: e.target.value })}
              placeholder="Mã dược / kho thuốc"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ khóa
            <input
              value={filters.keyword}
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              placeholder="Tên thuốc / mã vạch"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" loading={loading}>
            Tra cứu tồn kho
          </AppButton>
        </div>
      </form>

      <div className="mt-4" data-testid="drug-search-result">
        {result && !result.ok ? (
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được tồn kho thuốc"
            endpoint={result.endpoint ?? 'cơ sở dữ liệu PDS nội bộ (chỉ bản gốc đọc được)'}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{result.detail ?? result.error}</p>
          </BlockedPanel>
        ) : null}
        {!result ? (
          <AppTable
            caption="Kết quả tra cứu tồn kho thuốc"
            columns={[
              { key: 'ypCode', header: 'Mã thuốc', render: () => '—' },
              { key: 'ypmc', header: 'Tên thuốc', render: () => '—' },
              { key: 'kcsl', header: 'Số lượng tồn', render: () => '—' },
              { key: 'fybm', header: 'Dược', render: () => '—' },
            ]}
            rows={[]}
            emptyTitle="Chưa có thuốc để hiển thị"
            emptyDescription="Nhập điều kiện lọc rồi bấm “Tra cứu tồn kho”. Số tồn thật chỉ tải được khi hệ thống PDS gốc / API gốc mở khóa — hiện chưa có dòng dữ liệu nào, không phải do bạn lọc sai."
          />
        ) : null}
      </div>
    </div>
  );
}
