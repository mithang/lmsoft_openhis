'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { usersPageState } from '@/lib/users-page';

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

// dot-2029: envelope BFF chưa tin cậy — unknown + guard ở caller,
// không cast thẳng ok/data/total/error (như Sett dot-1764).
interface ListResponse {
  ok?: unknown;
  data?: unknown;
  total?: unknown;
  error?: unknown;
}

function text(v: unknown): string {
  // dot-2029: String(v) thô từng hiện '[object Object]'/'true'/
  // 'Infinity'/chuỗi đệm; như cell Sett dot-1575/1920.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

/** Trạng thái khóa — chỉ ghi đúng giá trị dữ liệu, không suy diễn thêm. */
export function lockText(locked: boolean | null): string {
  if (locked === true) return 'Đã khóa';
  if (locked === false) return 'Không khóa';
  return 'Không rõ';
}


/** Khóa/mã hiển thị: chuỗi có nội dung (trim) hoặc số hữu hạn;
 * object/array/bool/blank/Infinity -> null (dot-2029, như bffKeyText
 * Sett dot-1611 — không thành '[object Object]'). */
function keyText(v: unknown): string | null {
  if (typeof v === 'string') return v.trim() === '' ? null : v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

/**
 * Option dropdown khoa từ dòng thật (dot-2029, copy mẫu CIS
 * dot-1563/1951): dedupe mã trim/thường, bỏ mã trắng/NaN/Infinity,
 * tên trống lùi mã, dòng trùng mã có tên thật đến sau thì nâng tên.
 */
export function deptOptionsFromRows(
  rows: Pick<UserRow, 'departmentCode' | 'departmentName'>[],
): { code: string; name: string }[] {
  const seen = new Map<string, { code: string; name: string }>();
  for (const row of rows) {
    const code = keyText(row.departmentCode);
    if (!code || code === 'NaN' || code === 'Infinity' || code === '-Infinity') continue;
    const key = code.toLowerCase();
    const existing = seen.get(key);
    if (!existing || existing.name === existing.code) {
      const name = keyText(row.departmentName);
      if (name) seen.set(key, { code: existing?.code ?? code, name });
      else if (!existing) seen.set(key, { code, name: code });
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

/**
 * Offset trang kế khi gom dropdown khoa (dot-2029, copy mẫu CIS
 * dot-1690/1704): bước theo cửa sổ vendor offset+limit, dừng khi
 * chạm min(total, cap 1000), không lặp vô hạn.
 */
export function deptOptionsNextOffset(
  currentOffset: number,
  total: number,
  pageRows: number,
  limit = 100,
  cap = 1000,
): number | null {
  void pageRows;
  if (!Number.isFinite(total) || !Number.isFinite(currentOffset)) return null;
  const lim = Number.isFinite(limit) && limit > 0 ? Math.trunc(limit) : 100;
  const ceiling = Number.isFinite(cap) && cap > 0 ? Math.trunc(cap) : 1000;
  const next = Math.max(0, Math.trunc(currentOffset)) + lim;
  if (next >= Math.min(Math.trunc(total), ceiling)) return null;
  return next;
}

const PAGE_SIZES = [5, 10] as const;

/**
 * Bảng user chỉ-đọc (dot-111 #120, PDS — copy mẫu dot-56 #61): tìm kiếm theo tên/Account + lọc khoa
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
  // dot-2029: gom dropdown khoa lỗi từng im lặng; cờ lỗi + thử lại.
  const [deptOptionsError, setDeptOptionsError] = useState(false);
  const [deptReloadNonce, setDeptReloadNonce] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    // dot-1967: seq guard — đổi trang/khoa/sort/từ khóa liên tiếp,
    // response cũ không đè danh sách/lỗi của lần tải mới nhất.
    const seq = ++seqRef.current;
    const isLatest = () => seq === seqRef.current;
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
      if (!isLatest()) return;
      // dot-2210: payload lệch spec BFF (dòng rác, total sai kiểu/
      // nhỏ hơn cửa sổ, trang ngắn) không còn lọc lặng + lùi total
      // thành tổng/rỗng giả — lỗi tường minh. Rỗng thật []/0 và
      // trang vượt cuối []/total>0 giữ nguyên.
      const pageState = r.ok
        ? usersPageState<UserRow>(body, (page - 1) * pageSize, pageSize)
        : null;
      if (pageState === null) {
        throw new Error(
          // dot-2029: error object/trắng từng thành '[object Object]'/ô trắng.
          typeof body?.error === 'string' && body.error.trim() !== ''
            ? body.error
            : r.status === 401
              ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.'
              : `Không tải được dữ liệu (HTTP ${r.status})`,
        );
      }
      setRows(pageState.data);
      setTotal(pageState.total);
    } catch (e: unknown) {
      if (!isLatest()) return;
      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    }
  }, [page, pageSize, order, appliedKeyword, dept]);

  useEffect(() => {
    void load();
  }, [load]);

  // Dropdown khoa: lấy từ khoa có thật trong dữ liệu trả về.
  // dot-2029 (copy mẫu CIS dot-1690/1964): phân trang gom tới
  // total/trần 1000 thay vì chỉ 100 user đầu (khoa của user thứ
  // 101+ từng thiếu khỏi dropdown) và lỗi gom không còn im lặng —
  // cờ lỗi + thử lại riêng phần khoa.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const collected: UserRow[] = [];
      let failed = false;
      let offset: number | null = 0;
      while (offset !== null && !cancelled) {
        try {
          const r = await fetch(
            `/api/nguoi-dung?offset=${offset}&limit=100&sort=Account&order=asc`,
            { credentials: 'same-origin' },
          );
          const body = (await r.json().catch(() => null)) as ListResponse | null;
          // dot-2210: trang lệch spec (dòng rác/trang ngắn/total
          // sai kiểu) -> failed + thử lại, không lọc lặng rồi gom
          // khoa thiếu im lặng như trước.
          const pageState = r.ok ? usersPageState<UserRow>(body, offset, 100) : null;
          if (pageState === null) { failed = true; break; }
          collected.push(...pageState.data);
          offset = deptOptionsNextOffset(
            offset,
            pageState.total,
            pageState.data.length,
          );
        } catch {
          failed = true;
          break;
        }
      }
      if (!cancelled) {
        if (collected.length > 0) setDeptOptions(deptOptionsFromRows(collected));
        setDeptOptionsError(failed);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [deptReloadNonce]);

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
          // dot-2029: trim khi áp như Sett dot-1825/CIS dot-1951.
          setAppliedKeyword(keyword.trim());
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
        {deptOptionsError ? (
          <span className="flex items-center gap-2 text-sm text-red-700" role="alert">
            Chưa tải đủ danh sách khoa.
            <button
              type="button"
              data-testid="nguoi-dung-dept-retry"
              onClick={() => { setDeptOptionsError(false); setDeptReloadNonce((n) => n + 1); }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-red-300 px-3 text-sm font-medium text-red-800 hover:bg-red-50"
            >
              Thử lại khoa
            </button>
          </span>
        ) : null}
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
              // dot-2029: account rỗng/hỏng từng link /he-thong/ (quay
              // về danh sách) — link giả như Sett dot-1832; chỉ link
              // khi có account thật.
              render: (r: UserRow) => {
                const account = keyText(r.account);
                return account ? (
                  <Link prefetch={false}
                    href={`/he-thong/${encodeURIComponent(account)}`}
                    data-testid={`nguoi-dung-row-${account}`}
                    className="font-mono text-[13px] font-medium text-teal-800 underline hover:text-teal-900"
                  >
                    {text(r.account)}
                  </Link>
                ) : (
                  <span className="font-mono text-[13px]">—</span>
                );
              },
            },
            { key: 'name', header: 'Tên nhân viên', render: (r: UserRow) => text(r.name) },
            {
              key: 'dept',
              header: 'Khoa',
              render: (r: UserRow) =>
                keyText(r.departmentName)
                  ? `${keyText(r.departmentName)} (${text(r.departmentCode)})`
                  : text(r.departmentCode),
            },
            {
              key: 'org',
              header: 'Tổ chức',
              render: (r: UserRow) => keyText(r.organizeName) ?? '—',
            },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (r: UserRow) => (
                <span>
                  {lockText(r.locked)}
                  {keyText(r.zt) ? ` (${keyText(r.zt) === '1' ? 'Đang dùng' : keyText(r.zt) === '0' ? 'Ngừng dùng' : `Trạng thái ${keyText(r.zt)}`})` : ''}
                </span>
              ),
            },
            {
              key: 'detail',
              header: '',
              render: (r: UserRow) => {
                const account = keyText(r.account);
                return account ? (
                  <Link prefetch={false}
                    href={`/he-thong/${encodeURIComponent(account)}`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Xem chi tiết
                  </Link>
                ) : (
                  <span>—</span>
                );
              },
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
        Nguồn: danh sách người dùng từ hệ thống gốc. Tên tổ chức để trống khi dữ liệu gốc không có tên (không hiển thị mã tổ chức kỹ thuật).
      </p>
    </div>
  );
}
