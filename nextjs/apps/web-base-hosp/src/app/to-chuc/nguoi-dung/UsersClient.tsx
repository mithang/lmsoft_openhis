'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';

/**
 * Dòng user thật qua BFF GET /api/nguoi-dung (BaseAPI POST api/sysuser/GetSysUserPage,
 * probe dot-56: 7 user, 14 field). BFF đã loại userPassword / userSecretkey.
 */
export interface UserRow {
  gh: string | null;
  name: string | null;
  departmentCode: string | null;
  departmentName: string | null;
  organizeId: string | null;
  organizeName: string | null;
  id: string | null;
  topOrganizeId: string | null;
  account: string | null;
  languageType: string | null;
  locked: boolean | null;
  zt: string | null;
}

interface ListResponse {
  ok?: boolean;
  data?: UserRow[];
  total?: number;
  error?: string;
}

function text(v: unknown): string {
  // dot-1941: ten/ma dem trang hien nguyen van, trang dem khong
  // thanh —; trim hien thi.
  const s = v === null || v === undefined ? '' : String(v).trim();
  return s ? s : '—';
}

/** Trạng thái khóa — chỉ ghi đúng giá trị dữ liệu, không suy diễn thêm. */
export function lockText(locked: boolean | null): string {
  if (locked === true) return 'Đã khóa';
  if (locked === false) return 'Không khóa';
  return 'Không rõ';
}

function shortOrgId(organizeId: string | null): string {
  const id = (organizeId ?? '').trim();
  if (!id) return '—';
  return id.length > 13 ? `${id.slice(0, 8)}…` : id;
}

const PAGE_SIZES = [5, 10] as const;

/**
 * Bảng user chỉ-đọc (dot-114 #126 — copy mẫu dot-56 #61): tìm kiếm theo tên/Account + lọc khoa
 * (dropdown lấy từ khoa có thật trong dữ liệu trả về, không hardcode) +
 * phân trang server-side (offset/limit) + sort theo Account (asc/desc).
 * Không nút tạo/sửa/xóa/reset/mở khóa.
 */
export function UsersClient() {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [dept, setDept] = useState('');
  const [deptOptions, setDeptOptions] = useState<{ code: string; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  // dot-1941: load khong seq - doi trang/tu khoa/khoa nhanh, phan
  // hoi cham cua yeu cau cu ghi de ket qua moi (mau seqRef cac
  // component tim kiem khac). Chi yeu cau moi nhat duoc ghi state.
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setRows(null);
    setLoadError(null);
    const params = new URLSearchParams({
      offset: String((page - 1) * pageSize),
      limit: String(pageSize),
      sort: 'Account',
      order,
    });
    if (appliedKeyword.trim()) params.set('keyword', appliedKeyword.trim());
    if (dept) params.set('departmentCode', dept);
    try {
      const r = await fetch(`/api/nguoi-dung?${params.toString()}`, { credentials: 'same-origin' });
      const body = (await r.json().catch(() => null)) as ListResponse | null;
      if (!r.ok || !body?.ok || !Array.isArray(body.data)) {
        throw new Error(
          body?.error ??
            (r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`),
        );
      }
      if (seq !== seqRef.current) return;
      setRows(body.data);
      setTotal(typeof body.total === 'number' ? body.total : body.data.length);
    } catch (e: unknown) {
      if (seq !== seqRef.current) return;
      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    }
  }, [page, pageSize, order, appliedKeyword, dept]);

  useEffect(() => {
    void load();
  }, [load]);

  // Dropdown khoa: lấy từ khoa có thật trong dữ liệu trả về (1 lần, limit lớn).
  useEffect(() => {
    let cancelled = false;
    fetch('/api/nguoi-dung?offset=0&limit=100&sort=Account&order=asc', { credentials: 'same-origin' })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as ListResponse | null;
        if (!r.ok || !body?.ok || !Array.isArray(body.data)) return;
        const seen = new Map<string, string>();
        for (const row of body.data) {
          // dot-1924: ma khoa dem trang/trang cung dich BFF trim.
          const code = (row.departmentCode ?? '').trim();
          if (code && !seen.has(code)) {
            // dot-1941: ten khoa dem trang lam nhan dem + sort
            // localeCompare dua khoa dem len dau sai thu tu.
            seen.set(code, row.departmentName?.trim() ? row.departmentName.trim() : code);
          }
        }
        if (!cancelled) {
          setDeptOptions(
            [...seen.entries()]
              .map(([code, name]) => ({ code, name }))
              .sort((a, b) => a.name.localeCompare(b.name, 'vi')),
          );
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const deptLabel = useMemo(() => {
    if (!dept) return '';
    const found = deptOptions.find((d) => d.code === dept);
    return found ? `${found.name} (${found.code})` : dept;
  }, [dept, deptOptions]);

  if (loadError) {
    return (
      <div data-testid="nguoi-dung-error">
        <ErrorState title="Không tải được danh sách người dùng" description={loadError} onRetry={() => void load()} />
        <p className="mt-2 text-sm text-slate-600">
          Nguồn: danh sách người dùng từ hệ thống gốc.
        </p>
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid="nguoi-dung-loading">
        <LoadingState label="Đang tải danh sách người dùng…" />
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
          setPage(1);
        }}
      >
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm theo tên nhân viên / mã tài khoản
          <input
            data-testid="nguoi-dung-search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập tên nhân viên hoặc tài khoản"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Khoa
          <select
            data-testid="nguoi-dung-dept"
            value={dept}
            onChange={(e) => {
              setDept(e.target.value);
              setPage(1);
            }}
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          >
            <option value="">Tất cả khoa</option>
            {deptOptions.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          data-testid="nguoi-dung-search-btn"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800"
        >
          Tìm kiếm
        </button>
        <button
          type="button"
          data-testid="nguoi-dung-sort"
          onClick={() => {
            setOrder(order === 'asc' ? 'desc' : 'asc');
            setPage(1);
          }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
        >
          Account: {order === 'asc' ? 'A → Z' : 'Z → A'}
        </button>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Số dòng / trang
          <select
            data-testid="nguoi-dung-pagesize"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </form>

      <p className="mb-2 text-sm text-slate-600" data-testid="nguoi-dung-count">
        Tổng số: {rows.length} / {total} người dùng
        {appliedKeyword.trim() ? ` — khớp từ khóa “${appliedKeyword.trim()}”` : ''}
        {deptLabel ? ` — khoa ${deptLabel}` : ''}
      </p>

      <div data-testid="nguoi-dung-table">
        <AppTable
          caption="Danh sách người dùng"
          columns={[
            {
              key: 'account',
              header: 'Tài khoản',
              render: (r: UserRow) => (
                <Link prefetch={false}
                  href={`/to-chuc/nguoi-dung/${encodeURIComponent(r.account ?? '')}`}
                  data-testid={`nguoi-dung-row-${r.account ?? ''}`}
                  className="font-mono text-[13px] font-medium text-teal-800 underline hover:text-teal-900"
                >
                  {text(r.account)}
                </Link>
              ),
            },
            { key: 'name', header: 'Tên nhân viên', render: (r: UserRow) => text(r.name) },
            {
              key: 'dept',
              header: 'Khoa',
              render: (r: UserRow) =>
                r.departmentName?.trim()
                  ? `${r.departmentName.trim()} (${text(r.departmentCode)})`
                  : text(r.departmentCode),
            },
            {
              key: 'org',
              header: 'Tổ chức',
              render: (r: UserRow) =>
                r.organizeName?.trim() ? (
                  r.organizeName.trim()
                ) : (
                  <span title={r.organizeId ?? ''} className="font-mono text-[13px]">
                    {shortOrgId(r.organizeId)}
                  </span>
                ),
            },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (r: UserRow) => (
                <span>
                  {lockText(r.locked)}
                  {r.zt?.trim() ? ` (${r.zt.trim() === '1' ? 'Đang dùng' : r.zt.trim() === '0' ? 'Ngừng dùng' : `Trạng thái ${r.zt.trim()}`})` : ''}
                </span>
              ),
            },
            {
              key: 'detail',
              header: '',
              render: (r: UserRow) => (
                <Link prefetch={false}
                  href={`/to-chuc/nguoi-dung/${encodeURIComponent(r.account ?? '')}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Xem chi tiết
                </Link>
              ),
            },
          ]}
          rows={rows}
          getRowKey={(row) => row.account ?? row.id ?? ''}
          emptyTitle={appliedKeyword.trim() || dept ? 'Không tìm thấy người dùng nào' : 'Chưa có người dùng nào'}
          emptyDescription={
            appliedKeyword.trim() || dept
              ? 'Thử từ khóa khác hoặc xóa bộ lọc khoa.'
              : 'Danh sách người dùng hiện đang trống.'
          }
        />
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600" data-testid="nguoi-dung-pagination">
        Trang {page} / {totalPages} — tổng {total} người dùng.
        <button
          type="button"
          data-testid="nguoi-dung-prev"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
        >
          Trang trước
        </button>
        <button
          type="button"
          data-testid="nguoi-dung-next"
          disabled={page >= totalPages}
          onClick={() => setPage(page + 1)}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
        >
          Trang sau
        </button>
      </p>

      <p className="mt-4 text-sm text-slate-600">
        Nguồn: danh sách người dùng từ hệ thống gốc. Tổ chức hiển thị mã rút gọn khi tên tổ chức trống trong dữ liệu gốc.
      </p>
    </div>
  );
}
