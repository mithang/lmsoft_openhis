'use client';

import { useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { PatientVisitResults } from './PatientVisitResults';
import { cleanSearchFilters, blockedErrorText } from '@/lib/text-normalize';

/**
 * Tra cứu bệnh nhân ngoại trú — form lọc thật (đúng tên field gốc .NET). Submit gọi BFF /api/cis/patients;
 * backend đang BLOCKED nên kết quả là trạng thái chặn thật, bảng giữ trống có lý do.
 */
export function PatientSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string; data?: unknown } | null>(null);
  // dot-1640: gốc PatientListController.SelectPatientVisitList nhận
  // kh (mã thẻ) chứ không mzh; ô mzh cũ bị route bỏ qua im lặng.
  const [filters, setFilters] = useState({kh: '', xm: '', ksrq: '', jsrq: ''});

  // dot-1631: submit lại khi request cũ chưa về, response cũ ghi đè.
  const seqRef = useRef(0);
  // dot-2038: trang + snapshot lọc đã áp — chuyển trang không nhảy
  // theo ô nhập đang gõ dở, dòng thật hiện bảng thay "Đã tải dữ liệu."
  const [page, setPage] = useState(1);
  const [applied, setApplied] = useState(filters);
  async function load(nextPage: number, snapshot: typeof filters) {
    const seq = ++seqRef.current;
    setLoading(true);
    setResult(null);
    try {
      // dot-1578: filter trắng bỏ, đệm trim trước khi gửi BFF.
      const qs = new URLSearchParams(cleanSearchFilters(snapshot));
      qs.set('page', String(nextPage));
      const res = await fetch(`/api/cis/patients?${qs.toString()}`);
      const json = (await res.json().catch(() => null)) as
        | { ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string; data?: unknown }
        | null;
      if (seq !== seqRef.current) return;
      // dot-1619: HTTP lỗi kèm ok:true không hiện 'Đã tải dữ liệu'.
      // dot-1662: ok:true nhưng thiếu data từng báo 'Đã tải dữ
      // liệu' dù không có kết quả nào được trả.
      setResult(
        json
          ? {
              ...json,
              ok: res.ok && json.ok === true && json.data !== undefined,
              error:
                res.ok && json.ok === true && json.data === undefined
                  ? 'Máy chủ trả kết quả không đúng định dạng'
                  : json.error,
            }
          : { ok: false, error: 'Không kết nối được máy chủ, vui lòng thử lại' },
      );
    } catch {
      if (seq === seqRef.current) {
        setResult({ ok: false, error: 'Không kết nối được máy chủ, vui lòng thử lại' });
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApplied(filters);
    setPage(1);
    await load(1, filters);
  }
  async function onPage(nextPage: number) {
    setPage(nextPage);
    await load(nextPage, applied);
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Mã thẻ
            <input
              name="kh"
              aria-label="Mã thẻ"
              value={filters.kh}
              onChange={(e) => setFilters({ ...filters, kh: e.target.value })}
              placeholder="Mã thẻ"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Họ tên bệnh nhân
            <input
              name="xm"
              aria-label="Họ tên bệnh nhân"
              value={filters.xm}
              onChange={(e) => setFilters({ ...filters, xm: e.target.value })}
              placeholder="Họ tên bệnh nhân"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ ngày
            <input
              name="ksrq"
              aria-label="Từ ngày"
              value={filters.ksrq}
              onChange={(e) => setFilters({ ...filters, ksrq: e.target.value })}
              placeholder="Từ ngày"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Đến ngày
            <input
              name="jsrq"
              aria-label="Đến ngày"
              value={filters.jsrq}
              onChange={(e) => setFilters({ ...filters, jsrq: e.target.value })}
              placeholder="Đến ngày"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" disabled={loading}>{loading ? 'Đang tra cứu...' : 'Tra cứu'}</AppButton>
        </div>
      </form>
      {result ? (
        <div data-testid="patient-search-result" className="mt-4">
          {result.ok ? (
            <PatientVisitResults data={result.data} page={page} loading={loading} paged={true} onPage={onPage} testIdPrefix="patient-search" />
          ) : (
            <BlockedPanel
              kind="BLOCKED-NO-API"
              title="Chưa tải được dữ liệu"
              endpoint={result.endpoint ?? ''}
              unlock={result.unlock ?? ''}
            >
              <p className="mt-2 text-sm text-slate-600">{blockedErrorText(result.error, result.detail)}</p>
            </BlockedPanel>
          )}
        </div>
      ) : null}
    </div>
  );
}
