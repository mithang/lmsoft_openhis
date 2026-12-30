'use client';
import { friendlyErrorMessage } from '@his-next/i18n';
import { errorText } from '@/lib/identity-text';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createLatestRequest } from '@/lib/latest-request';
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
  // dot-1966: toàn trắng là rỗng, nhãn/mã đệm trắng trim.
  // dot-2049: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity'); chuỗi đệm trim như cũ.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

/** dot-1966: zt đệm trắng ' 1 ' so nhãn như dot-1925. */
export function ztText(zt: string | null | undefined): string {
  const s = (zt ?? '').trim();
  if (!s) return '';
  return ` (${s === '1' ? 'Đang dùng' : s === '0' ? 'Ngừng dùng' : `Trạng thái ${s}`})`;
}

/** Trạng thái khóa — chỉ ghi đúng giá trị dữ liệu, không suy diễn thêm. */
export function lockText(locked: boolean | null): string {
  if (locked === true) return 'Đã khóa';
  if (locked === false) return 'Không khóa';
  return 'Không rõ';
}

/**
 * Option dropdown khoa từ dòng thật (dot-2032, copy mẫu CIS/Sett/PDS
 * dot-1690/2029): mã đệm/khác hoa-thường là MỘT khoa (dedupe trim/
 * thường, giữ mã đầu đã trim); mã trắng/NaN/Infinity không thành
 * option; tên trống lùi mã, dòng sau có tên thật thì nâng tên.
 */
export function deptOptionsFromRows(
  rows: Pick<UserRow, 'departmentCode' | 'departmentName'>[],
): { code: string; name: string }[] {
  const seen = new Map<string, { code: string; name: string }>();
  for (const row of rows) {
    const raw: unknown = row.departmentCode;
    const code =
      typeof raw === 'string' || (typeof raw === 'number' && Number.isFinite(raw))
        ? String(raw).trim()
        : '';
    if (!code || code === 'NaN' || code === 'Infinity' || code === '-Infinity') continue;
    const key = code.toLowerCase();
    const existing = seen.get(key);
    if (!existing || existing.name === existing.code) {
      const rawName: unknown = row.departmentName;
      const name =
        typeof rawName === 'string' || (typeof rawName === 'number' && Number.isFinite(rawName))
          ? String(rawName).trim()
          : '';
      if (name) seen.set(key, { code: existing?.code ?? code, name });
      else if (!existing) seen.set(key, { code, name: code });
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

/**
 * Offset trang kế khi gom dropdown khoa (dot-2032, copy CIS
 * dot-1690/1704): bước theo cửa sổ offset+limit bất kể số dòng BFF
 * trả; dừng khi cửa sổ kế chạm min(total, trần 1000).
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


/**
 * dot-2107 (partial-fix62): chốt semantics total theo mẫu
 * dot-2104..2106 — BFF total zod int().nonnegative() nên số
 * lẻ/âm/Infinity/1e21/chuỗi là hỏng, không trunc/floor thành tổng
 * bịa mà lùi số dòng object thật; total thật nhỏ hơn dòng thật nâng
 * bằng số dòng. Dòng null/số/chuỗi/mảng lồng lọc trước render.
 *
 * dot-2169 (partial-fix122, residual verify161): mẫu lọc-dòng/
 * fallback-total cũ chưa theo fail-closed mới nhất (web-or
 * usersPageState dot-2168, ssoAdminGridState dot-2165) — dòng rác
 * bị lọc thành thiếu/rỗng giả, total hỏng lùi rows.length và
 * total < dòng thật bị Math.max nâng thành tổng giả khi BFF lạ.
 * Đối chiếu spec: BFF GET /api/nguoi-dung (lib/users.ts usersOk/
 * fetchSysUserPage) ok:true luôn trả data là mảng dòng object qua
 * toPublicUser (SysUserRowSchema parse từng dòng, loại
 * userPassword/userSecretkey; dòng không-object ném -> BFF lỗi,
 * không ok:true) và total safe-int >=0 (zod int().nonnegative()
 * dot-2080, hoặc filtered.length khi lọc khoa >= lát trang trả
 * về). .NET gốc: SysUserDmnService.GetPagintionUserList ->
 * GetJoinOrderbyPageList trả PageResponseRow {rows: lát trang,
 * total: totalNumber SqlSugar đếm toàn bộ khớp} nên
 * total >= rows.length luôn đúng, []+total:0 là rỗng thật và
 * []+total>0 là trang vượt cuối hợp lệ. Nay lệch spec -> null để
 * caller hiện lỗi tường minh, không lọc/fallback lặng; payload
 * đúng spec (kể cả rỗng thật/trang vượt cuối) giữ nguyên.
 */
export function usersPageState(
  data: unknown,
  total: unknown,
): { rows: UserRow[]; total: number } | null {
  if (!Array.isArray(data)) return null;
  const rows: UserRow[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    rows.push(row as UserRow);
  }
  if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) {
    return null;
  }
  if (total < rows.length) return null;
  return { rows, total };
}

const PAGE_SIZES = [5, 10] as const;

/**
 * Bảng user chỉ-đọc (dot-56 #61): tìm kiếm theo tên/Account + lọc khoa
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
  // dot-2032: lỗi gom dropdown khoa + nonce thử lại riêng.
  const [deptOptionsError, setDeptOptionsError] = useState(false);
  const [deptReloadNonce, setDeptReloadNonce] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  // dot-1945: đổi trang/sort/lọc khoa/từ khóa liên tiếp thì
  // response cũ về sau không ghi đè danh sách của điều kiện
  // mới; lỗi của request cũ không thay cả bảng bằng màn lỗi
  // khi request mới đã thành công.
  const loadReq = useRef(createLatestRequest());

  // Vòng 23 S3 (a11y): mỗi lần tải lại, rows=null gỡ cả form +
  // bảng khỏi DOM nên điều khiển đang giữ tiêu điểm bị hủy và
  // tiêu điểm rơi về body. Ghi ý định tiêu điểm trước khi đổi
  // điều kiện, dữ liệu về thì trả về đúng điều khiển (lọc/sắp
  // xếp/số dòng) hoặc dòng đếm kết quả (tìm kiếm/chuyển trang);
  // tải đầu không có ý định nên không cướp tiêu điểm.
  const searchInputRef = useRef<HTMLInputElement>(null);
  const deptSelectRef = useRef<HTMLSelectElement>(null);
  const sortButtonRef = useRef<HTMLButtonElement>(null);
  const pageSizeSelectRef = useRef<HTMLSelectElement>(null);
  const countRef = useRef<HTMLParagraphElement>(null);
  const pendingFocusRef = useRef<'count' | 'search' | 'dept' | 'sort' | 'pageSize' | null>(null);
  useEffect(() => {
    if (rows === null || !pendingFocusRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    if (target === 'count') countRef.current?.focus();
    else if (target === 'search') searchInputRef.current?.focus();
    else if (target === 'dept') deptSelectRef.current?.focus();
    else if (target === 'sort') sortButtonRef.current?.focus();
    else pageSizeSelectRef.current?.focus();
  }, [rows]);

  const load = useCallback(async () => {
    const token = loadReq.current.begin();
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
      if (!r.ok || body?.ok !== true || !Array.isArray(body.data)) {
        throw new Error(
          errorText(
            body?.error,
            r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`,
          ),
        );
      }
      if (!loadReq.current.isLatest(token)) return;
      // dot-2169: payload lệch spec BFF/.NET là lỗi tường minh,
      // không lọc dòng/fallback tổng thành rỗng/thiếu/tổng giả.
      const pageState = usersPageState(body.data, body.total);
      if (!pageState) throw new Error('Dữ liệu người dùng trả về không đúng định dạng');
      setRows(pageState.rows);
      setTotal(pageState.total);
    } catch (e: unknown) {
      if (!loadReq.current.isLatest(token)) return;
      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    }
  }, [page, pageSize, order, appliedKeyword, dept]);

  useEffect(() => {
    void load();
  }, [load]);

  // Dropdown khoa: lấy từ khoa có thật trong dữ liệu trả về.
  // dot-2032 (copy mẫu CIS dot-1690/1964, Sett/PDS dot-2029): phân
  // trang gom tới total/trần 1000 thay vì chỉ 100 user đầu (khoa của
  // user thứ 101+ từng thiếu) và lỗi gom không còn im lặng — cờ lỗi
  // + thử lại riêng phần khoa.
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
          if (!r.ok || body?.ok !== true || !Array.isArray(body.data)) { failed = true; break; }
          // dot-2169: cùng payload /api/nguoi-dung như main load —
          // dòng rác bị lọc lặng từng làm thiếu khoa, total hỏng
          // fallback offset+dòng từng dừng gom sớm lặng. Lệch spec
          // -> failed (cờ lỗi + thử lại khoa), không thiếu giả.
          const pageState = usersPageState(body.data, body.total);
          if (!pageState) { failed = true; break; }
          collected.push(...pageState.rows);
          offset = deptOptionsNextOffset(offset, pageState.total, pageState.rows.length);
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
  // dot-3363: KPI thẻ chỉ suy từ dữ liệu thật đã tải (tổng từ BFF,
  // số dòng trang hiện tại, số tài khoản đã khóa trên trang này).
  const lockedOnPage = (rows ?? []).filter((r) => r.locked === true).length;

  const deptLabel = useMemo(() => {
    if (!dept) return '';
    const found = deptOptions.find((d) => d.code === dept);
    return found ? `${found.name} (${found.code})` : dept;
  }, [dept, deptOptions]);

  if (loadError) {
    return (
      <div data-testid="nguoi-dung-error" className="min-w-0 max-w-full">
        <ErrorState title="Không tải được danh sách người dùng" description={loadError} onRetry={() => void load()} />
        <p className="mt-3 inline-flex min-h-[44px] max-w-full items-center rounded-full border border-[var(--his-ocean-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--his-ocean-header)] shadow-[var(--his-shadow-sm)]">
          Nguồn: danh sách người dùng từ hệ thống gốc.
        </p>
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid="nguoi-dung-loading" className="relative min-w-0 max-w-full overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-5 pt-6 shadow-[var(--his-shadow-sm)]">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-[var(--his-ocean-header)]">Quản trị · Người dùng</p>
        <LoadingState label="Đang tải danh sách người dùng…" />
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-4">
      {/* dot-3363 slice 2/6 vòng 4: thanh công cụ/KPI/bảng premium
          ocean, đích chạm >=44px, focus ring; logic giữ nguyên. */}
      <form
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-[var(--his-shadow-sm)] border-t-4 border-t-[var(--his-ocean-accent)]"
        aria-label="Bộ lọc danh sách người dùng"
        onSubmit={(e) => {
          e.preventDefault();
          // Gửi lại cùng từ khóa ở trang 1 không tải lại: về dòng
          // đếm ngay, không để ý định tiêu điểm cũ chờ lần tải sau.
          if (appliedKeyword === keyword && page === 1) countRef.current?.focus();
          else pendingFocusRef.current = 'count';
          setAppliedKeyword(keyword);
          setPage(1);
        }}
      >
        <div className="w-full min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[var(--his-ocean-header)]">Quản trị · Người dùng</p>
            <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-4 py-2 text-sm font-semibold text-[var(--his-ocean-header)]">
              <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
              Dữ liệu thật · Chỉ đọc
            </span>
          </div>
          <h2 className="mt-2 flex items-center gap-2.5 text-base font-bold tracking-tight text-[var(--his-ocean-deep)]">
            <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
            Bộ lọc danh sách
          </h2>
          <p className="mt-1 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Nhập từ khóa hoặc chọn khoa rồi bấm Tìm kiếm; đổi sắp xếp và số dòng áp dụng ngay cho trang hiện tại.</p>
        </div>
        <label className="flex min-w-0 flex-1 basis-56 flex-col gap-1.5 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Tìm kiếm theo tên nhân viên / mã tài khoản
          <input
            ref={searchInputRef}
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="nguoi-dung-search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập tên nhân viên hoặc tài khoản"
            className="min-h-[44px] w-full min-w-0 rounded-xl border border-[var(--his-border-strong)] bg-white px-3 text-base text-[var(--his-ocean-text)] shadow-[var(--his-shadow-sm)] outline-none transition placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Khoa
          <select
            ref={deptSelectRef}
            aria-describedby={deptOptionsError ? 'nguoi-dung-dept-error' : undefined}
            data-testid="nguoi-dung-dept"
            value={dept}
            onChange={(e) => {
              pendingFocusRef.current = 'dept';
              setDept(e.target.value);
              setPage(1);
            }}
            className="min-h-[44px] w-full min-w-0 rounded-xl border border-[var(--his-border-strong)] bg-white px-3 text-base text-[var(--his-ocean-text)] shadow-[var(--his-shadow-sm)] outline-none transition focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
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
          <span className="flex items-center gap-2 text-sm text-red-700">
            <span id="nguoi-dung-dept-error" role="alert">Chưa tải đủ danh sách khoa.</span>
            <button
              type="button"
              data-testid="nguoi-dung-dept-retry"
              aria-label="Thử lại khoa — tải lại danh sách khoa cho bộ lọc người dùng"
              onClick={() => { setDeptOptionsError(false); setDeptReloadNonce((n) => n + 1); deptSelectRef.current?.focus(); }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-red-300 bg-white px-4 text-sm font-semibold text-red-800 shadow-[var(--his-shadow-sm)] transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2"
            >
              Thử lại khoa
            </button>
          </span>
        ) : null}
        <button
          type="submit"
          data-testid="nguoi-dung-search-btn"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[image:var(--his-gradient-primary)] px-5 text-sm font-semibold text-white shadow-[var(--his-shadow-md)] transition hover:bg-[image:var(--his-gradient-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2"
        >
          Tìm kiếm
        </button>
        <button
          ref={sortButtonRef}
          type="button"
          data-testid="nguoi-dung-sort"
          aria-label={`Tài khoản: ${order === 'asc' ? 'A → Z' : 'Z → A'} — sắp xếp danh sách người dùng, bấm để đổi chiều sắp xếp`}
          onClick={() => {
            pendingFocusRef.current = 'sort';
            setOrder(order === 'asc' ? 'desc' : 'asc');
            setPage(1);
          }}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--his-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-accent)] hover:bg-[var(--his-ocean-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2"
        >
          Tài khoản: {order === 'asc' ? 'A → Z' : 'Z → A'}
        </button>
        {appliedKeyword.trim() || dept ? (
          <button
            type="button"
            data-testid="nguoi-dung-clear-filter"
            aria-label="Xóa bộ lọc danh sách người dùng"
            onClick={() => {
              pendingFocusRef.current = 'search';
              setKeyword('');
              setAppliedKeyword('');
              setDept('');
              setPage(1);
            }}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--his-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-accent)] hover:bg-[var(--his-ocean-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2"
          >
            Xóa bộ lọc
          </button>
        ) : null}
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Số dòng / trang
          <select
            ref={pageSizeSelectRef}
            data-testid="nguoi-dung-pagesize"
            value={pageSize}
            onChange={(e) => {
              pendingFocusRef.current = 'pageSize';
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="min-h-[44px] w-full min-w-0 rounded-xl border border-[var(--his-border-strong)] bg-white px-3 text-base text-[var(--his-ocean-text)] shadow-[var(--his-shadow-sm)] outline-none transition focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </form>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Tổng quan người dùng">
        <li className="relative min-h-[44px] overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Tổng người dùng</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight text-[var(--his-ocean-deep)]">{total.toLocaleString('vi-VN')}</p>
          <p className="mt-1 text-sm text-[var(--his-ocean-text-muted)]">Theo điều kiện lọc hiện tại</p>
        </li>
        <li className="relative min-h-[44px] overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Đang hiển thị</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight text-[var(--his-ocean-deep)]">{rows.length.toLocaleString('vi-VN')}</p>
          <p className="mt-1 text-sm text-[var(--his-ocean-text-muted)]">Trang {page} / {totalPages}</p>
        </li>
        <li className="relative min-h-[44px] overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Đã khóa trên trang này</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight text-[var(--his-ocean-deep)]">{lockedOnPage.toLocaleString('vi-VN')}</p>
          <p className="mt-1 text-sm text-[var(--his-ocean-text-muted)]">Chỉ tính các dòng đang hiển thị</p>
        </li>
      </ul>

      <p ref={countRef} tabIndex={-1} role="status" aria-live="polite" className="rounded-xl border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-accent)] bg-[var(--his-ocean-bg)] px-4 py-3 text-sm font-medium tabular-nums text-[var(--his-ocean-deep)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]" data-testid="nguoi-dung-count">
        Tổng số: {rows.length.toLocaleString('vi-VN')} / {total.toLocaleString('vi-VN')} người dùng
        {appliedKeyword.trim() ? ` — khớp từ khóa “${appliedKeyword.trim()}”` : ''}
        {deptLabel ? ` — khoa ${deptLabel}` : ''}
      </p>

      <div role="region" aria-label="Danh sách người dùng, cuộn ngang để xem thêm cột" tabIndex={0} className="min-w-0 max-w-full overflow-x-auto rounded-2xl border border-[var(--his-ocean-border)] bg-white shadow-[var(--his-shadow-sm)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
        <div data-testid="nguoi-dung-table" className="his-crud-table min-w-0 max-w-full overflow-x-auto rounded-2xl">
        <AppTable
          caption="Danh sách người dùng"
          columns={[
            {
              key: 'account',
              header: 'Tài khoản',
              render: (r: UserRow) => (
                <Link prefetch={false}
                  href={`/quan-tri/nguoi-dung/${encodeURIComponent((r.account ?? '').trim())}`}
                  data-testid={`nguoi-dung-row-${(r.account ?? '').trim()}`}
                  aria-label={`Xem hồ sơ người dùng ${text(r.name)} (${text(r.account)})`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center break-all rounded-md px-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-primary)] underline decoration-[var(--his-ocean-accent-soft)] underline-offset-4 transition hover:text-[var(--his-ocean-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2"
                >
                  {text(r.account)}
                </Link>
              ),
            },
            {
              key: 'name',
              header: 'Tên nhân viên',
              // dot-3370: vòng tròn chữ cái đầu suy từ tên thật, chỉ trình bày.
              render: (r: UserRow) => (
                <span className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint-strong)] shadow-[var(--his-shadow-sm)] text-sm font-extrabold text-[var(--his-ocean-deep)]">
                    {(r.name ?? '').trim().charAt(0).toUpperCase() || '?'}
                  </span>
                  <span className="min-w-0 font-semibold text-[var(--his-ocean-deep)]">{text(r.name)}</span>
                </span>
              ),
            },
            {
              key: 'dept',
              header: 'Khoa',
              render: (r: UserRow) =>
                (r.departmentName ?? '').trim() ? (
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="min-w-0 font-semibold text-[var(--his-ocean-deep)]">{(r.departmentName ?? '').trim()}</span>
                    <span className="inline-flex min-h-[44px] items-center rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2.5 py-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]">{text(r.departmentCode)}</span>
                  </span>
                ) : (
                  text(r.departmentCode)
                ),
            },
            {
              key: 'org',
              header: 'Tổ chức',
              // dot-1410: chỉ tên tổ chức; organizeId là GUID kỹ thuật, không hiện thô.
              render: (r: UserRow) =>
                r.organizeName?.trim() ? (
                  <span className="inline-flex min-h-[44px] max-w-full items-center rounded-full border border-[var(--his-ocean-border)] bg-white px-3.5 py-1.5 font-medium text-[var(--his-ocean-header)] shadow-[var(--his-shadow-sm)]">
                    <span className="min-w-0 break-words">{r.organizeName.trim()}</span>
                  </span>
                ) : (
                  '—'
                ),
            },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (r: UserRow) => (
                <span
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                    r.locked === true
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] text-[var(--his-ocean-header)]'
                  }`}
                >
                  <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${r.locked === true ? 'bg-red-700' : 'bg-[image:var(--his-gradient-primary)]'}`} />
                  {lockText(r.locked)}
                  {ztText(r.zt)}
                </span>
              ),
            },
            {
              key: 'detail',
              header: 'Thao tác',
              render: (r: UserRow) => (
                <Link prefetch={false}
                  href={`/quan-tri/nguoi-dung/${encodeURIComponent((r.account ?? '').trim())}`}
                  aria-label={`Xem chi tiết người dùng ${text(r.name)} (${text(r.account)})`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--his-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-accent)] hover:bg-[var(--his-ocean-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2"
                >
                  Xem chi tiết
                </Link>
              ),
            },
          ]}
          rows={rows}
          getRowKey={(row) => (row.account ?? '').trim() || (row.id ?? '').trim()}
          emptyTitle={appliedKeyword.trim() || dept ? 'Không tìm thấy người dùng nào' : 'Chưa có người dùng nào'}
          emptyDescription={
            appliedKeyword.trim() || dept
              ? 'Thử từ khóa khác hoặc xóa bộ lọc khoa.'
              : 'Danh sách người dùng hiện đang trống.'
          }
        />
        </div>
      </div>

      <nav aria-label="Phân trang danh sách người dùng" className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--his-ocean-border)] bg-white px-4 py-3 text-sm font-medium text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)]" data-testid="nguoi-dung-pagination">
        <span aria-current="page">Trang {page} / {totalPages} — tổng {total} người dùng.</span>
        <button
          type="button"
          data-testid="nguoi-dung-prev"
          aria-label={page <= 1 ? 'Trang trước — đã ở trang đầu tiên, không có trang trước — danh sách người dùng' : `Trang trước, tới trang ${page - 1} — danh sách người dùng`}
          aria-disabled={page <= 1}
          onClick={() => { if (page <= 1) return; pendingFocusRef.current = 'count'; setPage(page - 1); }}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--his-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-accent)] hover:bg-[var(--his-ocean-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2 aria-disabled:cursor-not-allowed aria-disabled:border-[var(--his-ocean-border)] aria-disabled:bg-[var(--his-ocean-bg)] aria-disabled:text-[var(--his-ocean-text-muted)] aria-disabled:shadow-none"
        >
          Trang trước
        </button>
        <button
          type="button"
          data-testid="nguoi-dung-next"
          aria-label={page >= totalPages ? 'Trang sau — đã ở trang cuối cùng, không có trang sau — danh sách người dùng' : `Trang sau, tới trang ${page + 1} — danh sách người dùng`}
          aria-disabled={page >= totalPages}
          onClick={() => { if (page >= totalPages) return; pendingFocusRef.current = 'count'; setPage(page + 1); }}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--his-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-accent)] hover:bg-[var(--his-ocean-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2 aria-disabled:cursor-not-allowed aria-disabled:border-[var(--his-ocean-border)] aria-disabled:bg-[var(--his-ocean-bg)] aria-disabled:text-[var(--his-ocean-text-muted)] aria-disabled:shadow-none"
        >
          Trang sau
        </button>
      </nav>

      <p className="inline-flex min-h-[44px] max-w-full items-center rounded-2xl border border-[var(--his-ocean-border)] bg-white px-4 py-2.5 text-sm font-medium leading-6 text-[var(--his-ocean-header)] shadow-[var(--his-shadow-sm)]">
        Nguồn: danh sách người dùng từ hệ thống gốc. Khi tên tổ chức trống trong dữ liệu gốc, cột Tổ chức hiển thị dấu gạch ngang, không hiện mã kỹ thuật.
      </p>
    </div>
  );
}
