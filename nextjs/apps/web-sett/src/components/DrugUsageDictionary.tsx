'use client';

import { bffErrorText, bffKeyText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { dedupeFormulationsByJxCode, reverseFormulations, usagesForFormulation, yplxLabel } from '@/lib/drug-usage-dict';
import type { JoinedFormulation } from '@/lib/drug-usage-dict';
import type { DrugUsage } from '@his-next/shared-types';
import { formatCountValue } from '@/lib/booking-esb';
import { formatTextValue } from '@/lib/money';

const ROWS_PER_PAGE = 10;

type UsagePage = { rows: DrugUsage[]; total: number; page: number; records: number; totalPages?: number };
type FormPage = { rows: JoinedFormulation[]; total: number; page: number; records: number; totalPages?: number };

/**
 * dot-1786: dựng page tường minh từ data chưa tin cậy (đã qua bffObject +
 * guard rows là mảng) thay spread cast UsagePage/FormPage.
 * dot-2112: BFF paginate() trả total = records = list.length, page
 * safePage nguyên >=1 — finite trần còn nhận lẻ/1e21/page 0 và
 * total/records nhỏ hơn dòng thật thành tổng/trang giả (mẫu
 * dot-2111). Hỏng -> fallback số dòng thật/trang yêu cầu hợp lệ;
 * totalPages không consumer nào đọc nên không dựng lại.
 */
export function pageOf<T extends object>(
  data: Record<string, unknown>,
  fallbackPage: number,
): { rows: T[]; total: number; page: number; records: number } {
  const rows = bffObjectRows<T>(data.rows);
  const count = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  return {
    rows,
    total: Math.max(count(data.total, 0) ?? rows.length, rows.length),
    page: count(data.page, 1) ?? count(fallbackPage, 1) ?? 1,
    records: Math.max(count(data.records, 0) ?? rows.length, rows.length),
  };
}

/**
 * Tra cứu cách dùng thuốc — TỪ ĐIỂN DANH MỤC, dữ liệu THẬT qua BFF
 * /api/drug-usage + /api/drug-formulations (BaseAPI AllowAnonymous).
 * Pattern: Epic MyChart Medications "Learn more" + Cleveland Clinic MyChart
 * (tra cứu hướng dẫn dùng thuốc) — nhưng ở đây CHỈ có danh mục cách dùng /
 * dạng bào chế, KHÔNG có đơn thuốc của bệnh nhân, KHÔNG liều cụ thể,
 * KHÔNG tác dụng phụ/lưu ý, KHÔNG refill — ghi rõ trên giao diện.
 * Tên dạng bào chế (jxCode) không có nguồn đọc công khai -> hiển thị mã thô.
 */
export function DrugUsageDictionary() {
  const [keyword, setKeyword] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [yplx, setYplx] = useState<'' | '1' | '2'>('');
  const [usagePage, setUsagePage] = useState(1);
  const [formPage, setFormPage] = useState(1);
  const [usage, setUsage] = useState<UsagePage | null>(null);
  const [usageLoading, setUsageLoading] = useState(true);
  const [usageError, setUsageError] = useState<string | null>(null);
  const [forms, setForms] = useState<FormPage | null>(null);
  const [formLoading, setFormLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  // #31 — tab tra cứu ngược: chọn jxCode -> xem các cách dùng đi kèm.
  const [tab, setTab] = useState<'forward' | 'reverse'>('forward');
  const [reverseForms, setReverseForms] = useState<JoinedFormulation[] | null>(null);
  const [reverseLoading, setReverseLoading] = useState(false);
  const [reverseError, setReverseError] = useState<string | null>(null);
  const [selectedJx, setSelectedJx] = useState<string | null>(null);
  // Chặn ghi đè cũ (race): bấm Tìm/lọc liên tiếp tạo nhiều lần load song song;
  // chỉ lần load mới nhất được phép cập nhật state.
  const seqRef = useRef(0);
  // dot-1712: loadReverse (tab tra ngược) chưa có seq như load() — bấm
  // lọc yplx liên tiếp (nút không disabled khi reverseLoading) thì bản cũ
  // chậm ghi đè danh sách/selectedJx của bộ lọc mới + tắt loading sớm.
  const reverseSeqRef = useRef(0);

  const load = useCallback(async (q: string, y: '' | '1' | '2', up: number, fp: number) => {
    const seq = ++seqRef.current;
    const isLatest = () => seq === seqRef.current;
    setUsageLoading(true);
    setFormLoading(true);
    setUsageError(null);
    setFormError(null);
    const usageQs = new URLSearchParams({ q, page: String(up), rows: String(ROWS_PER_PAGE), ...(y ? { yplx: y } : {}) });
    const formQs = new URLSearchParams({ q, page: String(fp), rows: String(ROWS_PER_PAGE), ...(y ? { yplx: y } : {}) });
    const [uRes, fRes] = await Promise.allSettled([fetch(`/api/drug-usage?${usageQs}`), fetch(`/api/drug-formulations?${formQs}`)]);
    if (!isLatest()) return;
    if (uRes.status === 'fulfilled') {
      try {
        const raw = (await uRes.value.json().catch(() => null)) as { ok?: unknown; error?: unknown; data?: unknown } | null;
        const json = raw ? { ok: raw.ok, error: raw.error, data: bffObject(raw.data) } : null;
        if (!isLatest()) return;
        if (json?.ok !== true || !json?.data || !Array.isArray(json.data.rows)) setUsageError(bffErrorText(json?.error, 'Không tải được danh mục cách dùng'));
        else setUsage(pageOf<DrugUsage>(json.data, up));
      } catch {
        if (!isLatest()) return;
        setUsageError('Không kết nối được máy chủ, vui lòng thử lại');
      } finally {
        if (isLatest()) setUsageLoading(false);
      }
    } else {
      setUsageError('Không kết nối được máy chủ, vui lòng thử lại');
      setUsageLoading(false);
    }
    if (fRes.status === 'fulfilled') {
      try {
        const raw = (await fRes.value.json().catch(() => null)) as { ok?: unknown; error?: unknown; data?: unknown } | null;
        const json = raw ? { ok: raw.ok, error: raw.error, data: bffObject(raw.data) } : null;
        if (!isLatest()) return;
        if (json?.ok !== true || !json?.data || !Array.isArray(json.data.rows)) setFormError(bffErrorText(json?.error, 'Không tải được quan hệ dạng bào chế'));
        else setForms(pageOf<JoinedFormulation>(json.data, fp));
      } catch {
        if (!isLatest()) return;
        setFormError('Không kết nối được máy chủ, vui lòng thử lại');
      } finally {
        if (isLatest()) setFormLoading(false);
      }
    } else {
      setFormError('Không kết nối được máy chủ, vui lòng thử lại');
      setFormLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('', '', 1, 1);
  }, [load]);

  /**
   * #31 — tải TOÀN BỘ 36 dạng bào chế đã join (rows=50, không phân trang)
   * để làm danh sách chọn jxCode; BFF đã lọc theo loại chủ đạo khi kèm yplx,
   * client lọc lại lần nữa cho chắc (reverseFormulations).
   */
  const loadReverse = useCallback(async (y: '' | '1' | '2') => {
    const seq = ++reverseSeqRef.current;
    setReverseLoading(true);
    setReverseError(null);
    try {
      const qs = new URLSearchParams({ page: '1', rows: '50', ...(y ? { yplx: y } : {}) });
      const res = await fetch(`/api/drug-formulations?${qs}`);
      const raw = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; data?: unknown } | null;
      const json = raw ? { ok: raw.ok, error: raw.error, data: bffObject(raw.data) } : null;
      if (seq !== reverseSeqRef.current) return;
      if (json?.ok !== true || !json?.data || !Array.isArray(json.data.rows)) {
        setReverseError(bffErrorText(json?.error, 'Không tải được quan hệ dạng bào chế'));
        setReverseForms(null);
        return;
      }
      const rows = dedupeFormulationsByJxCode(reverseFormulations(bffObjectRows<JoinedFormulation>(json.data.rows), y));
      setReverseForms(rows);
      setSelectedJx((prev) => (prev && rows.some((r) => r.jxCode === prev) ? prev : (rows[0]?.jxCode ?? null)));
    } catch {
      if (seq !== reverseSeqRef.current) return;
      setReverseError('Không kết nối được máy chủ, vui lòng thử lại');
      setReverseForms(null);
    } finally {
      if (seq === reverseSeqRef.current) setReverseLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'reverse') void loadReverse(yplx);
  }, [tab, yplx, loadReverse]);

  const reverseSelected = reverseForms?.find((r) => r.jxCode === selectedJx) ?? null;
  const reverseUsages = reverseSelected ? usagesForFormulation(reverseSelected, yplx) : [];

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = keyword.trim();
    setAppliedQ(q);
    setUsagePage(1);
    setFormPage(1);
    void load(q, yplx, 1, 1);
  }

  function onYplx(y: '' | '1' | '2') {
    setYplx(y);
    setUsagePage(1);
    setFormPage(1);
    void load(appliedQ, y, 1, 1);
  }

  const usageTotalPages = usage && typeof usage.total === 'number' && Number.isFinite(usage.total) && usage.total > 0 ? Math.ceil(usage.total / ROWS_PER_PAGE) : 1;
  const formTotalPages = forms && typeof forms.total === 'number' && Number.isFinite(forms.total) && forms.total > 0 ? Math.ceil(forms.total / ROWS_PER_PAGE) : 1;

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Chiều tra cứu" className="flex flex-wrap gap-2">
        <AppButton
          type="button"
          role="tab"
          aria-selected={tab === 'forward'}
          data-testid="drug-tab-forward"
          variant={tab === 'forward' ? 'primary' : 'secondary'}
          onClick={() => setTab('forward')}
        >
          Tab 1 — Cách dùng → dạng bào chế
        </AppButton>
        <AppButton
          type="button"
          role="tab"
          aria-selected={tab === 'reverse'}
          data-testid="drug-tab-reverse"
          variant={tab === 'reverse' ? 'primary' : 'secondary'}
          onClick={() => setTab('reverse')}
        >
          Tab 2 — Dạng bào chế → cách dùng
        </AppButton>
      </div>

      {tab === 'forward' && (
        <>
      <form onSubmit={onSearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">Từ khóa (tên / mã / mã PY)</span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: Sac truoc hoặc Uong"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <fieldset>
          <legend className="mb-1 block text-sm font-medium text-slate-700">Loại thuốc</legend>
          <div className="flex flex-wrap gap-2">
            <AppButton type="button" variant={yplx === '' ? 'primary' : 'secondary'} aria-pressed={yplx === ''} onClick={() => onYplx('')}>
              Tất cả
            </AppButton>
            <AppButton type="button" variant={yplx === '1' ? 'primary' : 'secondary'} aria-pressed={yplx === '1'} onClick={() => onYplx('1')}>
              Thuốc tây (yplx=1)
            </AppButton>
            <AppButton type="button" variant={yplx === '2' ? 'primary' : 'secondary'} aria-pressed={yplx === '2'} onClick={() => onYplx('2')}>
              Thuốc đông y (yplx=2)
            </AppButton>
          </div>
        </fieldset>
        <AppButton type="submit">Tìm</AppButton>
      </form>

      <section aria-labelledby="usage-heading">
        <h2 id="usage-heading" className="text-lg font-semibold text-slate-900">
          Danh mục cách dùng thuốc
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {usage ? `Tổng ${formatCountValue(usage.total)} cách dùng` : 'Đang tải danh mục cách dùng…'}
          {appliedQ ? ` — khớp từ khóa “${appliedQ}”` : ''}
          {yplx ? ` — loại ${yplxLabel(yplx)}` : ''}
        </p>
        <div data-testid="drug-usage-board" className="mt-3">
          {usageLoading && <p data-testid="drug-usage-loading" role="status">Đang tải danh mục cách dùng…</p>}
          {usageError && (
            <p data-testid="drug-usage-error" role="alert" className="text-sm text-red-700">
              {usageError}
            </p>
          )}
          {!usageLoading && !usageError && usage && usage.rows.length === 0 && (
            <p data-testid="drug-usage-empty">Không tìm thấy cách dùng thuốc nào khớp điều kiện tìm kiếm.</p>
          )}
          {!usageLoading && !usageError && usage && usage.rows.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <AppTable
                  caption="Danh sách cách dùng thuốc"
                  rows={usage.rows}
                  getRowKey={(r, i) => `${bffKeyText(r.yfCode) ?? 'row'}-${i}`}
                  columns={[
                    {
                      key: 'yfCode',
                      header: 'Mã cách dùng',
                      render: (r) => <span data-testid="drug-usage-row">{formatTextValue(r.yfCode)}</span>,
                    },
                    { key: 'yfmc', header: 'Tên cách dùng', render: (r) => formatTextValue(r.yfmc) },
                    { key: 'py', header: 'Mã PY', render: (r) => formatTextValue(r.py) },
                    { key: 'yplx', header: 'Loại thuốc', render: (r) => yplxLabel(r.yplx) },
                  ]}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={usagePage <= 1}
                  onClick={() => {
                    const p = usagePage - 1;
                    setUsagePage(p);
                    void load(appliedQ, yplx, p, formPage);
                  }}
                >
                  Trang trước
                </AppButton>
                <span data-testid="drug-usage-pageinfo">
                  Trang {usagePage} / {usageTotalPages}
                </span>
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={usagePage >= usageTotalPages}
                  onClick={() => {
                    const p = usagePage + 1;
                    setUsagePage(p);
                    void load(appliedQ, yplx, p, formPage);
                  }}
                >
                  Trang sau
                </AppButton>
              </div>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="form-heading">
        <h2 id="form-heading" className="text-lg font-semibold text-slate-900">
          Dạng bào chế ↔ cách dùng
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {forms ? `Tổng ${formatCountValue(forms.total)} dạng bào chế` : 'Đang tải quan hệ dạng bào chế…'} — mỗi dạng bào chế dùng
          kèm một danh sách cách dùng (tên đã join từ danh mục trên). Chưa có tên dạng bào chế từ nguồn đọc
          công khai nên cột đầu hiển thị mã dạng bào chế thô. Lọc loại thuốc áp dụng theo loại
          chủ đạo của dạng bào chế (loại chiếm đa số cách dùng kèm theo).
        </p>
        <div data-testid="drug-formulation-board" className="mt-3">
          {formLoading && <p data-testid="drug-formulation-loading" role="status">Đang tải quan hệ dạng bào chế…</p>}
          {formError && (
            <p data-testid="drug-formulation-error" role="alert" className="text-sm text-red-700">
              {formError}
            </p>
          )}
          {!formLoading && !formError && forms && forms.rows.length === 0 && (
            <p data-testid="drug-formulation-empty">Không tìm thấy dạng bào chế nào khớp điều kiện tìm kiếm.</p>
          )}
          {!formLoading && !formError && forms && forms.rows.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <AppTable
                  caption="Quan hệ dạng bào chế và cách dùng"
                  rows={forms.rows}
                  getRowKey={(r, i) => `${r.jxCode}-${i}`}
                  columns={[
                    {
                      key: 'jxCode',
                      header: 'Mã dạng bào chế',
                      render: (r) => <span data-testid="drug-formulation-row">{formatTextValue(r.jxCode)}</span>,
                    },
                    {
                      key: 'yfNames',
                      header: 'Cách dùng kèm theo (tên đã join)',
                      render: (r) => (
                        <span className="break-words">
                          {(Array.isArray(r.yfNames) ? r.yfNames : []).map((n, i) => formatTextValue(n ?? (Array.isArray(r.yfCodes) ? r.yfCodes[i] : null))).join(', ')}
                          <span className="block text-xs text-slate-500">Mã: {formatTextValue(r.yfCode)}</span>
                        </span>
                      ),
                    },
                    { key: 'usageCount', header: 'Số cách dùng', render: (r) => formatCountValue(r.usageCount) },
                  ]}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={formPage <= 1}
                  onClick={() => {
                    const p = formPage - 1;
                    setFormPage(p);
                    void load(appliedQ, yplx, usagePage, p);
                  }}
                >
                  Trang trước
                </AppButton>
                <span data-testid="drug-formulation-pageinfo">
                  Trang {formPage} / {formTotalPages}
                </span>
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={formPage >= formTotalPages}
                  onClick={() => {
                    const p = formPage + 1;
                    setFormPage(p);
                    void load(appliedQ, yplx, usagePage, p);
                  }}
                >
                  Trang sau
                </AppButton>
              </div>
            </>
          )}
        </div>
      </section>
        </>
      )}

      {tab === 'reverse' && (
        <section aria-labelledby="reverse-heading" data-testid="drug-reverse-board">
          <h2 id="reverse-heading" className="text-lg font-semibold text-slate-900">
            Tra cứu ngược — chọn dạng bào chế, xem các cách dùng đi kèm
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Đây là chiều ngược của trên cùng 79 dòng thật (43 cách dùng + 36 dạng bào chế): chọn một dạng
            bào chế để liệt kê tất cả cách dùng đi kèm dạng đó. jxCode chỉ hiện mã thô —
            chưa có tên dạng bào chế từ nguồn công khai. Lọc loại thuốc áp dụng theo loại chủ đạo của dạng
            bào chế, như; tab này chọn theo dạng bào chế nên không dùng ô từ khóa. Dữ liệu thật có 36 dòng
            quan hệ nhưng jxCode 34 lặp lại 2 lần y hệt nhau nên danh sách chọn chỉ có 35 dạng riêng biệt.
            Không có liều cụ thể, không có tác dụng phụ.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
            <fieldset>
              <legend className="mb-1 block text-sm font-medium text-slate-700">Loại thuốc</legend>
              <div className="flex flex-wrap gap-2">
                <AppButton type="button" variant={yplx === '' ? 'primary' : 'secondary'} aria-pressed={yplx === ''} onClick={() => onYplx('')}>
                  Tất cả
                </AppButton>
                <AppButton type="button" variant={yplx === '1' ? 'primary' : 'secondary'} aria-pressed={yplx === '1'} onClick={() => onYplx('1')}>
                  Thuốc tây (yplx=1)
                </AppButton>
                <AppButton type="button" variant={yplx === '2' ? 'primary' : 'secondary'} aria-pressed={yplx === '2'} onClick={() => onYplx('2')}>
                  Thuốc đông y (yplx=2)
                </AppButton>
              </div>
            </fieldset>
            <label className="min-w-0 flex-1 basis-64">
              <span className="mb-1 block text-sm font-medium text-slate-700">Dạng bào chế (jxCode — mã thô)</span>
              <select
                value={selectedJx ?? ''}
                onChange={(e) => setSelectedJx(e.target.value || null)}
                disabled={reverseLoading || !reverseForms || reverseForms.length === 0}
                data-testid="reverse-jxcode-select"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                {(reverseForms ?? []).map((r) => (
                  <option key={r.jxCode} value={r.jxCode}>
                    {formatTextValue(r.jxCode)} — {formatCountValue(r.usageCount)} cách dùng ({yplxLabel(r.yplxDominant)})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-3">
            {reverseLoading && <p data-testid="reverse-loading" role="status">Đang tải danh sách dạng bào chế…</p>}
            {reverseError && (
              <p data-testid="reverse-error" role="alert" className="text-sm text-red-700">
                {reverseError}
              </p>
            )}
            {!reverseLoading && !reverseError && reverseForms && reverseForms.length === 0 && (
              <p data-testid="reverse-empty">Không có dạng bào chế nào khớp loại thuốc đã chọn.</p>
            )}
            {!reverseLoading && !reverseError && reverseSelected && (
              <>
                <p data-testid="reverse-summary" className="break-words text-sm text-slate-600">
                  Dạng bào chế <strong className="text-slate-900">{formatTextValue(reverseSelected.jxCode)}</strong> có{' '}
                  <strong className="text-slate-900">{reverseUsages.length} cách dùng</strong>
                  {yplx ? ` — loại ${yplxLabel(yplx)}` : ''} (mã gốc: {formatTextValue(reverseSelected.yfCode)}).
                </p>
                {reverseUsages.length === 0 ? (
                  <p data-testid="reverse-usage-empty" className="mt-2 text-sm text-slate-600">
                    Dạng bào chế này không có cách dùng nào khớp loại thuốc đã chọn.
                  </p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <AppTable
                      caption="Các cách dùng đi kèm dạng bào chế đã chọn"
                      rows={reverseUsages}
                      getRowKey={(r, i) => `${r.yfCode}-${i}`}
                      columns={[
                        {
                          key: 'yfCode',
                          header: 'Mã cách dùng',
                          render: (r) => <span data-testid="reverse-usage-row">{formatTextValue(r.yfCode)}</span>,
                        },
                        { key: 'yfmc', header: 'Tên cách dùng', render: (r) => formatTextValue(r.yfmc ?? r.yfCode) },
                        { key: 'yplx', header: 'Loại thuốc', render: (r) => yplxLabel(r.yplx) },
                      ]}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
