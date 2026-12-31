'use client';
// Vòng 83 S3 (a11y): đích nhận tiêu điểm chương trình trong tệp
// này thêm vòng nhấn khi nhận tiêu điểm và đủ bốn lớp viền
// Highlight ở forced-colors — trước đây nhánh tiêu điểm thường
// tắt viền, chỉ còn viền bàn phím nên sau bấm chuột vô hình.
import { friendlyErrorMessage } from '@his-next/i18n';
import { errorText } from '@/lib/identity-text';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createLatestRequest } from '@/lib/latest-request';
import Link from 'next/link';
import { AppTable } from '@his-next/ui-web';
import { Mau3ErrorState as ErrorState, Mau3LoadingState as LoadingState, mau3EmptyTableCls } from '@/components/Mau3States';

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

// Vòng 87 S3 a11y: ô trống hiện dấu gạch cho mắt nhưng trình
// đọc màn hình đọc rõ "Chưa có…" (mẫu vòng 45/85 S3) thay vì
// ô rỗng/dấu câu bị bỏ qua; chữ thật giữ nguyên.
function EmptyCellText({ text, srText }: { text: string; srText: string }) {
  if (text === '—' || text === '') {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{srText}</span>
      </>
    );
  }
  return <>{text}</>;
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
 * Vòng 59 S3 (a11y): tên truy cập liên kết mã tài khoản mở
 * đầu bằng chính mã nhìn thấy (nhãn trong tên, WCAG 2.5.3);
 * câu hướng dẫn lọc nói đúng hành vi thật là chọn khoa áp
 * dụng ngay như sắp xếp/số dòng, không phải chờ bấm Tìm kiếm.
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
  const errorRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<'count' | 'search' | 'dept' | 'sort' | 'pageSize' | null>(null);
  useEffect(() => {
    // Vòng 57 S3 (a11y): tải lại mà lỗi thì màn lỗi thay cả
    // form/bảng, ý định tiêu điểm cũ không bao giờ áp được và
    // tiêu điểm rơi về body (kể cả bấm "Thử lại" rồi lỗi lại).
    // Lỗi về thì đưa tiêu điểm về vùng lỗi và xóa ý định cũ;
    // thử lại thành công vẫn về dòng đếm như tìm kiếm.
    if (loadError && pendingFocusRef.current) {
      pendingFocusRef.current = null;
      errorRef.current?.focus();
      return;
    }
    if (rows === null || !pendingFocusRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    if (target === 'count') countRef.current?.focus();
    else if (target === 'search') searchInputRef.current?.focus();
    else if (target === 'dept') deptSelectRef.current?.focus();
    else if (target === 'sort') sortButtonRef.current?.focus();
    else pageSizeSelectRef.current?.focus();
  }, [rows, loadError]);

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
      <div ref={errorRef} tabIndex={-1} role="group" aria-label="Lỗi tải danh sách người dùng" data-testid="nguoi-dung-error" className="w-full min-w-0 max-w-none rounded-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
        <ErrorState title="Không tải được danh sách người dùng" description={loadError} onRetry={() => { pendingFocusRef.current = 'count'; void load(); }} />
        <p className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-medium text-[#003087] shadow-none">
          Nguồn: danh sách người dùng từ hệ thống gốc.
        </p>
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid="nguoi-dung-loading" className="w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-5 shadow-none">
        <p className="mb-3 text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị · Người dùng</p>
        <LoadingState label="Đang tải danh sách người dùng…" />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-none space-y-4">
      {/* Vòng 37 S4 mẫu 3: thanh công cụ/tổng quan/bảng trắng viền xám,
          xanh #003087 duy nhất, đích chạm >=44px, focus ring; logic giữ nguyên. */}
      <form
        className="flex flex-wrap items-end gap-3 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none"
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
          <div className="flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị · Người dùng</p>
            <span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#003087] shadow-none">
              Dữ liệu thật · Chỉ đọc
            </span>
          </div>
          <h2 className="mt-2 flex items-center gap-2.5 text-base font-bold tracking-tight text-[#1F2A33]">
            Bộ lọc danh sách
          </h2>
          <p className="mt-1 text-sm leading-6 text-[#5A6B76]">Nhập từ khóa rồi bấm Tìm kiếm; chọn khoa, đổi sắp xếp và số dòng áp dụng ngay cho trang hiện tại.</p>
        </div>
        <label className="flex min-w-0 flex-1 basis-56 flex-col gap-1.5 text-sm font-semibold text-[#1F2A33]">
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
            className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#1F2A33] shadow-none outline-none transition-shadow placeholder:text-[#5A6B76] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-[#1F2A33]">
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
            className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#1F2A33] shadow-none outline-none transition-shadow focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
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
          <span className="flex items-center gap-2 text-sm text-[#B91C1C]">
            <span id="nguoi-dung-dept-error" role="alert">Chưa tải đủ danh sách khoa.</span>
            <button
              type="button"
              data-testid="nguoi-dung-dept-retry"
              aria-label="Thử lại khoa — tải lại danh sách khoa cho bộ lọc người dùng"
              onClick={() => { setDeptOptionsError(false); setDeptReloadNonce((n) => n + 1); deptSelectRef.current?.focus(); }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 text-sm font-semibold text-[#003087] shadow-none transition-colors hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
            >
              Thử lại khoa
            </button>
          </span>
        ) : null}
        <button
          type="submit"
          data-testid="nguoi-dung-search-btn"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm bg-[#003087] px-5 text-sm font-semibold text-white shadow-none transition-colors hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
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
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 text-sm font-semibold text-[#1F2A33] shadow-none transition-colors hover:border-[#003087] hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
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
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 text-sm font-semibold text-[#1F2A33] shadow-none transition-colors hover:border-[#003087] hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
          >
            Xóa bộ lọc
          </button>
        ) : null}
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-[#1F2A33]">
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
            className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#1F2A33] shadow-none outline-none transition-shadow focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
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
        <li className="min-h-[44px] rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Tổng người dùng</p>
          <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-[#1F2A33]">{total.toLocaleString('vi-VN')}</p>
          <p className="mt-1 text-sm text-[#5A6B76]">Theo điều kiện lọc hiện tại</p>
        </li>
        <li className="min-h-[44px] rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Đang hiển thị</p>
          <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-[#1F2A33]">{rows.length.toLocaleString('vi-VN')}</p>
          <p className="mt-1 text-sm text-[#5A6B76]">Trang {page} / {totalPages}</p>
        </li>
        <li className="min-h-[44px] rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Đã khóa trên trang này</p>
          <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-[#1F2A33]">{lockedOnPage.toLocaleString('vi-VN')}</p>
          <p className="mt-1 text-sm text-[#5A6B76]">Chỉ tính các dòng đang hiển thị</p>
        </li>
      </ul>

      <p ref={countRef} tabIndex={-1} role="status" aria-live="polite" className="w-full min-w-0 max-w-none break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium tabular-nums text-[#003087] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]" data-testid="nguoi-dung-count">
        <span className="text-[#1F2A33]">Tổng số: {rows.length.toLocaleString('vi-VN')} / {total.toLocaleString('vi-VN')} người dùng
        {appliedKeyword.trim() ? ` — khớp từ khóa “${appliedKeyword.trim()}”` : ''}
        {deptLabel ? ` — khoa ${deptLabel}` : ''}</span>
      </p>

      <div role="region" aria-label="Danh sách người dùng, cuộn ngang để xem thêm cột" tabIndex={0} className="w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#D0D7DE] bg-white shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
        {/* Vòng 46 S3 (a11y): chỉ một lớp cuộn ngang — lớp ngoài
            role region tabIndex 0 là lớp cuộn thật; lớp trong
            trước đây cũng overflow-x-auto nên nó mới là lớp cuộn,
            phím mũi tên khi tiêu điểm ở vùng ngoài không cuộn
            được nội dung khuất. */}
        <div data-testid="nguoi-dung-table" className={`his-crud-table w-full min-w-0 max-w-none rounded-sm ${mau3EmptyTableCls}`}>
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
                  // Vòng 59 S3 (a11y, nhãn trong tên WCAG 2.5.3):
                  // chữ nhìn thấy của liên kết là mã tài khoản nên
                  // tên truy cập mở đầu bằng chính mã đó, rồi mới
                  // tới hành động và tên nhân viên.
                  aria-label={`${text(r.account)} — xem hồ sơ người dùng ${text(r.name)}`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center break-all rounded-sm px-1 font-mono text-sm font-semibold text-[#003087] underline decoration-[#003087] underline-offset-4 transition-colors hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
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
                  <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white shadow-none text-sm font-bold text-[#003087]">
                    {(r.name ?? '').trim().charAt(0).toUpperCase() || '?'}
                  </span>
                  <span className="min-w-0 font-semibold text-[#1F2A33]"><EmptyCellText text={text(r.name)} srText="Chưa có tên nhân viên" /></span>
                </span>
              ),
            },
            {
              key: 'dept',
              header: 'Khoa',
              render: (r: UserRow) =>
                (r.departmentName ?? '').trim() ? (
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="min-w-0 font-semibold text-[#1F2A33]">{(r.departmentName ?? '').trim()}</span>
                    <span className="min-w-0 break-words font-mono text-sm font-semibold text-[#003087]"><EmptyCellText text={text(r.departmentCode)} srText="Chưa có mã khoa" /></span>
                  </span>
                ) : (
                  <EmptyCellText text={text(r.departmentCode)} srText="Chưa có mã khoa" />
                ),
            },
            {
              key: 'org',
              header: 'Tổ chức',
              // dot-1410: chỉ tên tổ chức; organizeId là GUID kỹ thuật, không hiện thô.
              render: (r: UserRow) =>
                r.organizeName?.trim() ? (
                  <span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words text-left font-medium text-[#003087]">
                    <span className="min-w-0 break-words">{r.organizeName.trim()}</span>
                  </span>
                ) : (
                  // Vòng 46 S3 (a11y): ô tổ chức trống hiện dấu gạch
                  // cho mắt nhưng trình đọc màn hình đọc rõ thay vì
                  // chỉ đọc dấu gạch vô nghĩa (mẫu vòng 45 S3).
                  <><span aria-hidden="true">—</span><span className="sr-only">Chưa có tên tổ chức</span></>
                ),
            },
            {
              key: 'status',
              header: 'Trạng thái',
              render: (r: UserRow) => (
                <span
                  className={`flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words text-left text-sm font-semibold ${
                    r.locked === true ? 'text-[#B91C1C]' : 'text-[#1F2A33]'
                  }`}
                >
                  <span aria-hidden="true" className={r.locked === true ? 'h-2 w-2 shrink-0 rounded-full bg-red-700' : 'h-2 w-2 shrink-0 rounded-full bg-[#003087]'} />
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
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 text-sm font-semibold text-[#1F2A33] shadow-none transition-colors hover:border-[#003087] hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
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

      {/* Vòng 58 S3 (a11y): nút biên aria-disabled lấy chữ/viền
          GrayText trong forced-colors như CatalogClient — trình
          duyệt không tự xám aria-disabled như disabled gốc. */}
      <nav aria-label="Phân trang danh sách người dùng" className="flex flex-wrap items-center gap-3 rounded-sm border border-[#D0D7DE] bg-white px-4 py-3 text-sm font-medium text-[#1F2A33] shadow-none" data-testid="nguoi-dung-pagination">
        <span>Trang {page} / {totalPages} — tổng {total} người dùng.</span>
        <button
          type="button"
          data-testid="nguoi-dung-prev"
          aria-label={page <= 1 ? 'Trang trước — đã ở trang đầu tiên, không có trang trước — danh sách người dùng' : `Trang trước, tới trang ${page - 1} — danh sách người dùng`}
          aria-disabled={page <= 1}
          onClick={() => { if (page <= 1) return; pendingFocusRef.current = 'count'; setPage(page - 1); }}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 text-sm font-semibold text-[#1F2A33] shadow-none transition-colors hover:border-[#003087] hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 aria-disabled:cursor-not-allowed aria-disabled:border-[#D0D7DE] aria-disabled:bg-[#F0F4F5] aria-disabled:text-[#5A6B76] aria-disabled:hover:border-[#D0D7DE] aria-disabled:hover:bg-[#F0F4F5] aria-disabled:shadow-none aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText]"
        >
          Trang trước
        </button>
        <button
          type="button"
          data-testid="nguoi-dung-next"
          aria-label={page >= totalPages ? 'Trang sau — đã ở trang cuối cùng, không có trang sau — danh sách người dùng' : `Trang sau, tới trang ${page + 1} — danh sách người dùng`}
          aria-disabled={page >= totalPages}
          onClick={() => { if (page >= totalPages) return; pendingFocusRef.current = 'count'; setPage(page + 1); }}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 text-sm font-semibold text-[#1F2A33] shadow-none transition-colors hover:border-[#003087] hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 aria-disabled:cursor-not-allowed aria-disabled:border-[#D0D7DE] aria-disabled:bg-[#F0F4F5] aria-disabled:text-[#5A6B76] aria-disabled:hover:border-[#D0D7DE] aria-disabled:hover:bg-[#F0F4F5] aria-disabled:shadow-none aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText]"
        >
          Trang sau
        </button>
      </nav>

      <p className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2.5 text-left text-sm font-medium leading-6 text-[#003087] shadow-none">
        Nguồn: danh sách người dùng từ hệ thống gốc. Khi tên tổ chức trống trong dữ liệu gốc, cột Tổ chức hiển thị dấu gạch ngang, không hiện mã kỹ thuật.
      </p>
    </div>
  );
}
