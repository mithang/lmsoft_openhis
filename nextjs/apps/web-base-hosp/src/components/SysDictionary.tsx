'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cellText } from '@/lib/sys-dictionary';

const PAGE_SIZE = 15;

/**
 * dot-2107 (partial-fix62): total/totalPages/typeCount/itemCount trần
 * còn sót mẫu dot-2104..2106 — Infinity/âm/lẻ/chuỗi/1e21 thành
 * tổng/trang giả, dòng null crash, loại object crash row.type.trim().
 * BFF paginateRows: total = rows.length, totalPages = ceil(total/15)
 * nên total chỉ nhận safe-integer >=0 (hỏng lùi dòng object thật, khi
 * đó mới tin totalPages safe-integer >=1 như mẫu supplier dot-2106),
 * totalPages suy lại từ total thật. Dòng loại phải có type chuỗi
 * không rỗng; dòng mục (không có type) giữ cho cellText guard.
 */
export function sysDictionaryPageState(
  data: unknown,
  total: unknown,
  totalPages: unknown,
  pageSize = PAGE_SIZE,
): { rows: Array<GroupSummary | DictItem>; total: number; totalPages: number } {
  const rows = Array.isArray(data)
    ? data.filter(
        (r): r is GroupSummary | DictItem =>
          !!r &&
          typeof r === 'object' &&
          !Array.isArray(r) &&
          (!('type' in r) ||
            (typeof (r as GroupSummary).type === 'string' &&
              (r as GroupSummary).type.trim() !== '')),
      )
    : [];
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const size = safeInt(pageSize, 1) ?? PAGE_SIZE;
  const validTotal = safeInt(total, 0);
  const guardedTotal = validTotal !== null ? Math.max(validTotal, rows.length) : rows.length;
  const derivedPages = Math.max(1, Math.ceil(guardedTotal / size));
  return {
    rows,
    total: guardedTotal,
    totalPages: validTotal !== null ? derivedPages : (safeInt(totalPages, 1) ?? derivedPages),
  };
}

/** dot-2107: đếm tổng toàn từ điển chỉ hiện khi safe-integer >=0. */
export function sysDictionaryCount(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : undefined;
}

interface GroupSummary {
  type: string;
  itemCount: number;
}

interface DictItem {
  name?: string | null;
  code?: string | number | boolean | null;
  zt?: string | number | boolean | null;
}

interface DictionaryResponse {
  ok: boolean;
  error?: string;
  found?: boolean;
  type?: string;
  data?: Array<GroupSummary | DictItem>;
  total?: number;
  totalPages?: number;
  typeCount?: number;
  itemCount?: number;
  source?: { endpoint: string };
}

/**
 * Từ điển dùng chung Base HOSP chỉ-đọc (dot-127 #140, copy mẫu PDS dot-121 #133) — dữ liệu thật qua BFF
 * /api/tu-dien (BaseAPI GetItemDetailsList, probe 72 loại / 388 mục).
 * Mức 1: bảng loại (mã hệ thống nguyên văn + số mục), tìm kiếm theo loại
 * hoặc tên/mã mục. Mức 2: bấm "Xem mục" → bảng mục {name, code, zt} của
 * loại đó. Phân trang server-side cả 2 mức; bảng cuộn ngang trong khung
 * để không tràn trang ở mobile. Không nút ghi — sửa từ điển chờ ghi #1.
 */
export function SysDictionary({ initialType = null }: { initialType?: string | null } = {}) {
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(initialType);
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<DictionaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(async (kw: string, type: string | null, p: number) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(p), pageSize: String(PAGE_SIZE) });
      if (type) qs.set('type', type);
      else if (kw) qs.set('keyword', kw);
      const r = await fetch(`/api/tu-dien?${qs}`);
      const json = (await r.json()) as DictionaryResponse;
      if (seq !== seqRef.current) return;
      if (json.ok !== true) {
        // dot-2107: error ''/trắng/object qua ?? chặn fallback/hiện thô.
        setError(
          typeof json.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'Không tải được từ điển dùng chung',
        );
        setRes(null);
      } else {
        const pageState = sysDictionaryPageState(json.data, json.total, json.totalPages);
        setRes({
          ...json,
          data: pageState.rows,
          total: pageState.total,
          totalPages: pageState.totalPages,
          typeCount: sysDictionaryCount(json.typeCount),
          itemCount: sysDictionaryCount(json.itemCount),
        });
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRes(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(applied, selectedType, page);
  }, [applied, selectedType, page, load]);

  const total = res?.total ?? 0;
  const totalPages = res?.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mt-4">
      {selectedType === null ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setApplied(keyword.trim());
          }}
        >
          <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-sm text-slate-700">
            Tìm kiếm loại từ điển hoặc tên/mã mục
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              data-testid="tu-dien-keyword"
              className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              placeholder="Ví dụ: XT_YP_TSSX hoặc tên mục…"
            />
          </label>
          <button
            type="submit"
            data-testid="tu-dien-search"
            className="min-h-[44px] rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Tìm
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="tu-dien-back"
            onClick={() => {
              setSelectedType(null);
              setPage(1);
            }}
            className="min-h-[44px] rounded-md bg-white px-3 py-2 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100"
          >
            ← Danh sách loại
          </button>
          <p className="text-sm text-slate-700">
            Loại: <span className="font-mono font-semibold text-slate-900">{selectedType}</span>
          </p>
        </div>
      )}

      <p className="mt-2 text-xs text-slate-500">
        Nguồn: từ điển hệ thống từ hệ thống gốc · chỉ đọc
        {res?.typeCount !== undefined && res?.itemCount !== undefined
          ? ` · toàn bộ từ điển ${res.typeCount} loại / ${res.itemCount} mục`
          : ''}
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-slate-600" data-testid="tu-dien-loading">
          Đang tải từ điển…
        </p>
      ) : error ? (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" data-testid="tu-dien-error">
          {error}
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-slate-700" data-testid="tu-dien-total">
            {selectedType === null
              ? `Tổng ${total} loại${applied ? ` khớp “${applied}”` : ''} · trang ${page}/${totalPages}`
              : `Tổng ${total} mục · trang ${page}/${totalPages}`}
          </p>
          <div className="mt-2 overflow-x-auto rounded-md ring-1 ring-slate-200">
            <table className="min-w-full bg-white text-left text-sm" data-testid="tu-dien-table">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {selectedType === null ? (
                    <>
                      <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">
                        Loại (mã hệ thống)
                      </th>
                      <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">Số mục</th>
                      <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">Mục</th>
                    </>
                  ) : (
                    <>
                      <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">Tên mục</th>
                      <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">Mã mục</th>
                      <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">
                        Trạng thái
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {selectedType === null
                  ? ((res?.data ?? []) as GroupSummary[]).map((row) => (
                      <tr key={row.type} className="border-b border-slate-100 last:border-0">
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-800">{row.type}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-800">
                          {sysDictionaryCount(row.itemCount) ?? '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          <button
                            type="button"
                            data-testid={`tu-dien-open-${row.type.trim()}`}
                            onClick={() => {
                              setSelectedType(row.type);
                              setPage(1);
                            }}
                            className="min-h-[44px] rounded-md bg-white px-3 py-2 text-sm font-medium text-teal-800 ring-1 ring-slate-300 hover:bg-slate-100"
                          >
                            Xem mục
                          </button>
                        </td>
                      </tr>
                    ))
                  : ((res?.data ?? []) as DictItem[]).map((row, i) => (
                      <tr key={i} className="border-b border-slate-100 last:border-0">
                        <td className="whitespace-nowrap px-3 py-2 text-slate-800">{cellText(row.name)}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-800">
                          {cellText(row.code)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-800">{cellText(row.zt, 'zt')}</td>
                      </tr>
                    ))}
                {(res?.data ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-4 text-center text-slate-500">
                      {selectedType === null ? 'Không có loại nào khớp.' : 'Loại này không có mục nào.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              data-testid="tu-dien-prev"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] rounded-md bg-white px-3 py-2 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100 disabled:opacity-50"
            >
              Trang trước
            </button>
            <button
              type="button"
              data-testid="tu-dien-next"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[44px] rounded-md bg-white px-3 py-2 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100 disabled:opacity-50"
            >
              Trang sau
            </button>
          </div>
        </>
      )}
    </div>
  );
}
