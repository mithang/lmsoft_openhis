'use client';

import { useEffect, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';
import { cisWorkspaceColumns } from '@/lib/cis-sensitive';
import { fieldLabel, formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { cleanSearchFilters, errorText, safeCount, workspaceCellArg, workspaceCellText } from '@/lib/text-normalize';

/**
 * dot-148: workspace dữ liệu thật cho trang CIS — form đúng tên tham số gốc,
 * gọi BFF /api/cis/invoke → domain gốc CIS, grid render cột từ dữ liệu thật.
 * Lỗi backend hiện nguyên văn (không dữ liệu giả).
 */
export function CisWorkspace({ slug }: { slug: string }) {
  // dot-1652: slug 'constructor' lấy hàm prototype làm cfg rồi vỡ
  // render cfg.fields; slug lạ phải là không có workspace.
  const cfg = Object.hasOwn(CIS_WORKSPACES, slug.trim())
    ? CIS_WORKSPACES[slug.trim()]
    : undefined;
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries((cfg?.fields ?? []).filter((f) => f.defaultValue !== undefined).map((f) => [f.name, f.defaultValue as string])));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);

  // dot-1631: tải tự động + tra cứu tay song song, response cũ về
  // muộn ghi đè kết quả mới như các search đã có seqRef.
  const seqRef = useRef(0);
  async function load(args: Record<string, unknown>) {
    if (!cfg) return;
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/cis/invoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service: cfg.service, method: cfg.method, args: { rows: 20, page: 1, ...args } }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: unknown }
        | null;
      if (!res.ok || json?.ok !== true) {
        throw new Error(errorText('Lỗi tải dữ liệu', json?.error));
      }
      if (seq !== seqRef.current) return;
      const d = json.data as { rows?: unknown; records?: number } | unknown[];
      // dot-1662: data vô hướng false/0/'' từng thành danh sách
      // rỗng như không có dữ liệu; chỉ null/undefined mới rỗng.
      const list = Array.isArray(d)
        ? d
        : Array.isArray(d?.rows)
          ? (d.rows as unknown[])
          : d !== null && d !== undefined
            ? [d]
            : [];
      setRows(list.map((r) => (r && typeof r === 'object' ? (r as Record<string, unknown>) : { value: r })));
      // dot-1619: records âm/thập phân/nhỏ hơn số dòng hiện thô.
      setTotal(
        !Array.isArray(d) ? safeCount(d?.records, list.length) : list.length,
      );
    } catch (e) {
      if (seq === seqRef.current) {
        setError(friendlyErrorMessage(e, 'Không kết nối được máy chủ'));
        setRows(null);
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  useEffect(() => {
    // dot-1640: đổi slug từng giữ values/rows của workspace cũ
    // trong lúc tải (submit gửi filter trang trước sang trang này).
    const defaults = Object.fromEntries((cfg?.fields ?? []).filter((f) => f.defaultValue !== undefined).map((f) => [f.name, f.defaultValue as string]));
    setValues(defaults);
    setRows(null);
    setTotal(null);
    void load(defaults);
    // dot-2005: bỏ comment disable exhaustive-deps — repo không có
    // plugin react-hooks nên disable rule không tồn tại làm build
    // lint đỏ. Dep cố ý chỉ [slug]: cfg/load suy từ slug, thêm load
    // (tạo lại mỗi render) sẽ tải lặp vô hạn.
  }, [slug]);

  if (!cfg) return null;
  // dot-1336: lọc denylist cột nhạy cảm/kỹ thuật trước slice(0, 10)
  // (BFF invokeCis đã strip payload; đây là phòng thủ chiều sâu ở FE).
  const cols = cisWorkspaceColumns(rows);

  return (
    // dot-227: bảng rộng cuộn trong khung overflow-x-auto riêng; clip ở gốc
    // workspace để Firefox không cộng thanh cuộn ngang của bảng vào
    // scrollWidth của trang (mobile 390px từng đo 405px).
    <div className="mt-4 min-w-0 max-w-full overflow-x-clip">
      <p className="text-sm text-slate-600">
        Dữ liệu thật từ nghiệp vụ gốc CIS.
      </p>
      <form
        className="mt-3 flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        onSubmit={(e) => {
          e.preventDefault();
          // dot-1578: filter trắng bỏ, đệm trim trước khi gửi invoke.
          void load(cleanSearchFilters(values));
        }}
      >
        {cfg.fields.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {cfg.fields.map((f, fi) => (
              <label key={`${f.name}-${fi}`} className="flex flex-col gap-1 text-sm font-medium text-slate-800">
                {f.label}
                {f.options ? (
                  <select
                    name={f.name}
                    aria-label={f.label}
                    value={values[f.name] ?? ''}
                    onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                    className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
                  >
                    {f.options.map((o, oi) => <option key={`${o.value}-${oi}`} value={o.value}>{o.label}</option>)}
                  </select>
                ) : (
                  <input
                    name={f.name}
                    aria-label={f.label}
                    type={f.type === 'date' ? 'date' : 'text'}
                    value={values[f.name] ?? ''}
                    onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                    className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
                  />
                )}
              </label>
            ))}
          </div>
        )}
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tải…' : 'Tra cứu'}
          </AppButton>
        </div>
      </form>
      {error && (
        <p role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {rows && (
        <div className="mt-3 overflow-x-auto rounded-md border border-slate-200 bg-white">
          <p className="border-b border-slate-200 px-3 py-2 text-sm text-slate-600">
            {total ?? rows.length} bản ghi (hiển thị {rows.length})
          </p>
          {rows.length === 0 ? (
            <p className="px-3 py-4 text-sm text-slate-600">Không có dữ liệu.</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr>
                  {cols.map((c, ci) => (
                    <th key={`${c}-${ci}`} className="border-b border-slate-200 px-3 py-2 font-medium text-slate-700">{fieldLabel(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    {cols.map((c, ci) => {
                      // dot-1578: ô trống/trắng hiện '—', đệm trim. dot-1913: cột ngày/tên/mã chứng minh được (workspaceCellArg) boolean/mảng/object sai kiểu -> '—'; cột boolean/mảng thật + cột lạ giữ nguyên, không blanket. dot-1931: truyền slug để xb/zt chỉ chuẩn hoá ở workspace VO string.
                      // dot-2040: ô truncate 240px trước đây cắt im lặng không
                      // xem được phần còn lại — title hiện đủ text như EmrUi.
                      // dot-2058: Paralist mảng {p} thật hiện tên tham số;
                      // cột còn lại formatCellValue như cũ.
                      const text = workspaceCellText(r[c], c) ?? formatCellValue(workspaceCellArg(r[c], c, slug), c);
                      return (
                        <td key={`${c}-${ci}`} className="max-w-[240px] truncate px-3 py-2 text-slate-800" title={text}>
                          {text}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
