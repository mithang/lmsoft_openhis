'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import {
  drugDictPageState,
  drugUsageCode,
  drugUsageRowKey,
  joinedUsageNames,
  normalizeYplxCode,
  yplxLabel,
} from '@/lib/drug-usage-dict';
import type { DrugDictPage, JoinedFormulation } from '@/lib/drug-usage-dict';
import type { DrugUsage } from '@his-next/shared-types';
import { displayText, errorText } from '@/lib/text-normalize';

const ROWS_PER_PAGE = 10;

type UsagePage = DrugDictPage<DrugUsage>;
type FormPage = DrugDictPage<JoinedFormulation>;

/**
 * Tra cứu cách dùng thuốc — TỪ ĐIỂN DANH MỤC, dữ liệu THẬT qua BFF
 * /api/drug-usage + /api/drug-formulations (BaseAPI AllowAnonymous).
 * Tính năng #26 (dot-17 CIS): tái dùng mẫu #8 của web-sett, đặt cạnh màn
 * hình kê đơn (/don-thuoc → link sang /tra-cuu-cach-dung-thuoc).
 * Pattern: Epic MyChart Medications "Learn more" — nhưng ở đây CHỈ có danh
 * mục cách dùng / dạng bào chế, KHÔNG có đơn thuốc của bệnh nhân, KHÔNG liều
 * cụ thể, KHÔNG tác dụng phụ/lưu ý, KHÔNG refill, KHÔNG cảnh báo tương tác.
 * Tên dạng bào chế (jxCode) không có nguồn đọc công khai -> hiển thị mã thô.
 * Nút "Chép mã" chỉ chép yfCode vào clipboard + hiện vào ô "Mã đã chép" để
 * bác sĩ dán vào ô nhập mã cách dùng trên màn hình kê đơn — copy client-side,
 * KHÔNG ghi DB, KHÔNG gọi endpoint ghi.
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
  // Mã yfCode vừa chép (client-side, không ghi DB).
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  // Chặn ghi đè cũ (race): bấm Tìm/lọc liên tiếp tạo nhiều lần load song song;
  // chỉ lần load mới nhất được phép cập nhật state.
  const seqRef = useRef(0);
  const copySeqRef = useRef(0);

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
        const json: unknown = await uRes.value.json().catch(() => null);
        if (!isLatest()) return;
        // dot-2185: payload lệch spec BFF paginate (dòng rác,
        // total/records/page/totalPages hỏng hoặc không khớp slice)
        // -> lỗi tường minh, không lọc lặng/lùi total như
        // objectRows+safeCount trước đây. Rỗng thật và trang vượt
        // cuối (BFF kẹp về trang cuối) vẫn hợp lệ
        // (lib/drug-usage-dict.ts drugDictPageState).
        const parsed = uRes.value.ok
          ? drugDictPageState<DrugUsage>(json, up, ROWS_PER_PAGE)
          : null;
        if (!parsed) {
          const serverError =
            json && typeof json === 'object' && !Array.isArray(json)
              ? (json as { error?: unknown }).error
              : undefined;
          setUsageError(
            errorText(
              'Không tải được danh mục cách dùng',
              typeof serverError === 'string' ? serverError : undefined,
            ),
          );
        } else {
          setUsage(parsed);
        }
      } catch {
        if (!isLatest()) return;
        setUsageError('Không kết nối được máy chủ, vui lòng thử lại');
      } finally {
        if (isLatest()) setUsageLoading(false);
      }
    } else if (isLatest()) {
      setUsageError('Không kết nối được máy chủ, vui lòng thử lại');
      setUsageLoading(false);
    }
    if (fRes.status === 'fulfilled') {
      try {
        const json: unknown = await fRes.value.json().catch(() => null);
        if (!isLatest()) return;
        // dot-2185: cùng fail-closed drugDictPageState như bảng cách
        // dùng ở trên — không lọc lặng dòng rác/lùi total.
        const parsed = fRes.value.ok
          ? drugDictPageState<JoinedFormulation>(json, fp, ROWS_PER_PAGE)
          : null;
        if (!parsed) {
          const serverError =
            json && typeof json === 'object' && !Array.isArray(json)
              ? (json as { error?: unknown }).error
              : undefined;
          setFormError(
            errorText(
              'Không tải được quan hệ dạng bào chế',
              typeof serverError === 'string' ? serverError : undefined,
            ),
          );
        } else {
          setForms(parsed);
        }
      } catch {
        if (!isLatest()) return;
        setFormError('Không kết nối được máy chủ, vui lòng thử lại');
      } finally {
        if (isLatest()) setFormLoading(false);
      }
    } else if (isLatest()) {
      // dot-1951: nhánh rejected từng thiếu guard isLatest — sau
      // await json của bảng usage, load mới có thể đã bắt đầu nên
      // lỗi/loading cũ ghi đè trạng thái load mới.
      setFormError('Không kết nối được máy chủ, vui lòng thử lại');
      setFormLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('', '', 1, 1);
  }, [load]);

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

  /** Chép mã yfCode vào clipboard (client-side, không ghi DB). */
  async function copyYfCode(code: string) {
    // dot-1640: chép A chậm rồi B nhanh, A về muộn từng ghi đè mã B.
    const copySeq = ++copySeqRef.current;
    // dot-1631: clipboard bị chặn/execCommand trả false từng vẫn hiện
    // nút 'Đã chép' (thành công giả); nay chỉ báo đã chép khi thật,
    // thất bại vẫn hiện mã vào ô để chép tay kèm cảnh báo.
    let ok = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        ok = true;
      } else {
        const ta = document.createElement('textarea');
        ta.value = code;
        document.body.appendChild(ta);
        try {
          ta.select();
          ok = document.execCommand('copy');
        } finally {
          ta.remove();
        }
      }
    } catch {
      ok = false;
    }
    if (copySeq !== copySeqRef.current) return;
    setCopyFailed(!ok);
    setCopiedCode(code);
  }

  const usageTotalPages = usage ? Math.max(1, Math.ceil(usage.total / ROWS_PER_PAGE)) : 1;
  const formTotalPages = forms ? Math.max(1, Math.ceil(forms.total / ROWS_PER_PAGE)) : 1;
  // dot-1640: tổng co lại khi phân trang bảng kia (load cả hai)
  // từng hiện 'Trang 5 / 2'; BFF paginate đã kẹp rows về trang
  // cuối nên chỉ cần kẹp state trang cho khớp rows đang hiện.
  useEffect(() => {
    if (usage && usagePage > usageTotalPages) setUsagePage(usageTotalPages);
  }, [usage, usagePage, usageTotalPages]);
  useEffect(() => {
    if (forms && formPage > formTotalPages) setFormPage(formTotalPages);
  }, [forms, formPage, formTotalPages]);

  return (
    <div className="space-y-6">
      <form onSubmit={onSearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">Từ khóa (tên / mã / mã PY)</span>
          <input
            name="keyword"
            aria-label="Từ khóa (tên / mã / mã PY)"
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

      {copiedCode !== null && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-4">
          <label className="block text-sm font-medium text-slate-700" htmlFor="copied-yfcode">
            Mã cách dùng đã chép — dán vào ô nhập mã cách dùng trên màn hình kê đơn
          </label>
          <input
            id="copied-yfcode"
            name="copiedYfCode"
            aria-label="Mã cách dùng đã chép"
            data-testid="copied-yfcode"
            readOnly
            value={copiedCode}
            className="mt-1 w-full max-w-xs rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-slate-600">
            {copyFailed
              ? 'Trình duyệt chặn chép tự động — hãy tự sao chép mã trong ô trên.'
              : 'Chỉ chép mã trên trình duyệt, không ghi vào cơ sở dữ liệu.'}
          </p>
        </div>
      )}

      <section aria-labelledby="usage-heading">
        <h2 id="usage-heading" className="text-lg font-semibold text-slate-900">
          Danh mục cách dùng thuốc
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {usage ? `Tổng ${usage.total} cách dùng` : 'Đang tải danh mục cách dùng…'}
          {appliedQ ? ` — khớp từ khóa “${appliedQ}”` : ''}
          {yplx ? ` — loại ${yplxLabel(yplx)}` : ''}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Bấm “Chép mã” ở một cách dùng để chép mã yfCode rồi dán vào ô nhập trên màn hình kê đơn.
        </p>
        <div data-testid="drug-usage-board" className="mt-3">
          {usageLoading && <p data-testid="drug-usage-loading">Đang tải danh mục cách dùng…</p>}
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
                  getRowKey={(r, i) => drugUsageRowKey(r, i)}
                  columns={[
                    {
                      key: 'yfCode',
                      header: 'Mã cách dùng',
                      // dot-1834 (fix-forward verify dot-1830 §5): cột mã đọc mã
                      // đã chuẩn hoá như nút Chép mã — yfCode boolean/mảng
                      // sai kiểu từng hiện 'Có'/'1, 2' ở cột mã.
                      render: (r) => <span data-testid="drug-usage-row">{displayText(drugUsageCode(r.yfCode))}</span>,
                    },
                    // dot-1881: tên cách dùng là ô chữ như mã yfCode/py
                    // dot-1834/1841 — yfmc boolean/mảng sai kiểu từ JSON
                    // cast từng hiện 'Có'/'k, n'; chuẩn hoá cùng helper,
                    // tên thật (kể cả đệm) giữ nguyên sau trim.
                    { key: 'yfmc', header: 'Tên cách dùng', render: (r) => displayText(normalizeYplxCode(r.yfmc)) },
                    // dot-1841: cột Mã vần là cột mã như yfCode dot-1834 —
                    // py boolean/mảng sai kiểu từ JSON cast từng hiện
                    // 'Có'/'1, 2'; chuẩn hoá cùng helper, py thật giữ nguyên.
                    { key: 'py', header: 'Mã vần', render: (r) => displayText(drugUsageCode(r.py)) },
                    { key: 'yplx', header: 'Loại thuốc', render: (r) => yplxLabel(r.yplx) },
                    {
                      key: 'copy',
                      header: 'Chép mã',
                      // dot-1806: yfCode số/object/thiếu từ JSON cast
                      // không vỡ bảng; mã chuẩn hoá một lần cho
                      // disabled/copy/so 'Đã chép'/nhãn.
                      // dot-1830: nhãn chỉ đọc mã đã chuẩn hoá —
                      // yfCode boolean/mảng sai kiểu từng hiện
                      // 'Chép mã Có'/'Chép mã 1, 2' trên nút đã
                      // disabled; nay mã rỗng hiện 'Chép mã —'.
                      render: (r) => {
                        const code = drugUsageCode(r.yfCode);
                        return (
                          <AppButton type="button" variant="secondary" disabled={!code} onClick={() => void copyYfCode(code)}>
                            {copiedCode !== null && copiedCode === code && !copyFailed ? 'Đã chép' : `Chép mã ${displayText(code)}`}
                          </AppButton>
                        );
                      },
                    },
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
          {forms ? `Tổng ${forms.total} dạng bào chế` : 'Đang tải quan hệ dạng bào chế…'} — mỗi dạng bào chế dùng
          kèm một danh sách cách dùng (tên đã join từ danh mục trên). Chưa có tên dạng bào chế từ nguồn đọc
          công khai nên cột đầu hiển thị mã dạng bào chế thô. Lọc loại thuốc áp dụng theo loại
          chủ đạo của dạng bào chế (loại chiếm đa số cách dùng kèm theo).
        </p>
        <div data-testid="drug-formulation-board" className="mt-3">
          {formLoading && <p data-testid="drug-formulation-loading">Đang tải quan hệ dạng bào chế…</p>}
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
                  getRowKey={(r, i) => `${drugUsageCode(r.jxCode) || 'row'}-${i}`}
                  columns={[
                    {
                      key: 'jxCode',
                      header: 'Mã dạng bào chế',
                      render: (r) => <span data-testid="drug-formulation-row">{displayText(drugUsageCode(r.jxCode))}</span>,
                    },
                    {
                      key: 'yfNames',
                      header: 'Cách dùng kèm theo (tên đã join)',
                      render: (r) => (
                        <span className="break-words">
                          {joinedUsageNames(r)}
                          <span className="block text-xs text-slate-500">Mã: {displayText(drugUsageCode(r.yfCode))}</span>
                        </span>
                      ),
                    },
                    {
                      key: 'usageCount',
                      header: 'Số cách dùng',
                      // dot-1881: usageCount số thật giữ nguyên, nhưng
                      // boolean/mảng sai kiểu từng hiện 'Có'/'1, 2' như
                      // một số đếm thật; chuẩn hoá cùng helper -> '—'.
                      render: (r) => displayText(normalizeYplxCode(r.usageCount)),
                    },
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
    </div>
  );
}
