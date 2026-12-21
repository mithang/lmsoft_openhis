'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { firstNonEmptyText, plainCellText } from '@/lib/or-lookup';

/**
 * Bảng nhân viên chỉ-đọc qua BFF GET /api/nhan-vien (API.Manage
 * HisDoctorQuery, dot-125 #137). Mỗi dòng là một chức vụ của một người —
 * cùng một người có thể xuất hiện nhiều dòng (demo: 14 dòng / 6 người).
 * Không nút thêm/sửa/xóa (chờ quyết ghi #1).
 */
export interface StaffRow {
  code: string | null;
  name: string | null;
  position: string | null;
  title: string | null;
  deptRole: string | null;
  hisCode: string | null;
  phone: string | null;
}

interface ListResponse {
  ok?: boolean;
  data?: StaffRow[];
  total?: number;
  distinctPeople?: number;
  upstreamTotal?: number;
  error?: string;
}

/**
 * dot-2104 (partial-fix59): như usersPageState — dòng không-object
 * crash render, distinctPeople/upstreamTotal Infinity/âm/lẻ hiện
 * thô. BFF staff.ts: total = rows.length (không phân trang),
 * distinctPeople <= rows, upstreamTotal >= rows; ngoài các cận đó
 * là rác -> lùi số dòng thật/0 như fallback cũ.
 */
export function staffPageState(
  data: unknown,
  distinctPeople: unknown,
  upstreamTotal: unknown,
): { rows: StaffRow[]; total: number; distinctPeople: number; upstreamTotal: number } {
  const rows = Array.isArray(data)
    ? data.filter(
        (r): r is StaffRow => !!r && typeof r === 'object' && !Array.isArray(r),
      )
    : [];
  const count = (v: unknown): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null;
  const distinct = count(distinctPeople);
  const upstream = count(upstreamTotal);
  return {
    rows,
    total: rows.length,
    distinctPeople: distinct !== null && distinct <= rows.length ? distinct : 0,
    upstreamTotal: upstream !== null ? Math.max(upstream, rows.length) : rows.length,
  };
}

function text(v: unknown): string {
  // dot-1556: helper chung plainCellText (dot-1551) — text() cục bộ cũ
  // lọt toàn khoảng trắng, lệch 2 trang người dùng đã sửa; giá trị thật
  // giữ nguyên văn, chỉ hiển thị.
  return plainCellText(v);
}

export function StaffClient() {
  const [rows, setRows] = useState<StaffRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [distinctPeople, setDistinctPeople] = useState(0);
  const [upstreamTotal, setUpstreamTotal] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');

  const load = useCallback(async () => {
    setRows(null);
    setLoadError(null);
    const params = new URLSearchParams();
    if (appliedKeyword.trim()) params.set('keyword', appliedKeyword.trim());
    try {
      const qs = params.toString();
      const r = await fetch(`/api/nhan-vien${qs ? `?${qs}` : ''}`, { credentials: 'same-origin' });
      const body = (await r.json().catch(() => null)) as ListResponse | null;
      if (!r.ok || body?.ok !== true || !Array.isArray(body.data)) {
        // dot-1634: error ''/toàn khoảng trắng qua ?? chặn fallback 401/HTTP.
        throw new Error(
          firstNonEmptyText(
            body?.error,
            r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`,
          ),
        );
      }
      const pageState = staffPageState(body.data, body.distinctPeople, body.upstreamTotal);
      setRows(pageState.rows);
      setTotal(pageState.total);
      setDistinctPeople(pageState.distinctPeople);
      setUpstreamTotal(pageState.upstreamTotal);
    } catch (e: unknown) {
      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    }
  }, [appliedKeyword]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loadError) {
    return (
      <div data-testid="nhan-vien-error">
        <ErrorState title="Không tải được danh sách nhân viên" description={loadError} onRetry={() => void load()} />
        <p className="mt-2 text-sm text-slate-600">
          Nguồn: danh sách nhân viên từ hệ thống gốc.
        </p>
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid="nhan-vien-loading">
        <LoadingState label="Đang tải danh sách nhân viên…" />
      </div>
    );
  }

  return (
    <div>
      <form
        className="mb-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setAppliedKeyword(keyword);
        }}
      >
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm theo mã / họ tên / chức vụ
          <input
            data-testid="nhan-vien-search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập mã nhân viên, họ tên hoặc chức vụ"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <button
          type="submit"
          data-testid="nhan-vien-search-btn"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800"
        >
          Tìm kiếm
        </button>
      </form>

      <p className="mb-2 text-sm text-slate-600" data-testid="nhan-vien-count">
        Tổng số: {total} / {upstreamTotal} dòng chức vụ · {distinctPeople} người
        {appliedKeyword.trim() ? ` — khớp từ khóa “${appliedKeyword.trim()}”` : ''}
      </p>

      <div data-testid="nhan-vien-table">
        <AppTable
          caption="Danh sách nhân viên theo chức vụ"
          columns={[
            { key: 'code', header: 'Mã nhân viên', render: (r: StaffRow) => <span className="font-mono text-[13px]">{text(r.code)}</span> },
            { key: 'name', header: 'Họ tên', render: (r: StaffRow) => text(r.name) },
            { key: 'position', header: 'Chức vụ / vị trí', render: (r: StaffRow) => text(r.position) },
            { key: 'title', header: 'Chức danh', render: (r: StaffRow) => text(r.title) },
            { key: 'deptRole', header: 'Vai trò khoa', render: (r: StaffRow) => text(r.deptRole) },
            { key: 'hisCode', header: 'Mã HIS', render: (r: StaffRow) => <span className="font-mono text-[13px]">{text(r.hisCode)}</span> },
            { key: 'phone', header: 'Điện thoại', render: (r: StaffRow) => text(r.phone) },
          ]}
          rows={rows}
          getRowKey={(row, i) => `${row.code ?? ''}-${row.position ?? ''}-${i}`}
          emptyTitle={appliedKeyword.trim() ? 'Không tìm thấy nhân viên nào' : 'Chưa có nhân viên nào'}
          emptyDescription={
            appliedKeyword.trim()
              ? 'Thử từ khóa khác.'
              : 'Danh sách nhân viên hiện đang trống.'
          }
        />
      </div>
    </div>
  );
}
