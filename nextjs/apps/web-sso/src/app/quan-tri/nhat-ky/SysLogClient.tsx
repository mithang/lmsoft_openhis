'use client';

/** dot-193 — lưới nhật ký Sys_Log SSO qua BFF sso-admin (mẫu web-emr SysLogGrid). */
import { useCallback, useEffect, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { btnCls, btnGhostCls, inputCls, labelCls, ssoAdmin } from '@/lib/sso-admin-client';
import { ssoAdminGridState, type SysLogRow } from '@/lib/sso-admin-shared';

interface Grid { rows: SysLogRow[]; total: number; page: number; records: number }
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

export function SysLogClient() {
  const [grid, setGrid] = useState<Grid | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await ssoAdmin<unknown>('GetSysLogGridJson', { keyword: applied, page, rows: PAGE_ROWS });
      // dot-2132: chốt shape lưới trước setGrid — rows không phải
      // mảng/dòng rác/count âm-lẻ từng vỡ render hoặc hiện thô;
      // sai shape hiện lỗi, không rỗng giả.
      const gridState = ssoAdminGridState<SysLogRow>(data, page);
      if (!gridState) throw new Error('Dữ liệu nhật ký trả về không đúng định dạng');
      setGrid(gridState);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được nhật ký'));
      setGrid(null);
    }
  }, [applied, page]);

  useEffect(() => { void load(); }, [load]);

  if (error) {
    return <div data-testid="sys-log-error"><ErrorState title="Không tải được nhật ký" description={error} onRetry={() => void load()} /></div>;
  }
  if (!grid) {
    return <div data-testid="sys-log-loading"><LoadingState label="Đang tải nhật ký thật…" /></div>;
  }
  return (
    <div data-testid="sys-log">
      <form
        className="mb-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => { e.preventDefault(); setPage(1); setApplied(keyword.trim()); }}
      >
        <label className={`${labelCls} min-w-[220px] grow`}>
          Tìm theo tài khoản
          <input
            data-testid="sys-log-search"
            className={inputCls}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: 000000"
          />
        </label>
        <button type="submit" className={btnCls}>Tìm kiếm</button>
      </form>
      <p className="mb-2 text-sm text-slate-600" data-testid="sys-log-count">
        Tổng số: {grid.records} dòng · trang {grid.page}/{Math.max(1, grid.total)}
      </p>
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
        rows={grid.rows}
        getRowKey={(r: SysLogRow, i: number) => r.id || String(i)}
        emptyTitle="Chưa có dòng nhật ký nào"
        emptyDescription="Nhật ký của tổ chức hiện đang trống hoặc không khớp từ khóa."
      />
      <nav aria-label="Phân trang" className="mt-4 flex items-center justify-between text-sm text-slate-700">
        <span>Trang {grid.page} trên {Math.max(1, grid.total)}</span>
        <span className="flex gap-2">
          <button type="button" className={btnGhostCls} disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
          <button type="button" className={btnGhostCls} disabled={page >= Math.max(1, grid.total)} onClick={() => setPage(page + 1)}>Sau</button>
        </span>
      </nav>
    </div>
  );
}
