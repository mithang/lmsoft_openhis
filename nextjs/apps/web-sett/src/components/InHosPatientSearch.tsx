'use client';

import { useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { formatDateTimeVi } from '@/lib/money';

/**
 * Tra cứu bệnh nhân nội trú — dữ liệu THẬT qua BFF /api/sett/in-hos-patients
 * (Sett.API 7002 InHosPatientQuery, không cần JWT).
 * Đúng tên field gốc .NET (ParaData): kh / zjh / xm / zyh.
 */
interface InHosRow {
  zyh?: string | null;
  xm?: string | null;
  kh?: string | null;
  bqmc?: string | null;
  cw?: string | null;
  ryrq?: string | null;
  zyts?: number | null;
}

export function InHosPatientSearch() {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<InHosRow[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ kh: '', zjh: '', xm: '', zyh: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNote(null);
    setRows(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/sett/in-hos-patients?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; note?: string; data?: InHosRow[] };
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

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          {(
            [
              ['kh', 'Số thẻ (kh)'],
              ['zjh', 'Số giấy tờ (zjh)'],
              ['xm', 'Họ tên (xm)'],
              ['zyh', 'Số nội trú (zyh)'],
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
          <AppButton type="submit" disabled={loading}>{loading ? 'Đang tra cứu...' : 'Tra cứu bệnh nhân nội trú'}</AppButton>
        </div>
      </form>
      {error ? (
        <div data-testid="inhos-search-result" className="mt-4">
          <BlockedPanel kind="BLOCKED-NO-API" title="Chưa tải được dữ liệu" endpoint="Sett.API 7002 — POST api/PatientAnon/InHosPatientQuery" unlock="Kiểm tra Sett.API 7002 đang chạy.">
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}
      {rows ? (
        <div data-testid="inhos-search-result" className="mt-4">
          <div className="overflow-x-auto">
            <AppTable
              caption="Danh sách bệnh nhân nội trú"
              columns={[
                { key: 'zyh', header: 'Số nội trú (zyh)', render: (r) => r.zyh ?? '—' },
                { key: 'xm', header: 'Họ tên (xm)', render: (r) => r.xm ?? '—' },
                { key: 'kh', header: 'Số thẻ (kh)', render: (r) => r.kh ?? '—' },
                { key: 'bqmc', header: 'Khu (bqmc)', render: (r) => r.bqmc ?? '—' },
                { key: 'cw', header: 'Giường (cw)', render: (r) => r.cw ?? '—' },
                { key: 'ryrq', header: 'Ngày vào viện (ryrq)', render: (r) => formatDateTimeVi(r.ryrq) },
                { key: 'zyts', header: 'Số ngày nằm viện (zyts)', render: (r) => (r.zyts ?? '—').toString() },
              ]}
              rows={rows}
              emptyTitle="Không có bệnh nhân nội trú khớp điều kiện"
              emptyDescription={note ?? 'Danh sách rỗng là kết quả đúng khi không có bản ghi khớp — không phải lỗi.'}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
