'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { displayText, errorText, normalizeNumericCode, normalizeTestId } from '@/lib/text-normalize';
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
  // BFF looseStr giữ nguyên số nếu vendor trả zt dạng số (dot-114) — không khai string thuần.
  zt: string | number | null;
}

interface ListResponse {
  ok?: boolean;
  data?: UserRow[];
  total?: number;
  error?: string;
}

export function userCellText(v: unknown): string {
  // dot-1756: text mảng ['Khoa','A'] từng hiện '—' (typeof object)
  // trái displayText/catalogCellText đã nối mảng vô hướng.
  // dot-1900: xét từng call-site text() (account/name/gh/
  // departmentName/Code/organizeName/Id/id/topOrganizeId/
  // languageType, BFF optStr string|null) — không ô boolean thật
  // (locked boolean thật đi lockText riêng), nên boolean vô hướng
  // và phần tử boolean trong mảng là sai kiểu: hiện '—'/bỏ phần tử
  // thay 'Có'/'Không' như tên/mã thật, bảng Khoa lùi mã như
  // deptOptionsFromRows. Mảng vô hướng còn lại vẫn nối chủ đích
  // dot-1756; số thật kể cả 0 giữ nguyên qua displayText.
  if (typeof v === 'boolean') return '—';
  if (Array.isArray(v)) {
    return displayText(v.filter((x) => typeof x !== 'boolean'));
  }
  return displayText(v);
}
function text(v: unknown): string {
  return userCellText(v);
}

/**
 * Option dropdown khoa từ dòng thật (dot-1563): mã đệm ' KS01 '/'ks01'
 * là MỘT khoa (lọc BFF không phân biệt hoa/thường + route trim tham
 * số) nên dedupe theo mã trim/thường, giữ dạng mã đầu tiên đã trim;
 * mã chỉ-khoảng-trắng không thành option trắng; tên khoa trống/đệm
 * lùi về mã (không hiện '   (KS01)'). Trước đây option sinh từ dòng
 * departmentCode đệm chọn vào bị route trim rồi lọc trượt chính dòng
 * đó, và ' KS01 '/'KS01' thành 2 option cùng khoa.
 */
export function deptOptionsFromRows(
  rows: Pick<UserRow, 'departmentCode' | 'departmentName'>[],
): { code: string; name: string }[] {
  const seen = new Map<string, { code: string; name: string }>();
  for (const row of rows) {
    // dot-1652: mã/tên khoa số từng vỡ .trim() cả dropdown.
    const code =
      typeof row.departmentCode === 'string' ||
      (typeof row.departmentCode === 'number' &&
        Number.isFinite(row.departmentCode))
        ? String(row.departmentCode).trim()
        : '';
    // dot-1951: -Infinity (số hoặc chuỗi đệm) từng lọt thành option
    // mã '-Infinity' vì chỉ lọc 'NaN'/'Infinity'.
    if (
      !code ||
      code === 'NaN' ||
      code === 'Infinity' ||
      code === '-Infinity'
    )
      continue;
    const key = code.toLowerCase();
    const existing = seen.get(key);
    if (!existing || existing.name === existing.code) {
      // dot-1756: tên khoa mảng vô hướng nối như ô hiển thị thay vì
      // lùi về mã; object/boolean vẫn lùi mã như cũ.
      const name =
        typeof row.departmentName === 'string' ||
        (typeof row.departmentName === 'number' &&
          Number.isFinite(row.departmentName))
          ? String(row.departmentName).trim()
          : Array.isArray(row.departmentName)
            ? userCellText(row.departmentName).replace(/^—$/, '')
            : '';
      // dot-1951: dòng trùng mã (đệm/hoa-thường) đến sau có tên
      // thật từng bị dedupe bỏ qua, option giữ tên lùi mã của dòng
      // đầu; nâng tên thật, giữ dạng mã đầu tiên đã trim.
      if (name) seen.set(key, { code: existing?.code ?? code, name });
      else if (!existing) seen.set(key, { code, name: code });
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

/** Nhãn zt dùng chung danh sách/chi tiết: trim mã đệm, trống -> '' (không hiện hậu tố rỗng).
 * dot-1548: zt có thể là SỐ (BFF looseStr, test dot-114 khóa zt:1) nên
 * String(...) trước trim — (zt ?? '').trim() vỡ cả list/detail khi zt số. */
export function ztLabel(zt: unknown): string {
  // dot-1607: zt NaN/Infinity không hiện hậu tố 'Trạng thái NaN'.
  // dot-1662: zt boolean/object từng hiện 'Trạng thái true'/
  // '[object Object]'.
  if (
    typeof zt !== 'string' &&
    !(typeof zt === 'number' && Number.isFinite(zt))
  ) {
    return '';
  }
  const code = String(zt).trim();
  if (code === '') return '';
  // dot-1743: zt '01'/'00'/'1.0' là trạng thái thật, không phải lạ.
  if (normalizeNumericCode(code) === '1') return 'Đang dùng';
  if (normalizeNumericCode(code) === '0') return 'Ngừng dùng';
  return `Trạng thái ${code}`;
}

/** Trạng thái khóa — chỉ ghi đúng giá trị dữ liệu, không suy diễn thêm. */
export function lockText(locked: unknown): string {
  // dot-1662: locked 1/0/'true'/'false' từ vendor đổi kiểu từng
  // hiện 'Không rõ' dù trạng thái khóa đọc được.
  if (locked === true || locked === 1) return 'Đã khóa';
  if (locked === false || locked === 0) return 'Không khóa';
  if (typeof locked === 'string') {
    const code = locked.trim().toLowerCase();
    if (normalizeNumericCode(code) === '1' || code === 'true') return 'Đã khóa';
    if (normalizeNumericCode(code) === '0' || code === 'false') return 'Không khóa';
  }
  return 'Không rõ';
}

/**
 * Link chi tiết người dùng (dot-1578): account đệm trim; account
 * trống/trắng -> null (không link chết /nguoi-dung/ hay /%20%20).
 */
export function userDetailHref(account: unknown): string | null {
  const a =
    typeof account === 'string' ||
    (typeof account === 'number' && Number.isFinite(account))
      ? String(account).trim()
      : '';
  return a === '' ? null : `/nguoi-dung/${encodeURIComponent(a)}`;
}

/** Khóa dòng người dùng: account/id đệm trim, trắng lùi chỉ số. */
export function userRowKey(
  row: Pick<UserRow, 'account' | 'id'>,
  index: number,
): string {
  const keyText = (v: unknown): string =>
    // dot-1756: account/id NaN/Infinity từng thành khóa 'NaN' trùng
    // mọi dòng sai kiểu như catalogRowKey dot-1662.
    typeof v === 'string' ||
    (typeof v === 'number' && Number.isFinite(v))
      ? String(v).trim()
      : '';
  return keyText(row.account) || keyText(row.id) || String(index);
}

function shortOrgId(organizeId: unknown): string {
  const id =
    typeof organizeId === 'string' ||
    (typeof organizeId === 'number' && Number.isFinite(organizeId))
      ? String(organizeId).trim()
      : '';
  if (!id) return '—';
  return id.length > 13 ? `${id.slice(0, 8)}…` : id;
}

/**
 * Offset trang tiếp theo để gom dropdown khoa (dot-1690, sửa dot-1704):
 * route cap limit 100 nên trước đây chỉ 100 user đầu được xét — khoa
 * chỉ có user từ vị trí 101 trở đi không bao giờ vào dropdown. Gom
 * tiếp tới khi đủ total hoặc trần 1000 (cùng trần BFF lọc khoa
 * DEPT_FILTER_FETCH_LIMIT).
 * dot-1704 (verify dot-1690 §3): offset là cửa sổ phía vendor
 * [offset, offset+limit) nên bước tiếp luôn là offset+limit bất kể
 * số dòng trang hiện tại (pageRows chỉ giữ trong chữ ký để
 * caller/test cũ rõ ngữ cảnh); dừng khi cửa sổ kế chạm
 * min(total, cap), trần cap chặn lặp vô hạn. dot-2197: BFF/client
 * không còn lọc lặng dòng rác nên trang ngắn hơn cửa sổ là lệch
 * spec — caller báo lỗi gom khoa (thử lại dot-1964) thay vì gom
 * tiếp trên dữ liệu thiếu; total qua usersPageState đã là số
 * nguyên thật, không safeCount lùi nữa.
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
  // dot-1964: gom dropdown khoa lỗi giữa chừng từng break im lặng —
  // khoa thiếu khỏi dropdown mà không dấu hiệu/thử lại (chỉ tải 1
  // lần lúc mount); cờ lỗi + nonce để thử lại riêng phần khoa.
  const [deptOptionsError, setDeptOptionsError] = useState(false);
  const [deptReloadNonce, setDeptReloadNonce] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  // dot-1631: đổi khoa/trang/thứ tự nhanh, response cũ về muộn từng
  // ghi đè danh sách mới (rows/total lệch trang đang xem).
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
      // dot-2197: payload lệch spec BFF (dòng rác, total sai kiểu/
      // nhỏ hơn cửa sổ, trang ngắn) không còn objectRows lọc lặng
      // + safeCount thành tổng/rỗng giả — lỗi tường minh. Rỗng
      // thật []/0 và trang vượt cuối []/total>0 giữ nguyên.
      const pageState = r.ok
        ? usersPageState<UserRow>(body, (page - 1) * pageSize, pageSize)
        : null;
      if (pageState === null) {
        throw new Error(
          errorText(
            r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`,
            body?.error,
          ),
        );
      }
      if (seq !== seqRef.current) return;
      setRows(pageState.data);
      setTotal(pageState.total);
    } catch (e: unknown) {
      if (seq === seqRef.current) {
        setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      }
    }
  }, [page, pageSize, order, appliedKeyword, dept]);

  useEffect(() => {
    void load();
  }, [load]);

  // Dropdown khoa: lấy từ khoa có thật trong dữ liệu trả về.
  // dot-1690: phân trang gom tới total/trần 1000 thay vì chỉ 100
  // user đầu (khoa của user thứ 101+ từng thiếu khỏi dropdown).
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
          // dot-2197: trang lệch spec (dòng rác/trang ngắn/total
          // sai kiểu) -> failed + thử lại dot-1964, không lọc lặng
          // rồi gom khoa thiếu im lặng như objectRows/safeCount cũ.
          const pageState = r.ok ? usersPageState<UserRow>(body, offset, 100) : null;
          if (pageState === null) { failed = true; break; }
          collected.push(...pageState.data);
          // dot-1704: bước theo cửa sổ vendor offset+100.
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
        if (collected.length > 0) {
          setDeptOptions(deptOptionsFromRows(collected));
        }
        setDeptOptionsError(failed);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [deptReloadNonce]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  // dot-1619: tổng co lại (lọc/xóa) làm page vượt cuối hiện
  // 'Trang 999/5' + bảng rỗng; kẹp về trang cuối và tải lại.
  useEffect(() => {
    if (rows !== null && page > totalPages) setPage(totalPages);
  }, [rows, page, totalPages]);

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
          // dot-1951: applied từng giữ đệm thô (' a ' khác 'a' nên
          // tải lại cùng truy vấn) và nộp lại đúng từ khóa ở trang
          // 1 không đổi state nên không thử lại được; trim khi áp,
          // trùng hẳn thì tải thẳng.
          const q = keyword.trim();
          if (q === appliedKeyword.trim() && page === 1) {
            void load();
            return;
          }
          setAppliedKeyword(q);
          setPage(1);
        }}
      >
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm theo tên nhân viên / mã tài khoản
          <input
            name="keyword"
            aria-label="Tìm kiếm theo tên nhân viên / mã tài khoản"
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
            name="departmentCode"
            aria-label="Khoa"
            data-testid="nguoi-dung-dept"
            value={dept}
            onChange={(e) => {
              setDept(e.target.value);
              setPage(1);
            }}
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          >
            <option value="">Tất cả khoa</option>
            {deptOptions.map((d, di) => (
              <option key={`${d.code}-${di}`} value={d.code}>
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
            name="pageSize"
            aria-label="Số dòng / trang"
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
              render: (r: UserRow) => {
                const href = userDetailHref(r.account);
                return href ? (
                  <Link prefetch={false}
                    href={href}
                    data-testid={`nguoi-dung-row-${normalizeTestId(text(r.account), 'row')}`}
                    className="font-mono text-[13px] font-medium text-teal-800 underline hover:text-teal-900"
                  >
                    {text(r.account)}
                  </Link>
                ) : (
                  text(r.account)
                );
              },
            },
            { key: 'name', header: 'Tên nhân viên', render: (r: UserRow) => text(r.name) },
            {
              key: 'dept',
              header: 'Khoa',
              render: (r: UserRow) =>
                text(r.departmentName) !== '—'
                  ? `${text(r.departmentName)} (${text(r.departmentCode)})`
                  : text(r.departmentCode),
            },
            {
              key: 'org',
              header: 'Tổ chức',
              render: (r: UserRow) =>
                text(r.organizeName) !== '—' ? (
                  text(r.organizeName)
                ) : (
                  <span title={text(r.organizeId)} className="font-mono text-[13px]">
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
                  {ztLabel(r.zt) ? ` (${ztLabel(r.zt)})` : ''}
                </span>
              ),
            },
            {
              key: 'detail',
              header: '',
              render: (r: UserRow) => {
                const href = userDetailHref(r.account);
                return href ? (
                  <Link prefetch={false}
                    href={href}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Xem chi tiết
                  </Link>
                ) : (
                  '—'
                );
              },
            },
          ]}
          rows={rows}
          getRowKey={(row, i) => userRowKey(row, i)}
          emptyTitle={appliedKeyword.trim() || dept ? 'Không tìm thấy người dùng nào' : 'Chưa có người dùng nào'}
          emptyDescription={
            appliedKeyword.trim() || dept
              ? 'Thử từ khóa khác hoặc xóa bộ lọc khoa.'
              : 'Danh sách người dùng hiện đang trống.'
          }
        />
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600" data-testid="nguoi-dung-pagination">
        Trang {safePage} / {totalPages} — tổng {total} người dùng.
        <button
          type="button"
          data-testid="nguoi-dung-prev"
          disabled={safePage <= 1}
          onClick={() => setPage(safePage - 1)}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
        >
          Trang trước
        </button>
        <button
          type="button"
          data-testid="nguoi-dung-next"
          disabled={safePage >= totalPages}
          onClick={() => setPage(safePage + 1)}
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
