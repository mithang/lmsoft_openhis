'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatCellValue } from '@his-next/i18n';
import Link from 'next/link';
import { AppButton, AppTable } from '@his-next/ui-web';

type Row = Record<string, unknown>;

function fmt(v: unknown): string {
  return v === null || v === undefined || v === '' ? '—' : String(v);
}

/**
 * Worklist trung tâm QC (MedicalCenter/Index gốc, dot-143): danh sách hồ sơ
 * thật từ /api/qc/patients (MedicalCenterPatInfo), chọn hồ sơ để mở cây văn
 * bản / chẩn đoán / y lệnh / cận lâm sàng / chấm điểm / gửi tin với cùng zyh.
 */
export function PatientSearch() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [filters, setFilters] = useState({ brbz: '1', ksrq: '2024-10-01', jsrq: '2024-12-31', srz: '' });

  const load = useCallback(async (f: typeof filters) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/qc/patients?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; data?: Row[]; error?: string };
      if (!json.ok) throw new Error(json.error ?? 'Không tải được danh sách hồ sơ');
      setRows(json.data ?? []);
      setSelected((json.data ?? [])[0] ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không kết nối được máy chủ BFF, vui lòng thử lại');
      setRows([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load({ brbz: '1', ksrq: '2024-10-01', jsrq: '2024-12-31', srz: '' });
  }, [load]);

  const zyh = selected ? String(selected.Zyh ?? '') : '';

  return (
    <div className="mt-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void load(filters);
        }}
        className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Loại bệnh nhân (brbz)
            <select
              value={filters.brbz}
              onChange={(e) => setFilters({ ...filters, brbz: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            >
              <option value="1">1 — Đang nằm viện</option>
              <option value="2">2 — Xuất viện</option>
              <option value="3">3 — Ngoại trú</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ khóa tìm kiếm (srz)
            <input
              value={filters.srz}
              onChange={(e) => setFilters({ ...filters, srz: e.target.value })}
              placeholder="Tên / số nhập viện / số giường..."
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
            Tìm hồ sơ
          </AppButton>
        </div>
      </form>

      {error ? (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4" data-testid="patient-search-result">
        <AppTable
          caption="Danh sách hồ sơ chờ kiểm soát chất lượng"
          columns={[
            { key: 'name', header: 'Họ tên', render: (r: Row) => fmt(r.Xm) },
            { key: 'zyh', header: 'Số nhập viện', render: (r: Row) => fmt(r.Zyh) },
            { key: 'bed', header: 'Số giường', render: (r: Row) => fmt(r.BedName ?? r.BedCode) },
            { key: 'dept', header: 'Khoa', render: (r: Row) => fmt(r.DeptName) },
            { key: 'ryrq', header: 'Ngày nhập viện', render: (r: Row) => formatCellValue(r.Ryrq ?? '', 'Ryrq') },
            {
              key: 'pick',
              header: 'Chọn',
              render: (r: Row) => (
                <button
                  type="button"
                  onClick={() => setSelected(r)}
                  className="min-h-[44px] rounded-md border border-teal-700 px-3 text-sm font-medium text-teal-800"
                >
                  {selected && String(selected.Zyh) === String(r.Zyh) ? 'Đang chọn' : 'Chọn hồ sơ'}
                </button>
              ),
            },
          ]}
          rows={rows}
          loading={loading}
          getRowKey={(r: Row, i: number) => `${String(r.Zyh ?? i)}`}
          emptyTitle="Không tìm thấy hồ sơ nào"
          emptyDescription="Thử nới khoảng ngày hoặc đổi loại bệnh nhân (brbz). Tổ chức demo hiện có 1 bệnh nhân nội trú trong khoảng mặc định."
        />
      </div>

      {selected && zyh ? (
        <section className="mt-4 rounded-md border border-slate-200 bg-white p-4" aria-label="Hồ sơ đang chọn">
          <h2 className="text-base font-semibold text-slate-900">
            Hồ sơ {fmt(selected.Xm)} — số nhập viện {zyh}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Khoa {fmt(selected.DeptName)} · Giường {fmt(selected.BedName ?? selected.BedCode)} · Bác sĩ{' '}
            {fmt(selected.ZYYS ?? selected.RyysGh)} · Trạng thái bệnh án {fmt(selected.Bazt)}
          </p>
          <nav className="mt-3 flex flex-wrap gap-2" aria-label="Chức năng theo hồ sơ">
            {[
              { href: `/cay-benh-an?zyh=${encodeURIComponent(zyh)}`, label: 'Cây văn bản bệnh án' },
              { href: `/ho-so/xem-truoc?zyh=${encodeURIComponent(zyh)}`, label: 'Xem trước hồ sơ' },
              { href: `/chan-doan?zyh=${encodeURIComponent(zyh)}`, label: 'Chẩn đoán' },
              { href: `/y-lenh?zyh=${encodeURIComponent(zyh)}`, label: 'Y lệnh' },
              { href: `/can-lam-sang?jzh=${encodeURIComponent(zyh)}`, label: 'Cận lâm sàng' },
              { href: `/ho-so/cham-diem?zyh=${encodeURIComponent(zyh)}`, label: 'Chấm điểm QC' },
              {
                href: `/tin-nhan?jzh=${encodeURIComponent(zyh)}&xm=${encodeURIComponent(String(selected.Xm ?? ''))}`,
                label: 'Gửi tin QC',
              },
            ].map((l) => (
              <Link prefetch={false}
                key={l.href}
                href={l.href}
                className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </section>
      ) : null}
    </div>
  );
}
