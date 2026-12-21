'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fieldLabel, formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { actionSuccessText, columnCellText, firstNonEmptyText, gridPageRows, isEmptyCellValue, lookupNestedRows, lookupObjectRows, orRowKey, resolveSelectDisplay, trimmedFieldValues, type LookupNestedSection } from '@/lib/or-lookup';
import type { CatalogOption } from '@/lib/or-catalog-options';
import { numberFieldErrorKind, numberFieldErrorMessage } from '@/lib/number-field';

/**
 * dot-152 — component parity OR: gọi BFF /api/or/parity (allowlist) tới
 * OR.API bọc controller gốc OR Web. Dữ liệu thật, ghi thật (xác nhận trước
 * khi ghi/xóa), đủ trạng thái loading/rỗng/lỗi. Không nút giả.
 */

export type Row = Record<string, unknown>;

export async function callParity<T = unknown>(
  endpoint: string,
  params: Record<string, unknown> = {},
): Promise<T> {
  const res = await fetch('/api/or/parity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint, params }),
  });
  const json = (await res.json().catch(() => null)) as
    | { ok: boolean; data?: T; error?: string }
    | null;
  if (!res.ok || json?.ok !== true) {
    // dot-1634: error toàn khoảng trắng qua || (truthy) chặn fallback HTTP.
    throw new Error(firstNonEmptyText(json?.error, `máy chủ trả HTTP ${res.status}`));
  }
  return json.data as T;
}

/**
 * dot-1528/dot-1586: tải danh mục selector gốc (GetAneslist/GetRoomlist/
 * Getbqlist/GetStafflist,
 * allowlist sẵn có) cho form/filter. Không gửi code lọc: service gốc lọc
 * exact-match theo code khi có code, bindSelect gốc tải toàn danh mục.
 * Chưa tải/lỗi tải -> null để catalogField fallback nhập mã tay.
 */
export function useCatalogOptions(
  endpoint: string,
  parse: (data: unknown) => CatalogOption[] | null,
): CatalogOption[] | null {
  const [options, setOptions] = useState<CatalogOption[] | null>(null);
  const parseRef = useRef(parse);
  parseRef.current = parse;
  useEffect(() => {
    let alive = true;
    callParity(endpoint, {})
      .then((data) => {
        if (alive) setOptions(parseRef.current(data));
      })
      .catch(() => {
        if (alive) setOptions(null);
      });
    return () => {
      alive = false;
    };
  }, [endpoint]);
  return options;
}

export function cell(v: unknown, key?: string): string {
  // dot-1634: formatCellValue chỉ chặn '' nên chuỗi toàn khoảng trắng
  // hiện trắng và []/{} hiện JSON thô; guard rỗng dot-1424/1445 tại
  // cell() (DataTable đã guard qua columnCellText, scalar result chưa).
  return isEmptyCellValue(v) ? '—' : formatCellValue(v, key);
}

export interface Column {
  key: string;
  label: string;
  /** dot-1403: formatter hiển thị riêng của cột (vd nhãn enum Pat); không khai -> cell mặc định. */
  format?: (value: unknown) => string;
  /** dot-1649: rỗng là trạng thái nghiệp vụ chắc chắn (left join gốc) -> formatter quyết thay guard '—' dot-1424; xem or-lookup. */
  formatEmpty?: boolean;
}

export interface Field {
  name: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'date' | 'datetime-local' | 'number' | 'select';
  required?: boolean;
  options?: { value: string; label: string }[];
  defaultValue?: string;
  /** Bước nhập số (vd '1' cho số nguyên); mặc định 'any'. */
  step?: string;
  /** dot-2097: trần ký tự chuỗi gốc (oporder string tối đa 2 backend). */
  maxLength?: number;
}

function initialValues(fields: Field[]): Record<string, string> {
  return Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? '']));
}

/** dot-289: chặn trống bắt buộc + số âm/không hữu hạn bằng thông báo tiếng Việt
 * (form noValidate, không để validation gốc trình duyệt hiện theo locale).
 * dot-2097: số phân loại int32/decimal theo step (hex/scientific/lẻ/trần
 * qua numberFieldErrorKind); chuỗi quá maxLength gốc chặn trước confirm
 * thay lỗi backend mờ (oporder >2 ký tự). */
function validateFields(fields: Field[], values: Record<string, string>): string | null {
  const missing = fields.find((f) => f.required && !(values[f.name] ?? '').trim());
  if (missing) return `Vui lòng nhập ${missing.label}`;
  const badNum = fields
    .map((f) => ({ f, kind: f.type === 'number' ? numberFieldErrorKind(f.step, values[f.name] ?? '') : null }))
    .find((x) => x.kind !== null);
  if (badNum?.kind) return numberFieldErrorMessage(badNum.f.label, badNum.kind);
  const tooLong = fields.find(
    (f) => f.maxLength !== undefined && (values[f.name] ?? '').length > f.maxLength,
  );
  if (tooLong) return `Trường ${tooLong.label} tối đa ${tooLong.maxLength} ký tự`;
  return null;
}

const inputCls =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none';
const btnCls =
  'rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50';
const btnGhostCls =
  'rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50';

function FieldControl({ f, value, onChange, required }: {
  f: Field; value: string; onChange: (v: string) => void; required?: boolean;
}) {
  if (f.type === 'select') {
    // dot-1961: mã gõ tay trước khi danh mục tải xong không khớp
    // option nào thì select hiện trống mà state vẫn gửi mã đó —
    // resolveSelectDisplay hiện đúng giá trị đang giữ (khớp
    // trim/hoa-thường hiện tên danh mục, mã lạ hiện chưa xác minh),
    // state/payload/filter không đổi.
    const { options, displayValue } = resolveSelectDisplay(f.options ?? [], value);
    return (
      <select className={inputCls} required={required} value={displayValue} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  }
  return (
    <input
      className={inputCls}
      type={f.type ?? 'text'}
      min={f.type === 'number' ? 0 : undefined}
      step={f.type === 'number' ? (f.step ?? 'any') : undefined}
      maxLength={f.maxLength}
      placeholder={f.placeholder}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}


export function DataTable({ columns, rows }: { columns: Column[]; rows: Row[] }) {
  if (rows.length === 0) {
    return <p className="py-4 text-sm text-slate-500">Không có dữ liệu.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            {columns.map((c) => (
              <th key={c.key} className="px-2 py-2 font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={orRowKey(r, i)} className="border-b border-slate-100">
              {columns.map((c) => (
                <td key={c.key} className="px-2 py-2 align-top">
                  {columnCellText(c, r[c.key], cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface GridData {
  rows: Row[];
  total: number;
  page: number;
  records: number;
}

// dot-2181 (partial-fix134, verify174): bỏ lọc lặng/fallback/
// Math.max của dot-2111, fail-closed theo spec trực tiếp OR.API
// (BFF /api/or/parity trả {ok:true,data} nguyên văn; mọi endpoint
// GridPanel/CatalogPanel hoặc trả mảng trần IList<VO> object —
// ORPatient/ORPatList, SysChargeTemplate/GetDicChargeItems,
// BaseData/GetFloatStaffList — hoặc {rows,total,page,records}:
// ParityPaging.PageResult {rows,total:p.total,page,records:
// p.records} (GetPagintionListForRegistration,
// ChargeTemplate_GetGridJson, catalog GetPagintionList) hay
// anonymous total=records=list.Count, page=1 (OpArrangement/
// GetGridList, OpApply/GetPatGridList, GetGridListOP). Pagination.cs
// int: total/records >= 0, page >= 1, records >= rows.length và
// records = 0 <=> total = 0. Trước đây data null/chuỗi/thiếu rows,
// dòng rác bị lọc, total/page/records hỏng lùi fallback, records <
// rows.length nâng bằng Math.max đều thành lưới rỗng/thiếu/tổng/
// trang giả. Lệch spec -> ném lỗi tường minh để GridPanel.load hiện
// error sẵn có (mẫu or-api dot-2179); [] thật, rỗng 0/0 và trang
// vượt cuối (rows rỗng, records > 0) giữ nguyên.
export function normalizeOrGrid(data: unknown): GridData {
  const bad = () => new Error('Dữ liệu lưới trả về không đúng định dạng');
  const objectRows = (v: unknown): Row[] => {
    if (!Array.isArray(v)) throw bad();
    for (const row of v) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw bad();
    }
    return v as Row[];
  };
  if (Array.isArray(data)) {
    const rows = objectRows(data);
    return { rows, total: rows.length, page: 1, records: rows.length };
  }
  if (!data || typeof data !== 'object') throw bad();
  const d = data as {
    rows?: unknown; total?: unknown; page?: unknown; records?: unknown;
  };
  const rows = objectRows(d.rows);
  const count = (v: unknown, min: number): number => {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < min) throw bad();
    return v;
  };
  const total = count(d.total, 0);
  const page = count(d.page, 1);
  const records = count(d.records, 0);
  if (records < rows.length) throw bad();
  if ((records === 0) !== (total === 0)) throw bad();
  return { rows, total, page, records };
}

/** Bảng đọc thật qua 1 endpoint parity, có lọc + phân trang server. */
export function GridPanel({
  title,
  endpoint,
  columns,
  filters = [],
  buildParams,
  pageSize = 20,
}: {
  title: string;
  endpoint: string;
  columns: Column[];
  filters?: Field[];
  buildParams?: (values: Record<string, string>, page: number) => Record<string, unknown>;
  pageSize?: number;
}) {
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(filters));
  // dot-1933: bộ lọc ĐÃ áp dụng (lần load gần nhất) tách khỏi ô nhập
  // đang gõ dở — phân trang/Tải lại trước đây load(values, ...) nên sửa
  // filter chưa bấm Tìm rồi bấm Trang sau là nhảy sang trang 2 của bộ
  // lọc mới (bỏ qua trang 1, total đổi giữa chừng), lệch mẫu
  // appliedKeyword/appliedQ ở Users/Staff/DrugUsage. Chỉ submit Tìm
  // (và load đầu) mới cập nhật appliedValues qua load().
  const [appliedValues, setAppliedValues] = useState<Record<string, string>>(() => initialValues(filters));
  const [grid, setGrid] = useState<GridData | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(
    async (vals: Record<string, string>, p: number) => {
      const seq = ++seqRef.current;
      setAppliedValues(vals);
      setLoading(true);
      setError(null);
      try {
        // dot-1805: filter đọc đệm khoảng trắng gửi trần upstream
        // (keyword '   '/mã ' abc ' lọc 0 dòng oan) -> trim trước
        // buildParams; ActionForm ghi không qua đường này.
        const cleanVals = trimmedFieldValues(vals);
        const params = buildParams
          ? buildParams(cleanVals, p)
          : { ...cleanVals, page: p, rows: pageSize };
        const data = await callParity(endpoint, params);
        if (seq !== seqRef.current) return;
        setGrid(normalizeOrGrid(data));
        setPage(p);
      } catch (e) {
        if (seq !== seqRef.current) return;
        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
        setGrid(null);
      } finally {
        if (seq === seqRef.current) setLoading(false);
      }
    },
    [endpoint, buildParams, pageSize],
  );

  useEffect(() => {
    void load(initialValues(filters), 1);
  }, [endpoint]);

  const totalPages = grid ? Math.max(1, Math.ceil((grid.records || grid.total) / pageSize)) : 1;

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {filters.length > 0 && (
        <form
          noValidate
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const invalid = validateFields(filters, values);
            if (invalid) { setError(invalid); return; }
            void load(values, 1);
          }}
        >
          {filters.map((f) => (
            <label key={f.name} className="min-w-40 flex-1 text-sm text-slate-600">
              {f.label}
              <FieldControl f={f} value={values[f.name] ?? ''} onChange={(v) => setValues({ ...values, [f.name]: v })} />
            </label>
          ))}
          <button type="submit" className={btnCls} disabled={loading}>
            Tìm kiếm
          </button>
        </form>
      )}
      {loading && <p className="py-4 text-sm text-slate-500">Đang tải dữ liệu thật…</p>}
      {error && (
        <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      {!loading && grid && (
        <>
          <p className="mt-3 text-sm text-slate-500">
            Tổng {grid.records || grid.total} dòng — trang {page}/{totalPages}
          </p>
          {/* dot-1682: endpoint tra toan bo dong thi slice theo trang; server-paged giu nguyen. */}
          <DataTable columns={columns} rows={gridPageRows(grid.rows, page, pageSize, grid.records || grid.total)} />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className={btnGhostCls}
              disabled={loading || page <= 1}
              onClick={() => void load(appliedValues, page - 1)}
            >
              Trang trước
            </button>
            <button
              type="button"
              className={btnGhostCls}
              disabled={loading || page >= totalPages}
              onClick={() => void load(appliedValues, page + 1)}
            >
              Trang sau
            </button>
            <button type="button" className={btnGhostCls} disabled={loading} onClick={() => void load(appliedValues, page)}>
              Tải lại
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/** Form ghi thật qua 1 endpoint parity (xác nhận trước khi gửi). */
export function ActionForm({
  title,
  endpoint,
  fields,
  submitLabel,
  buildParams,
  confirmText,
  onSuccess,
}: {
  title: string;
  endpoint: string;
  fields: Field[];
  submitLabel: string;
  buildParams: (values: Record<string, string>) => Record<string, unknown>;
  confirmText?: string;
  onSuccess?: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(fields));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <form
        noValidate
        className="mt-3 grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const invalid = validateFields(fields, values);
          if (invalid) { setError(invalid); setMessage(null); return; }
          if (confirmText && !window.confirm(confirmText)) return;
          setBusy(true);
          setMessage(null);
          setError(null);
          try {
            const data = await callParity<{ message?: string; applyno?: string; ssxh?: string }>(
              endpoint,
              buildParams(values),
            );
            // dot-1615: phần message/số đơn/số đăng ký rỗng/toàn khoảng
            // trắng bị bỏ thay vì lọt qua filter(Boolean).
            setMessage(actionSuccessText(data?.message, data?.applyno, data?.ssxh));
            onSuccess?.();
          } catch (err) {
            setError(friendlyErrorMessage(err, 'Thao tác thất bại'));
          } finally {
            setBusy(false);
          }
        }}
      >
        {fields.map((f) => (
          <label key={f.name} className="text-sm text-slate-600">
            {f.label}
            {f.required ? ' *' : ''}
            <FieldControl f={f} required={f.required} value={values[f.name] ?? ''} onChange={(v) => setValues({ ...values, [f.name]: v })} />
          </label>
        ))}
        <div className="sm:col-span-2">
          <button type="submit" className={btnCls} disabled={busy}>
            {busy ? 'Đang gửi…' : submitLabel}
          </button>
        </div>
      </form>
      {message && (
        <p className="mt-3 rounded-md border border-teal-300 bg-teal-50 px-3 py-2 text-sm text-teal-900">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}

/** Tra cứu 1 bản ghi qua endpoint parity, hiện bảng trường/giá trị. */
export function LookupPanel({
  title,
  endpoint,
  fields,
  buildParams,
  columns,
  nestedSections,
}: {
  title: string;
  endpoint: string;
  fields: Field[];
  buildParams: (values: Record<string, string>) => Record<string, unknown>;
  columns?: Column[];
  /** dot-1371: mảng lồng nghiệp vụ (ss/SysList) hiện thành bảng con whitelist. */
  nestedSections?: LookupNestedSection[];
}) {
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(fields));
  const [result, setResult] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // dot-2040: cột tự động chỉ hiện 8 cột đầu — giữ tổng số cột để ghi rõ
  // phần bị cắt thay vì cắt im lặng (cột tường minh không bị cắt).
  const autoKeys = Array.isArray(result) ? Object.keys((result[0] as Row) ?? {}) : [];

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <form
        noValidate
        className="mt-3 flex flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const invalid = validateFields(fields, values);
          if (invalid) { setError(invalid); setResult(null); return; }
          setBusy(true);
          setError(null);
          setResult(null);
          try {
            // dot-1805: khóa tra cứu đệm khoảng trắng (keyValue/zyh
            // ' abc ') khớp trần upstream -> không thấy bản ghi oan.
            setResult(await callParity(endpoint, buildParams(trimmedFieldValues(values))));
          } catch (err) {
            setError(friendlyErrorMessage(err, 'Không tra cứu được'));
          } finally {
            setBusy(false);
          }
        }}
      >
        {fields.map((f) => (
          <label key={f.name} className="min-w-40 flex-1 text-sm text-slate-600">
            {f.label}
            <FieldControl f={f} required={f.required} value={values[f.name] ?? ''} onChange={(v) => setValues({ ...values, [f.name]: v })} />
          </label>
        ))}
        <button type="submit" className={btnCls} disabled={busy}>
          Tra cứu
        </button>
      </form>
      {error && (
        <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      {result !== null && result !== undefined && (
        <div className="mt-3">
          {Array.isArray(result) ? (
            <>
              <DataTable
                columns={
                  columns ?? autoKeys.slice(0, 8).map((k) => ({ key: k, label: fieldLabel(k) }))
                }
                rows={result as Row[]}
              />
              {!columns && autoKeys.length > 8 ? (
                <p className="mt-1 text-xs text-slate-500">
                  Hiển thị 8 cột đầu trên tổng {autoKeys.length} cột dữ liệu gốc.
                </p>
              ) : null}
            </>
          ) : typeof result === 'object' ? (
            <>
              <DataTable
                columns={[
                  { key: 'field', label: 'Trường' },
                  { key: 'value', label: 'Giá trị' },
                ]}
                rows={
                  columns
                    ? lookupObjectRows(result as Row, columns, cell)
                    : Object.entries(result as Row)
                        .filter(([, v]) => !isEmptyCellValue(v) && typeof v !== 'object')
                        .map(([k, v]) => ({ field: fieldLabel(k), value: cell(v, k) }))
                }
              />
              {(nestedSections ?? []).map((section) => {
                const rows = lookupNestedRows(result as Row, section);
                if (rows.length === 0) return null;
                return (
                  <div key={section.key} className="mt-4">
                    <h3 className="text-sm font-semibold text-slate-900">{section.title}</h3>
                    <DataTable columns={section.columns} rows={rows} />
                  </div>
                );
              })}
            </>
          ) : (
            <p className="text-sm">{cell(result)}</p>
          )}
        </div>
      )}
    </section>
  );
}

/** Danh mục gốc: bảng + form thêm/sửa + xóa (đúng CRUD controller gốc). */
export function CatalogPanel({
  title,
  base,
  columns,
  formFields,
}: {
  title: string;
  base: string;
  columns: Column[];
  formFields: Field[];
}) {
  const [reloadKey, setReloadKey] = useState(0);
  return (
    <div>
      <GridPanel
        key={reloadKey}
        title={title}
        endpoint={`${base}/GetPagintionList`}
        columns={columns}
        filters={[{ name: 'keyword', label: 'Từ khóa', placeholder: 'Mã hoặc tên' }]}
      />
      <ActionForm
        title={`Thêm / sửa ${title.toLowerCase()}`}
        endpoint={`${base}/submitForm`}
        submitLabel="Lưu"
        confirmText="Lưu bản ghi này vào dữ liệu thật?"
        fields={[
          { name: 'keyValue', label: 'Mã bản ghi (để trống khi thêm mới)', placeholder: 'Mã bản ghi khi sửa' },
          ...formFields,
        ]}
        buildParams={(v) => {
          const { keyValue, ...entity } = v;
          return { keyValue: keyValue || null, entity };
        }}
        onSuccess={() => setReloadKey((k) => k + 1)}
      />
      <ActionForm
        title={`Xóa ${title.toLowerCase()}`}
        endpoint={`${base}/DeleteData`}
        submitLabel="Xóa"
        confirmText="Xóa bản ghi này khỏi dữ liệu thật?"
        fields={[{ name: 'keyValue', label: 'Mã bản ghi', required: true }]}
        buildParams={(v) => ({ keyValue: v.keyValue })}
        onSuccess={() => setReloadKey((k) => k + 1)}
      />
      <button type="button" className={`${btnGhostCls} mt-4`} onClick={() => setReloadKey(reloadKey + 1)}>
        Tải lại danh mục
      </button>
    </div>
  );
}
