'use client';

import { useEffect, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { displayText, errorText } from '@/lib/text-normalize';
import { treatmentInfoPageState } from '@/lib/treatment-info-page';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';

/** 1 lượt khám ngoại trú đã strip zjh + kh (xem lib/cis-api.ts publicTreatmentInfo). */
export interface TreatmentRow {
  jzId?: string | null;
  mzh?: string | null;
  mjzbz?: string | null;
  blh?: string | null;
  xm?: string | null;
  xb?: string | null;
  csny?: string | null;
  brxzmc?: string | null;
  zjlx?: string | null;
  ghksmc?: string | null;
  ghsj?: string | null;
  jzks?: string | null;
  jzysmc?: string | null;
  nlshow?: string | null;
  zyzdmc?: string | null;
  xyzdmc?: string | null;
  [key: string]: unknown;
}

function cell(v: unknown): string {
  // dot-1578: ô chỉ-khoảng-trắng hiện '—', đệm trim (displayText).
  return displayText(v);
}

function field(label: string, value: unknown, testId?: string) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900" data-testid={testId}>
        {cell(value)}
      </dd>
    </div>
  );
}

/**
 * Tra cứu thông tin điều trị ngoại trú theo mzh (dot-76 E4).
 * Form 1 field mzh → BFF /api/cis/treatment-info → CIS.API
 * PatientTreatmentInfoQuery. Chỉ đọc; đủ 4 trạng thái loading / không tìm
 * thấy / lỗi / có dữ liệu. Số giấy tờ zjh đã strip ở BFF, không hiển thị.
 * `initialMzh` (dot-108): link-out từ trang Hồ sơ bệnh nhân 360° — có giá
 * trị thì tự tra cứu ngay khi mở trang; không có thì giữ hành vi cũ.
 */
export function TreatmentInfoSearch({ initialMzh }: { initialMzh?: string }) {
  const [mzh, setMzh] = useState((initialMzh ?? '').trim());
  const [rows, setRows] = useState<TreatmentRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const seqRef = useRef(0);
  const didAutoSearch = useRef(false);

  async function searchWith(value: string) {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/cis/treatment-info?mzh=${encodeURIComponent(value)}`);
      const json = (await res.json().catch(() => null)) as {
        ok: boolean;
        error?: string;
        found?: boolean;
        data?: TreatmentRow[];
      } | null;
      if (seq !== seqRef.current) return;
      // dot-1811: found từng bị bỏ qua — found:false/'false'/thiếu
      // kèm dòng vẫn hiện bệnh nhân, found:true mà không dòng object
      // nào lại báo không tìm thấy thay vì sai shape (như dot-1662).
      // dot-2199: objectRows lọc lặng dòng rác + bỏ qua total/count
      // — nay treatmentInfoPageState fail-closed mọi invariant của
      // route (found khớp data, total=count=data.length, dòng
      // object); rỗng thật []/0/0/found:false giữ nguyên.
      const page = treatmentInfoPageState<TreatmentRow>(json);
      if (!res.ok || page === null) {
        setError(errorText(`Không tải được thông tin điều trị (HTTP ${res.status})`, json?.error));
        setRows(null);
      } else {
        setRows(page.data);
      }
      setSearched(true);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows(null);
      setSearched(true);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (initialMzh?.trim() && !didAutoSearch.current) {
      didAutoSearch.current = true;
      void searchWith(initialMzh.trim());
    }
    // Chỉ chạy 1 lần lúc mở trang (deep-link) — không chạy lại khi gõ.
  }, []);

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const value = mzh.trim();
    if (!value) return;
    await searchWith(value);
  }

  const row = rows?.[0] ?? null;

  return (
    <div className="space-y-4">
      <form
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">Số khám bệnh</span>
          <input
            name="mzh"
            value={mzh}
            onChange={(e) => setMzh(e.target.value)}
            placeholder="Ví dụ: 2410221410001"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Số khám bệnh"
            data-testid="treatment-search-mzh"
          />
        </label>
        <AppButton type="submit" disabled={loading || !mzh.trim()}>
          Tra cứu
        </AppButton>
      </form>

      <div data-testid="treatment-search-board">
        {loading && <p data-testid="treatment-search-loading">Đang tải dữ liệu…</p>}
        {!loading && error && (
          <p data-testid="treatment-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <p data-testid="treatment-search-empty">
            Không tìm thấy lượt khám nào với số khám bệnh đã nhập.
          </p>
        )}
        {!loading && !error && row && (
          <section aria-label="Thông tin lượt khám" className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-900" data-testid="treatment-search-name">
              {cell(normalizeYplxCode(row.xm))} — {cell(normalizeYplxCode(row.mzh))}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Nguồn: thông tin lượt khám từ hệ thống khám chữa bệnh gốc — 1 lượt khám theo số khám bệnh.
              Số giấy tờ không hiển thị.
            </p>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {field('Số khám bệnh', normalizeYplxCode(row.mzh), 'treatment-search-mzh-value')}
              {field('Họ tên', normalizeYplxCode(row.xm))}
              {field('Giới tính', normalizeYplxCode(row.xb))}
              {field('Ngày sinh', normalizeYplxCode(row.csny))}
              {field('Tuổi', normalizeYplxCode(row.nlshow))}
              {field('Số bệnh án', normalizeYplxCode(row.blh))}
              {field('Ngày khám', normalizeYplxCode(row.ghsj))}
              {field('Khoa khám', normalizeYplxCode(row.ghksmc))}
              {field('Mã khoa khám', normalizeYplxCode(row.jzks))}
              {field('Bác sĩ khám', normalizeYplxCode(row.jzysmc))}
              {field('Đối tượng chi trả', normalizeYplxCode(row.brxzmc))}
              {field('Chẩn đoán chính', normalizeYplxCode(row.zyzdmc))}
              {field('Chẩn đoán phụ', normalizeYplxCode(row.xyzdmc))}
              {field('Loại giấy tờ (mã)', normalizeYplxCode(row.zjlx))}
              {field('Mã lượt khám', normalizeYplxCode(row.jzId))}
            </dl>
            {rows && rows.length > 1 && (
              <p className="mt-3 text-sm text-slate-600">Tìm thấy {rows.length} lượt khám — đang hiển thị lượt đầu tiên.</p>
            )}
          </section>
        )}
        {!loading && !error && !searched && (
          <p className="text-sm text-slate-600">Nhập số khám bệnh rồi bấm Tra cứu.</p>
        )}
      </div>
    </div>
  );
}
