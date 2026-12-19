'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import type { SysUserRow } from '@/lib/menu-admin';

const PAGE_SIZE = 5;
const SEARCH_DEBOUNCE_MS = 300;

interface UsersResponse {
  ok: boolean;
  data?: SysUserRow[];
  total?: number;
  page?: number;
  totalPages?: number;
  error?: string;
}

/**
 * Lưới người dùng — tìm theo keyword + phân trang server (dot-63 #85, mục 6).
 * Gọi BFF `/api/quan-tri/nguoi-dung` khi đổi trang và sau khi ngừng gõ từ khóa
 * (debounce, dot-1138 theo dot-1126); dữ liệu ban đầu do server truyền vào.
 */
export function SysUserClient({
  initialRows,
  initialTotal,
}: {
  initialRows: SysUserRow[];
  initialTotal: number;
}) {
  const [rows, setRows] = useState<SysUserRow[]>(initialRows);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(Math.max(1, Math.ceil(initialTotal / PAGE_SIZE)));
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (nextPage: number, nextKeyword: string) => {
    const seq = ++seqRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/quan-tri/nguoi-dung?page=${nextPage}&rows=${PAGE_SIZE}&keyword=${encodeURIComponent(nextKeyword)}`,
        { signal: controller.signal },
      );
      const json = (await res.json()) as UsersResponse;
      if (seq !== seqRef.current) return;
      if (!res.ok || !json.ok || !json.data) throw new Error(json.error ?? `Lỗi ${res.status}`);
      setRows(json.data);
      setTotal(json.total ?? 0);
      setPage(json.page ?? nextPage);
      setTotalPages(json.totalPages ?? 1);
    } catch (e) {
      // Request cũ bị hủy khi có request mới hơn: không hiện lỗi, không xóa rows.
      if (seq !== seqRef.current || (e instanceof DOMException && e.name === 'AbortError')) return;
      setError(friendlyErrorMessage(e, 'Không tải được danh sách người dùng'));
      setRows([]);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  // Hủy timer debounce + request đang chạy khi unmount.
  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      seqRef.current += 1;
      abortRef.current?.abort();
    },
    [],
  );

  function onSearch(value: string) {
    setKeyword(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    // Hiện "Đang tải…" ngay trong lúc chờ debounce để không hiện total cũ
    // như thể đã khớp từ khóa mới; load() sẽ tắt loading khi xong.
    setLoading(true);
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      void load(1, value.trim());
    }, SEARCH_DEBOUNCE_MS);
  }

  function onPage(nextPage: number) {
    // Đổi trang fetch ngay với từ khóa hiện tại; hủy search đang chờ debounce
    // để timer cũ không ghi đè trang vừa chọn.
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    void load(nextPage, keyword.trim());
  }

  return (
    <div className="mt-4">
      <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
        Tìm người dùng (tài khoản / tên / mã nhân viên)
        <input
          data-testid="users-search"
          value={keyword}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Ví dụ: bacsi"
          className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
        />
      </label>
      <p className="mt-2 text-sm text-slate-600" data-testid="users-count">
        {loading
          ? 'Đang tải…'
          : error
            ? `Lỗi: ${error}`
            : `Tìm thấy ${total} người dùng${keyword.trim() ? ` khớp từ khóa “${keyword.trim()}”` : ''} — trang ${page} / ${totalPages} (${PAGE_SIZE}/trang)`}
      </p>
      <div className="mt-2" data-testid="users-table">
        <AppTable
          caption="Danh sách người dùng hệ thống"
          columns={[
            { key: 'account', header: 'Tài khoản', render: (r) => r.account },
            { key: 'name', header: 'Tên', render: (r) => r.name ?? '—' },
            { key: 'gh', header: 'Mã NV', render: (r) => r.gh ?? '—' },
            { key: 'department', header: 'Khoa / Phòng', render: (r) => r.departmentName ?? r.departmentCode ?? '—' },
            { key: 'locked', header: 'Khóa', render: (r) => (r.locked ? 'Đã khóa' : 'Không') },
            { key: 'zt', header: 'Trạng thái', render: (r) => (r.zt === '1' ? 'Đang dùng' : r.zt ?? '—') },
            { key: 'org', header: 'Cơ sở', render: (r) => r.organizeName ?? r.organizeId ?? '—' },
          ]}
          rows={rows}
          getRowKey={(r) => r.id}
          emptyTitle="Không tìm thấy người dùng nào"
          emptyDescription="Thử từ khóa khác — tìm theo tài khoản, tên hoặc mã nhân viên."
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="users-prev"
          disabled={page <= 1 || loading}
          onClick={() => onPage(page - 1)}
          className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 disabled:opacity-50"
        >
          ← Trang trước
        </button>
        <span className="text-sm text-slate-600" data-testid="users-page">
          Trang {page} / {totalPages}
        </span>
        <button
          type="button"
          data-testid="users-next"
          disabled={page >= totalPages || loading}
          onClick={() => onPage(page + 1)}
          className="min-h-[44px] rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 disabled:opacity-50"
        >
          Trang sau →
        </button>
      </div>
    </div>
  );
}
