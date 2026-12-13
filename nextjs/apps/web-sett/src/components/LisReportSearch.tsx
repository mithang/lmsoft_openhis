'use client';

import { useEffect, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { printSectionClassName } from '@/lib/print';
import { formatCountVi, formatDecimalVi } from '@/lib/money';
import { RecentLookups } from './RecentLookups';
import {
  clearRecentLookups,
  loadRecentLookups,
  nameFromRows,
  recordRecentLookup,
  type RecentLookup,
} from '@/lib/recent-lookups';

type Row = Record<string, unknown>;

/**
 * Tra cứu báo cáo xét nghiệm — dữ liệu THẬT qua BFF /api/sett/lis-report +
 * /api/sett/lis-report-detail (Sett.API 7002 PatientLisReport /
 * PatientLisReportDetail, không cần JWT). Đúng tên field gốc .NET (ParaData):
 * ywlx ("1" ngoại trú / "2" nội trú), mzh, kh, zyh, sqdh.
 *
 * KHÔNG đoán field dòng trả về: Sett.API trả `select *` từ Lis_Report_MZ/ZY
 * (PatientAnonService.cs) — cột thật chỉ biết khi có dòng. Demo KHÔNG có
 * báo cáo xét nghiệm nào (probe 2026-12-12 đều 40004) nên bảng hiển thị đúng
 * key/value Sett.API trả về khi có dòng, và trạng thái rỗng thật khi 0 dòng.
 * Số hiển thị theo vi-VN qua lib/money.ts (số nguyên -> formatCountVi, số
 * thập phân -> formatDecimalVi, KHÔNG gán đơn vị tiền — đây là kết quả xét
 * nghiệm, không phải số tiền).
 *
 * In/tải hồ sơ (tính năng #18, dot-16): nút "In / Lưu PDF" dùng chung
 * (components/PrintButton.tsx) — chỉ BẬT khi có báo cáo/chi tiết thật; demo
 * 0 dòng nên nút disabled kèm ghi chú, khối rỗng ẩn khỏi bản in.
 */
export function LisReportSearch({ initialMzh = '' }: { initialMzh?: string }) {
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detailRows, setDetailRows] = useState<Row[] | null>(null);
  const [detailNote, setDetailNote] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailSqdh, setDetailSqdh] = useState<string | null>(null);
  const [filters, setFilters] = useState({ ywlx: '1', mzh: initialMzh, kh: '', zyh: '', sqdh: '' });
  /** Lịch sử tra cứu gần đây (#27): lưu cục bộ, nạp sau mount (tránh SSR). */
  const [recent, setRecent] = useState<RecentLookup[]>([]);
  useEffect(() => {
    setRecent(loadRecentLookups());
  }, []);

  async function fetchDetail(sqdh: string, ywlx: string) {
    setDetailLoading(true);
    setDetailError(null);
    setDetailNote(null);
    setDetailRows(null);
    setDetailSqdh(sqdh);
    try {
      const qs = new URLSearchParams({ sqdh, ywlx });
      const res = await fetch(`/api/sett/lis-report-detail?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; note?: string; data?: Row[] };
      if (!json.ok || !json.data) {
        setDetailError(json.error ?? 'Không tải được chi tiết báo cáo');
        return;
      }
      setDetailRows(json.data);
      setDetailNote(json.note ?? null);
    } catch {
      setDetailError('Không kết nối được máy chủ BFF, vui lòng thử lại');
    } finally {
      setDetailLoading(false);
    }
  }

  /** Chạy tra cứu mới với 1 bộ lọc (dùng chung cho submit form + chọn từ lịch sử gần đây). */
  async function runLookup(f: typeof filters) {
    setLoading(true);
    setError(null);
    setNote(null);
    setRows(null);
    setDetailRows(null);
    setDetailSqdh(null);
    try {
      // Nhập thẳng sqdh -> tra chi tiết luôn (đúng field gốc Detail).
      if (f.sqdh.trim()) {
        await fetchDetail(f.sqdh.trim(), f.ywlx);
        return;
      }
      const qs = new URLSearchParams(
        Object.fromEntries(Object.entries(f).filter(([k, v]) => k !== 'sqdh' && v !== '')),
      );
      const res = await fetch(`/api/sett/lis-report?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; note?: string; data?: Row[] };
      if (!json.ok || !json.data) {
        setError(json.error ?? 'Không tải được dữ liệu');
        return;
      }
      setRows(json.data);
      setNote(json.note ?? null);
      // Lịch sử tra cứu gần đây (#27): chỉ ghi khi tra cứu đã chạy xong (kể
      // cả 0 dòng) và có mã BN (mzh/kh/zyh); tra thẳng sqdh thì không ghi
      // (sqdh là số phiếu, không phải mã BN). Ghi kèm TRƯỜNG đã dùng
      // (field: ưu tiên mzh rồi kh rồi zyh — đúng thứ tự code lấy mã ở trên)
      // + ywlx đang dùng, để bấm lại dòng này thì gọi đúng trường đó:
      // lịch sử dùng chung giữa các trang (VisitTimeline ghi kh='10000'),
      // ép mọi mã thành mzh sẽ gọi sai trường và trả 0 dòng. Tên lấy từ
      // dòng kết quả, null khi không có tên thật (demo 0 báo cáo nên thường
      // là null).
      const patientCode = f.mzh.trim() || f.kh.trim() || f.zyh.trim();
      if (patientCode) {
        const field = f.mzh.trim() ? 'mzh' : f.kh.trim() ? 'kh' : 'zyh';
        setRecent(
          recordRecentLookup({
            code: patientCode,
            name: nameFromRows(json.data),
            at: new Date().toISOString(),
            field,
            ywlx: f.ywlx === '2' ? '2' : '1',
          }),
        );
      }
    } catch {
      setError('Không kết nối được máy chủ BFF, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runLookup(filters);
  }

  /**
   * Bấm 1 dòng trong "Tra cứu gần đây": tra LẠI đúng TRƯỜNG + ywlx đã dùng
   * khi tra cứu trước đó (entry.field / entry.ywlx — vd dòng kh='10000' ghi
   * từ /lich-su-kham phải gọi lại bằng kh, không được ép thành mzh).
   * Entry cũ (trước dot-20) không có field/ywlx thì fallback mzh + ywlx '1'
   * như hành vi cũ. Dữ liệu tươi, không snapshot cũ.
   */
  async function onSelectRecent(entry: RecentLookup) {
    const c = entry.code.trim();
    if (!c) return;
    const field = entry.field ?? 'mzh';
    const ywlx = entry.ywlx ?? '1';
    const next = {
      ywlx,
      mzh: field === 'mzh' ? c : '',
      kh: field === 'kh' ? c : '',
      zyh: field === 'zyh' ? c : '',
      sqdh: '',
    };
    setFilters(next);
    await runLookup(next);
  }

  function onClearRecent() {
    clearRecentLookups();
    setRecent([]);
  }

  const val = (v: unknown): string => {
    if (v === null || v === undefined) return '—';
    if (typeof v === 'number') return Number.isInteger(v) ? formatCountVi(v) : formatDecimalVi(v, 2);
    if (typeof v === 'boolean') return v ? 'Có' : 'Không';
    return String(v);
  };

  /** Cột bảng = hợp các key Sett.API trả về (thứ tự xuất hiện), không đoán trước. */
  const columnsOf = (rs: Row[]) => {
    const keys: string[] = [];
    for (const r of rs) for (const k of Object.keys(r)) if (!keys.includes(k)) keys.push(k);
    return keys.map((k) => ({ key: k, header: k, render: (r: Row) => val(r[k]) }));
  };

  const sqdhOf = (r: Row): string | null => {
    const k = Object.keys(r).find((x) => x.toLowerCase() === 'sqdh');
    const v = k ? r[k] : undefined;
    return typeof v === 'string' && v ? v : null;
  };

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">
          Đúng field gốc của PatientLisReport: ywlx “1” ngoại trú cần số khám bệnh (mzh) hoặc số thẻ (kh); ywlx “2” nội
          trú cần số nhập viện (zyh) hoặc số thẻ (kh). Nhập thẳng số phiếu xét nghiệm (sqdh) để tra chi tiết luôn.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Loại nghiệp vụ (ywlx)
            <select
              value={filters.ywlx}
              onChange={(e) => setFilters({ ...filters, ywlx: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            >
              <option value="1">1 — Ngoại trú</option>
              <option value="2">2 — Nội trú</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Số phiếu xét nghiệm (sqdh) — tra chi tiết trực tiếp
            <input
              value={filters.sqdh}
              onChange={(e) => setFilters({ ...filters, sqdh: e.target.value })}
              placeholder="Số phiếu xét nghiệm (sqdh)"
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
            Số thẻ (kh)
            <input
              value={filters.kh}
              onChange={(e) => setFilters({ ...filters, kh: e.target.value })}
              placeholder="Số thẻ (kh)"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Số nhập viện (zyh)
            <input
              value={filters.zyh}
              onChange={(e) => setFilters({ ...filters, zyh: e.target.value })}
              placeholder="Số nhập viện (zyh)"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" disabled={loading || detailLoading}>
            {loading ? 'Đang tra cứu...' : 'Tra cứu báo cáo xét nghiệm'}
          </AppButton>
        </div>
      </form>

      {/* Lịch sử tra cứu gần đây (#27): dropdown chung, lưu cục bộ trên máy này. */}
      <div className="mt-4">
        <RecentLookups lookups={recent} onSelect={onSelectRecent} onClear={onClearRecent} />
      </div>

      {error ? (
        <div data-testid="lis-report-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được dữ liệu"
            endpoint="Sett.API 7002 — POST api/PatientAnon/PatientLisReport"
            unlock="Kiểm tra Sett.API 7002 đang chạy; nhập đúng field gốc (ywlx + mzh/kh/zyh)."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {rows !== null || detailRows !== null ? (
        <>
          <PrintButton
            hasData={(rows?.length ?? 0) > 0 || (detailRows?.length ?? 0) > 0}
            loading={loading || detailLoading}
            error={error !== null}
          />
          <PrintHeader title="Tra cứu báo cáo xét nghiệm" />
        </>
      ) : null}

      {rows ? (
        <div data-testid="lis-report-result" className={`mt-4 ${printSectionClassName(rows.length)}`}>
          <div className="overflow-x-auto">
            <AppTable
              caption="Danh sách báo cáo xét nghiệm"
              columns={[
                ...columnsOf(rows),
                {
                  key: '__detail',
                  header: 'Chi tiết',
                  render: (r: Row) => {
                    const sqdh = sqdhOf(r);
                    return sqdh ? (
                      <AppButton type="button" disabled={detailLoading} onClick={() => fetchDetail(sqdh, filters.ywlx)}>
                        Xem chi tiết
                      </AppButton>
                    ) : (
                      '—'
                    );
                  },
                },
              ]}
              rows={rows}
              emptyTitle="Không tìm thấy báo cáo xét nghiệm"
              emptyDescription={
                note ??
                'Demo chưa có báo cáo xét nghiệm nào — không có báo cáo khớp là kết quả đúng, không phải lỗi.'
              }
            />
          </div>
          {note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {note}</p> : null}
        </div>
      ) : null}

      {detailError ? (
        <div data-testid="lis-report-detail-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được chi tiết báo cáo"
            endpoint="Sett.API 7002 — POST api/PatientAnon/PatientLisReportDetail"
            unlock="Kiểm tra Sett.API 7002 đang chạy; sqdh phải là số phiếu có trong báo cáo."
          >
            <p className="mt-2 text-sm text-slate-600">{detailError}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {detailRows ? (
        <div data-testid="lis-report-detail-result" className={`mt-4 ${printSectionClassName(detailRows.length)}`}>
          <h2 className="text-lg font-semibold text-slate-900">
            Chi tiết báo cáo xét nghiệm{detailSqdh ? ` — số phiếu ${detailSqdh}` : ''}
          </h2>
          {detailLoading ? <p role="status" className="mt-2 text-sm text-slate-600">Đang tải chi tiết...</p> : null}
          <div className="mt-2 overflow-x-auto">
            <AppTable
              caption="Chi tiết báo cáo xét nghiệm"
              columns={columnsOf(detailRows)}
              rows={detailRows}
              emptyTitle="Không tìm thấy chi tiết báo cáo xét nghiệm"
              emptyDescription={
                detailNote ??
                'Số phiếu này không có chi tiết xét nghiệm — kết quả đúng, không phải lỗi.'
              }
            />
          </div>
          {detailNote ? <p className="mt-2 text-sm text-slate-600">Sett.API: {detailNote}</p> : null}
        </div>
      ) : null}

      {rows !== null || detailRows !== null ? <PrintFooter /> : null}
    </div>
  );
}
