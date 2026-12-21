'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import type { RoleRow, SsoAdminGrid, SysLogRow } from '@/lib/sso-admin';
import { ssoAdminGridState } from '@/lib/sso-admin-grid';

/**
 * Lưới nhật ký hệ thống + vai trò chỉ-đọc (dot-162) qua BFF /api/sso-admin
 * (BaseAPI api/ssoadmin GetSysLogGridJson/GetRoleGridJson, danh tính từ
 * session server-side). Tìm theo từ khóa + phân trang server-side; lỗi/rỗng
 * hiển thị trung thực, không dữ liệu giả.
 */

const inputCls =
  'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
const btnCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
const ghostCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50';
const PAGE_ROWS = 20;

function text(v: unknown): string {
  // dot-2049: như SsoAdminGrids MRQC dot-2047 — object/bool/trắng
  // không hiện '[object Object]'/'true'/trắng thô.
  if (v === null || v === undefined) return '—';
  // dot-2057: cột tên/mã/điểm/trạng thái mã hóa ở đây không có nhãn
  // bool/object — sai kiểu thành '—' như formatCellValue dùng chung,
  // không hiện JSON thô/Có-Không dưới nhãn không khớp.
  if (typeof v === 'boolean' || typeof v === 'object') return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'string' && /^[+-]?(Infinity|NaN)$/.test(v.trim())) return '—';
  return String(v).trim() === '' ? '—' : String(v);
}

function useSsoGrid<T>(action: string) {
  const [grid, setGrid] = useState<SsoAdminGrid<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await fetch('/api/sso-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, keyword: applied, page, rows: PAGE_ROWS }),
      });
      const json = (await r.json().catch(() => null)) as
        | { ok?: boolean; data?: SsoAdminGrid<T>; error?: string }
        | null;
      // dot-2132: envelope ok===true + chốt shape lưới (rows mảng
      // object thật, total/page/records nguyên an toàn) — trước đây
      // ok truthy ('false')/rows rác/count âm-lẻ setGrid trần.
      const gridState = r.ok && json?.ok === true ? ssoAdminGridState<T>(json.data, page) : null;
      if (!gridState) {
        throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Không tải được dữ liệu (HTTP ${r.status})`);
      }
      setGrid(gridState);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      setGrid(null);
    }
  }, [action, applied, page]);

  useEffect(() => { void load(); }, [load]);
  return { grid, error, keyword, setKeyword, applied, setApplied, page, setPage, load };
}

function GridChrome<T>({
  testId, searchLabel, searchPlaceholder, state, children,
}: {
  testId: string;
  searchLabel: string;
  searchPlaceholder: string;
  state: ReturnType<typeof useSsoGrid<T>>;
  children: React.ReactNode;
}) {
  const { grid, error, keyword, setKeyword, setApplied, page, setPage, load } = state;
  if (error) {
    return (
      <div data-testid={`${testId}-error`}>
        <ErrorState title="Không tải được dữ liệu" description={error} onRetry={() => void load()} />
      </div>
    );
  }
  if (!grid) {
    return (
      <div data-testid={`${testId}-loading`}>
        <LoadingState label="Đang tải dữ liệu thật…" />
      </div>
    );
  }
  return (
    <div data-testid={testId}>
      <form
        className="mb-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => { e.preventDefault(); setPage(1); setApplied(keyword.trim()); }}
      >
        <label className="flex min-w-[220px] grow flex-col gap-1 text-sm font-medium text-slate-800">
          {searchLabel}
          <input
            data-testid={`${testId}-search`}
            className={inputCls}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={searchPlaceholder}
          />
        </label>
        <button type="submit" className={btnCls}>Tìm kiếm</button>
      </form>
      <p className="mb-2 text-sm text-slate-600" data-testid={`${testId}-count`}>
        Tổng số: {grid.records} dòng · trang {grid.page}/{Math.max(1, grid.total)}
      </p>
      {children}
      <nav aria-label="Phân trang" className="mt-4 flex items-center justify-between text-sm text-slate-700">
        <span>Trang {grid.page} trên {Math.max(1, grid.total)}</span>
        <span className="flex gap-2">
          <button type="button" className={ghostCls} disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
          <button type="button" className={ghostCls} disabled={page >= Math.max(1, grid.total)} onClick={() => setPage(page + 1)}>Sau</button>
        </span>
      </nav>
    </div>
  );
}

/** Nhật ký hệ thống Sys_Log (lọc keyword theo Account như lưới gốc). */
export function SysLogGrid() {
  const state = useSsoGrid<SysLogRow>('GetSysLogGridJson');
  return (
    <GridChrome
      testId="sys-log"
      searchLabel="Tìm theo tài khoản"
      searchPlaceholder="Ví dụ: 000000"
      state={state}
    >
      <AppTable
        caption="Nhật ký hệ thống"
        columns={[
          { key: 'date', header: 'Thời gian', render: (r: SysLogRow) => (r.date ? formatCellValue(r.date, 'date') : '—') },
          { key: 'account', header: 'Tài khoản', render: (r: SysLogRow) => text(r.account) },
          { key: 'nickName', header: 'Họ tên', render: (r: SysLogRow) => text(r.nickName) },
          { key: 'moduleName', header: 'Mô-đun', render: (r: SysLogRow) => text(r.moduleName) },
          { key: 'type', header: 'Loại', render: (r: SysLogRow) => text(r.type) },
          { key: 'ip', header: 'Địa chỉ IP', render: (r: SysLogRow) => text(r.ipAddress) },
          { key: 'result', header: 'Kết quả', render: (r: SysLogRow) => (r.result === true ? 'Thành công' : r.result === false ? 'Thất bại' : '—') },
          { key: 'desc', header: 'Mô tả', render: (r: SysLogRow) => text(r.description) },
        ]}
        rows={state.grid?.rows ?? []}
        getRowKey={(r: SysLogRow, i: number) => r.id || String(i)}
        emptyTitle="Chưa có dòng nhật ký nào"
        emptyDescription="Nhật ký của tổ chức hiện đang trống hoặc không khớp từ khóa."
      />
    </GridChrome>
  );
}

/** Vai trò hệ thống chỉ-đọc (thêm/sửa/xóa + gán quyền ở cổng SSO). */
export function RoleGrid() {
  const state = useSsoGrid<RoleRow>('GetRoleGridJson');
  return (
    <GridChrome
      testId="role-grid"
      searchLabel="Tìm vai trò (tên / mã)"
      searchPlaceholder="Ví dụ: Quản trị"
      state={state}
    >
      <AppTable
        caption="Danh sách vai trò hệ thống"
        columns={[
          { key: 'name', header: 'Tên vai trò', render: (r: RoleRow) => text(r.name) },
          { key: 'code', header: 'Mã', render: (r: RoleRow) => text(r.code) },
          { key: 'desc', header: 'Mô tả', render: (r: RoleRow) => text(r.description) },
          { key: 'px', header: 'Thứ tự', render: (r: RoleRow) => text(r.px) },
          { key: 'zt', header: 'Trạng thái', render: (r: RoleRow) => (r.zt === '1' ? 'Đang hoạt động' : r.zt === '0' ? 'Ngừng' : text(r.zt)) },
        ]}
        rows={state.grid?.rows ?? []}
        getRowKey={(r: RoleRow, i: number) => r.id || String(i)}
        emptyTitle="Chưa có vai trò nào"
        emptyDescription="Danh sách vai trò hiện đang trống hoặc không khớp từ khóa."
      />
    </GridChrome>
  );
}
