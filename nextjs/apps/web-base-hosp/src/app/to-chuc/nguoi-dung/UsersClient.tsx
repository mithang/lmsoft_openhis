'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2709 X-36
import { ToChucStats } from '../ToChucPremium';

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

/**
 * dot-2104 (partial-fix59): main load còn sót mẫu base-web dot-2054/
 * sett bffCount — dòng null/số/chuỗi/mảng lồng vào render crash,
 * total Infinity (JSON 1e999)/NaN/âm/lẻ/1e21 thành phân trang giả,
 * total nhỏ hơn dòng thật hiện "5 / 2". BFF total int>=0 (zod
 * dot-2080) nên chỉ safe-integer >=0 mới nhận, còn lại lùi số dòng
 * object thật; total thật lớn hơn trang giữ nguyên.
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

function text(v: unknown): string {
  // dot-1941: tên/mã đệm trắng hiện nguyên van, trắng đệm không
  // thanh —; trim hiển thị.
  // dot-2049: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity'); chuỗi đệm trim như cũ.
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

function shortOrgId(organizeId: string | null): string {
  const id = (organizeId ?? '').trim();
  if (!id) return '—';
  return id.length > 13 ? `${id.slice(0, 8)}…` : id;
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
  // dot-2032: lỗi gom dropdown khoa + nonce thử lại riêng.
  const [deptOptionsError, setDeptOptionsError] = useState(false);
  const [deptReloadNonce, setDeptReloadNonce] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  // dot-1941: load không seq - đổi trang/từ khoa/khoa nhanh, phần
  // hoi cham của yêu cầu cu ghi đè kết qua mới (mẫu seqRef các
  // component tìm kiểm khác). Chi yeu cầu mới nhất được ghi state.
  const seqRef = useRef(0);
  // dot-2712 (X-21): mỗi lần tìm/lọc/sắp xếp/đổi trang load() đều
  // setRows(null) tháo toàn bộ form+lưới nên focus rơi BODY —
  // ghi điều khiển gốc + fallback, effect trả focus khi lưới
  // mounted lại chỉ khi focus đã rơi (không cướp focus).
  const focusReturnRef = useRef<{ id: string; fallbackId: string } | null>(null);
  useEffect(() => {
    if (rows === null || !focusReturnRef.current) return;
    const { id, fallbackId } = focusReturnRef.current;
    focusReturnRef.current = null;
    if (document.activeElement === document.body) {
      const target = document.getElementById(id) as HTMLButtonElement | null;
      const fallback = document.getElementById(fallbackId) as HTMLButtonElement | null;
      (target && !target.disabled ? target : fallback && !fallback.disabled ? fallback : null)?.focus();
    }
  }, [rows]);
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
      if (!r.ok || body?.ok !== true || !Array.isArray(body.data)) {
        throw new Error(
          // dot-2104: error object/mảng/bool qua ?? thành
          // '[object Object]' hiện thô; chỉ chuỗi có nội dung.
          typeof body?.error === 'string' && body.error.trim()
            ? body.error.trim()
            : r.status === 401
              ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.'
              : `Không tải được dữ liệu (HTTP ${r.status})`,
        );
      }
      if (seq !== seqRef.current) return;
      // dot-2169: payload lệch spec BFF/.NET là lỗi tường minh,
      // không lọc dòng/fallback tổng thành rỗng/thiếu/tổng giả.
      const pageState = usersPageState(body.data, body.total);
      if (!pageState) throw new Error('Dữ liệu người dùng trả về không đúng định dạng');
      // dot-2651 X-36: dữ liệu thu hẹp khi ở trang cuối -> kẹp về
      // trang cuối thật + effect tải lại (rows vẫn null = màn
      // loading), không hiện "Trang 2 / 1" + rỗng giả.
      const clamped = clampedPagedPage(page, Math.ceil(pageState.total / pageSize));
      if (clamped < page) {
        setPage(clamped);
        return;
      }
      setRows(pageState.rows);
      setTotal(pageState.total);
    } catch (e: unknown) {
      if (seq !== seqRef.current) return;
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

  const deptLabel = useMemo(() => {
    if (!dept) return '';
    const found = deptOptions.find((d) => d.code === dept);
    return found ? `${found.name} (${found.code})` : dept;
  }, [dept, deptOptions]);

  // dot-2709 (review130 X-36): nhãn đếm aria-live bền vững 3
  // trạng thái phía trên branch loading/lỗi/bảng (trước đây chỉ
  // ở branch thành công, early-return làm aria-live unmount);
  // thành công giữ nguyên văn nhãn chi tiết + hậu tố lọc, lỗi/
  // loading không dùng total cũ còn sót. Form giữ hiện để không
  // mất ngữ cảnh lọc (seq-guard chống phản hồi cũ).
  const countLabel =
    rows !== null && !loadError
      ? `Tổng số: ${rows.length} / ${total} người dùng${appliedKeyword.trim() ? ` — khớp từ khóa “${appliedKeyword.trim()}”` : ''}${deptLabel ? ` — khoa ${deptLabel}` : ''}`
      : pagedCountStateLabel({
          loading: rows === null && !loadError,
          error: loadError ?? '',
          total: null,
          unit: 'người dùng',
          page,
          totalPages: null,
        });

  return (
    <div>
      {/* dot-3303 premium: thẻ chỉ số từ số thật đã tải (đang tải/lỗi
          không hiện thẻ); nhãn đếm aria-live cũ giữ nguyên bên dưới. */}
      {rows !== null && !loadError ? (
        <ToChucStats
          testId="nguoi-dung-stats"
          stats={[
            { label: 'Tổng người dùng', value: String(total), hint: 'Theo bộ lọc hiện tại của tổ chức', tone: 'ocean', icon: 'nguoi-dung' },
            { label: 'Đang hiển thị', value: String(rows.length), hint: `Trang ${page} / ${totalPages} của danh sách`, tone: 'navy', icon: 'menu' },
            { label: 'Khoa trong bộ lọc', value: String(deptOptions.length), hint: 'Khoa có người dùng đã tải trong phạm vi lọc', tone: 'accent', icon: 'khoa-phong' },
            { label: 'Tài khoản khóa ở trang này', value: String(rows.filter((r) => r.locked === true).length), hint: 'Chỉ tính các dòng đang hiển thị', tone: 'slate', icon: 'phan-quyen' },
          ]}
        />
      ) : null}
      <form
        role="search"
        aria-label="Tìm người dùng"
        className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm border-t-4 border-t-[#0A4D73] bg-gradient-to-b from-white to-[#F4F9FC]/50 shadow-md ring-1 ring-slate-200/60"
        onSubmit={(e) => {
          e.preventDefault();
          // dot-2712: Enter từ ô tìm trả focus về ô tìm, bấm nút
          // trả về nút — lấy điều khiển đang focus lúc submit.
          const activeId = document.activeElement?.id;
          focusReturnRef.current = {
            id: activeId === 'nguoi-dung-search-input' ? activeId : 'nguoi-dung-search-button',
            fallbackId: 'nguoi-dung-search-input',
          };
          setAppliedKeyword(keyword);
          setPage(1);
        }}
      >
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm theo tên nhân viên / mã tài khoản
          <input
            type="search"
            id="nguoi-dung-search-input"
            aria-controls="nguoi-dung-grid-panel"
            data-testid="nguoi-dung-search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập tên nhân viên hoặc tài khoản"
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-base shadow-sm outline-none focus:border-[#0A4D73] focus:ring-2 focus:ring-[#0A5C8C]"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Khoa
          <select
            id="nguoi-dung-dept-select"
            aria-controls="nguoi-dung-grid-panel"
            data-testid="nguoi-dung-dept"
            value={dept}
            onChange={(e) => {
              focusReturnRef.current = { id: 'nguoi-dung-dept-select', fallbackId: 'nguoi-dung-search-input' };
              setDept(e.target.value);
              setPage(1);
            }}
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#0A4D73] focus:ring-2 focus:ring-[#0A5C8C] rounded-xl shadow-sm"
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
              onClick={() => {
                setDeptOptionsError(false);
                setDeptReloadNonce((n) => n + 1);
                // dot-2712: nút thử lại unmount cùng cảnh báo —
                // trả focus về select khoa, không rơi BODY.
                requestAnimationFrame(() =>
                  document.getElementById('nguoi-dung-dept-select')?.focus(),
                );
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-red-300 px-3 text-sm font-medium text-red-800 hover:bg-red-50"
            >
              Thử lại khoa
            </button>
          </span>
        ) : null}
        <button
          type="submit"
          id="nguoi-dung-search-button"
          aria-controls="nguoi-dung-grid-panel"
          data-testid="nguoi-dung-search-btn"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] px-5 text-sm font-semibold text-white shadow-sm hover:from-[#073B5C] hover:to-[#04263B]"
        >
          Tìm kiếm
        </button>
        <button
          type="button"
          id="nguoi-dung-sort-button"
          aria-controls="nguoi-dung-grid-panel"
          data-testid="nguoi-dung-sort"
          onClick={() => {
            focusReturnRef.current = { id: 'nguoi-dung-sort-button', fallbackId: 'nguoi-dung-search-input' };
            setOrder(order === 'asc' ? 'desc' : 'asc');
            setPage(1);
          }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2"
        >
          Tài khoản: {order === 'asc' ? 'A → Z' : 'Z → A'}
        </button>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Số dòng / trang
          <select
            id="nguoi-dung-pagesize-select"
            aria-controls="nguoi-dung-grid-panel"
            data-testid="nguoi-dung-pagesize"
            value={pageSize}
            onChange={(e) => {
              focusReturnRef.current = { id: 'nguoi-dung-pagesize-select', fallbackId: 'nguoi-dung-search-input' };
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#0A4D73] focus:ring-2 focus:ring-[#0A5C8C] rounded-xl shadow-sm"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </form>

      <p className="his-table-count mb-3 text-sm text-slate-600" data-testid="nguoi-dung-count">{countLabel}</p>

      {loadError ? (
        <div data-testid="nguoi-dung-error">
          <ErrorState title="Không tải được danh sách người dùng" description={loadError} onRetry={() => void load()} />
          <p className="mt-2 text-sm text-slate-600">
            Nguồn: danh sách người dùng từ hệ thống gốc.
          </p>
        </div>
      ) : rows === null ? (
        <div data-testid="nguoi-dung-loading">
          <LoadingState label="Đang tải danh sách người dùng…" />
        </div>
      ) : (
        <>
      <p className="sr-only" role="status">
        {`${countLabel}. Trang ${page} / ${totalPages}.`}
      </p>
      <div
        id="nguoi-dung-grid-panel"
        data-testid="nguoi-dung-table"
        className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-md ring-1 ring-slate-200/70"
        tabIndex={0}
        role="region"
        aria-label="Bảng Danh sách người dùng (cuộn ngang)"
      >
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
                  className="his-code-chip inline-flex min-h-[44px] min-w-[44px] items-center justify-center font-mono text-[13px] font-semibold text-[#062F49] underline decoration-[#9CC6DE] underline-offset-4 shadow-sm hover:border-[#5FA8CF] hover:bg-[#F4F9FC] focus-visible:ring-2 focus-visible:ring-[#0A5C8C]"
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
                  <span title={r.organizeId ?? ''} className="his-code-chip font-mono text-[13px]">
                    {shortOrgId(r.organizeId)}
                  </span>
                ),
            },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (r: UserRow) => (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                    r.locked === true
                      ? 'bg-red-50 text-red-800 ring-red-200'
                      : r.locked === false
                        ? 'bg-[#F4F9FC] text-[#073B5C] ring-[#C7DFEE]'
                        : 'bg-slate-100 text-slate-700 ring-slate-200'
                  }`}
                >
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${r.locked === true ? 'bg-red-600' : r.locked === false ? 'bg-[#0A5C8C]' : 'bg-slate-400'}`} />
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
                  aria-label={`Xem chi tiết người dùng ${r.account ?? ''}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2"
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

      <nav aria-label="Phân trang danh sách người dùng" className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-3 text-sm font-medium text-slate-700 shadow-sm" data-testid="nguoi-dung-pagination">
        <span>Trang {page} / {totalPages} — tổng {total} người dùng.</span>
        <button
          type="button"
          id="nguoi-dung-prev"
          aria-controls="nguoi-dung-grid-panel"
          data-testid="nguoi-dung-prev"
          disabled={page <= 1}
          onClick={() => {
            focusReturnRef.current = { id: 'nguoi-dung-prev', fallbackId: 'nguoi-dung-next' };
            setPage(page - 1);
          }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-40"
        >
          Trang trước
        </button>
        <button
          type="button"
          id="nguoi-dung-next"
          aria-controls="nguoi-dung-grid-panel"
          data-testid="nguoi-dung-next"
          disabled={page >= totalPages}
          onClick={() => {
            focusReturnRef.current = { id: 'nguoi-dung-next', fallbackId: 'nguoi-dung-prev' };
            setPage(page + 1);
          }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-40"
        >
          Trang sau
        </button>
      </nav>

      <p className="mt-4 text-sm text-slate-600">
        Nguồn: danh sách người dùng từ hệ thống gốc. Tổ chức hiển thị mã rút gọn khi tên tổ chức trống trong dữ liệu gốc.
      </p>
        </>
      )}
    </div>
  );
}
