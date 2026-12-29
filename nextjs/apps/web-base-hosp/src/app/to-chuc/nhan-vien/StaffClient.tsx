'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2709 X-36
import { ToChucStats } from '../ToChucPremium';

/**
 * Bảng nhân viên chỉ-đọc qua BFF (API.Manage HisDoctorQuery,
 * dot-131 #144). Mỗi dòng là một chức vụ của một người —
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
 * crash render, distinctPeople/upstreamTotal Infinity/âm/lẻ hiện thô.
 *
 * dot-2171 (partial-fix124, residual verify163): mẫu lọc-dòng/
 * fallback-count dot-2104 chưa theo fail-closed usersPageState
 * dot-2168/2169 — dòng rác bị lọc thành thiếu/rỗng giả, count hỏng
 * lùi 0/rows.length và upstreamTotal < dòng thật bị Math.max nâng
 * thành tổng giả khi BFF lạ. Đối chiếu spec trực tiếp: BFF
 * GET /api/to-chuc/nhan-vien (lib/staff.ts staffOk/fetchStaffList) ok:true luôn
 * trả data là mảng dòng object qua normalizeStaff (getHisDoctor
 * typedRows(HisDoctorSchema) parse từng dòng upstream), KHÔNG
 * phân trang nên total === rows.length (khác usersPageState phân
 * trang total >= rows.length), distinctPeople =
 * countDistinctPeople(rows) nên 0 <= distinctPeople <= rows.length,
 * upstreamTotal = all.length trước lọc keyword nên
 * upstreamTotal >= rows.length. .NET gốc: LISController.
 * HisDoctorQuery -> LisHisDoctorDmnService.HisDoctorQuery trả
 * BusResult<List<HisDoctorEntity>> (FindAll; null -> FAIL, không
 * ok) — không total/phân trang upstream, các count đều BFF suy ra
 * như trên. []+total/distinct/upstream 0 là rỗng thật; []+0/0+
 * upstream>0 là lọc keyword không khớp (tương đương trang vượt
 * cuối) hợp lệ. Nay lệch spec -> null để caller hiện lỗi tường
 * minh, không lọc/fallback lặng; payload đúng spec giữ nguyên.
 */
export function staffPageState(
  data: unknown,
  total: unknown,
  distinctPeople: unknown,
  upstreamTotal: unknown,
): { rows: StaffRow[]; total: number; distinctPeople: number; upstreamTotal: number } | null {
  if (!Array.isArray(data)) return null;
  const rows: StaffRow[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    rows.push(row as StaffRow);
  }
  const count = (v: unknown): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null;
  const totalCount = count(total);
  const distinct = count(distinctPeople);
  const upstream = count(upstreamTotal);
  if (totalCount === null || totalCount !== rows.length) return null;
  if (distinct === null || distinct > rows.length) return null;
  if (upstream === null || upstream < rows.length) return null;
  return { rows, total: totalCount, distinctPeople: distinct, upstreamTotal: upstream };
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

export function StaffClient() {
  const [rows, setRows] = useState<StaffRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [distinctPeople, setDistinctPeople] = useState(0);
  const [upstreamTotal, setUpstreamTotal] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');

  // dot-1941: load không seq - đổi từ khoa nhanh, phản hoi cham
  // của yêu cầu cu ghi đè kết qua mới (mẫu seqRef nơi khác).
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setRows(null);
    setLoadError(null);
    const params = new URLSearchParams();
    if (appliedKeyword.trim()) params.set('keyword', appliedKeyword.trim());
    try {
      const qs = params.toString();
      const r = await fetch(`/api/to-chuc/nhan-vien${qs ? `?${qs}` : ''}`, { credentials: 'same-origin' });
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
      // dot-2171: payload lệch spec BFF/.NET là lỗi tường minh,
      // không lọc dòng/fallback count thành rỗng/thiếu/tổng giả.
      const pageState = staffPageState(body.data, body.total, body.distinctPeople, body.upstreamTotal);
      if (!pageState) throw new Error('Dữ liệu nhân viên trả về không đúng định dạng');
      setRows(pageState.rows);
      setTotal(pageState.total);
      setDistinctPeople(pageState.distinctPeople);
      setUpstreamTotal(pageState.upstreamTotal);
    } catch (e: unknown) {
      if (seq !== seqRef.current) return;
      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    }
  }, [appliedKeyword]);

  useEffect(() => {
    void load();
  }, [load]);

  // dot-2731 (review133 X-21): board kết quả là landmark đích
  // aria-controls của submit + đích trả focus khi nút Thử lại
  // đang focus unmount lúc load() xóa lỗi (focus rơi BODY).
  const resultsRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (rows === null && !loadError) return;
    pendingFocusRef.current = false;
    if (document.activeElement === document.body) {
      resultsRef.current?.focus();
    }
  }, [rows, loadError]);

  // dot-2709 (review130 X-36): nhãn đếm aria-live bền vững 3
  // trạng thái phía trên branch loading/lỗi/bảng; thành công giữ
  // nguyên văn nhãn dòng chức vụ/người + hậu tố từ khóa. Lưới
  // không phân trang nên showPage:false, không bịa đoạn trang.
  const countLabel =
    rows !== null && !loadError
      ? `Tổng số: ${total} / ${upstreamTotal} dòng chức vụ · ${distinctPeople} người${appliedKeyword.trim() ? ` — khớp từ khóa “${appliedKeyword.trim()}”` : ''}`
      : pagedCountStateLabel({
          loading: rows === null && !loadError,
          error: loadError ?? '',
          total: null,
          unit: 'dòng chức vụ',
          page: 1,
          totalPages: null,
          showPage: false,
        });

  return (
    <div>
      {/* dot-3303 premium: thẻ chỉ số từ số thật đã tải (đang tải/lỗi
          không hiện thẻ); nhãn đếm aria-live cũ giữ nguyên bên dưới. */}
      {rows !== null && !loadError ? (
        <ToChucStats
          testId="nhan-vien-stats"
          stats={[
            { label: 'Dòng chức vụ', value: String(total), hint: 'Theo từ khóa tìm kiếm hiện tại', tone: 'ocean', icon: 'chuc-vu' },
            { label: 'Số người', value: String(distinctPeople), hint: 'Một người có thể giữ nhiều chức vụ', tone: 'navy', icon: 'nhan-vien' },
            { label: 'Toàn bộ nguồn', value: String(upstreamTotal), hint: 'Dòng chức vụ trước khi lọc từ khóa', tone: 'accent', icon: 'to-chuc' },
            { label: 'Đang hiển thị', value: String(rows.length), hint: 'Dòng trong bảng bên dưới', tone: 'slate', icon: 'menu' },
          ]}
        />
      ) : null}
      <form
        role="search"
        aria-label="Tìm nhân viên"
        className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm border-t-4 border-t-[#0A4D73] bg-gradient-to-b from-white to-[#F4F9FC]/50 shadow-md ring-1 ring-slate-200/60"
        onSubmit={(e) => {
          e.preventDefault();
          pendingFocusRef.current = true;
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
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-base shadow-sm outline-none focus:border-[#0A4D73] focus:ring-2 focus:ring-[#0A5C8C]"
          />
        </label>
        <button
          type="submit"
          data-testid="nhan-vien-search-btn"
          aria-controls="nhan-vien-results"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] px-5 text-sm font-semibold text-white shadow-sm hover:from-[#073B5C] hover:to-[#04263B]"
        >
          Tìm kiếm
        </button>
      </form>

      <p className="his-table-count mb-3 text-sm text-slate-600" data-testid="nhan-vien-count" aria-live="polite">{countLabel}</p>

      <div
        id="nhan-vien-results"
        ref={resultsRef}
        role="region"
        aria-label="Kết quả danh sách nhân viên"
        tabIndex={-1}
        aria-busy={rows === null && !loadError}
      >
      {loadError ? (
        <div data-testid="nhan-vien-error">
          <ErrorState title="Không tải được danh sách nhân viên" description={loadError} onRetry={() => { pendingFocusRef.current = true; void load(); }} />
          <p className="mt-2 text-sm text-slate-600">
            Nguồn: danh sách nhân viên từ hệ thống gốc.
          </p>
        </div>
      ) : rows === null ? (
        <div data-testid="nhan-vien-loading">
          <LoadingState label="Đang tải danh sách nhân viên…" />
        </div>
      ) : (
      <div data-testid="nhan-vien-table" className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-md ring-1 ring-slate-200/70">
        <AppTable
          caption="Danh sách nhân viên theo chức vụ"
          columns={[
            { key: 'code', header: 'Mã nhân viên', render: (r: StaffRow) => <span className="his-code-chip font-mono text-[13px]">{text(r.code)}</span> },
            { key: 'name', header: 'Họ tên', render: (r: StaffRow) => text(r.name) },
            { key: 'position', header: 'Chức vụ / vị trí', render: (r: StaffRow) => text(r.position) },
            { key: 'title', header: 'Chức danh', render: (r: StaffRow) => text(r.title) },
            { key: 'deptRole', header: 'Vai trò khoa (LIS)', render: (r: StaffRow) => text(r.deptRole) },
            { key: 'hisCode', header: 'Mã HIS', render: (r: StaffRow) => <span className="his-code-chip font-mono text-[13px]">{text(r.hisCode)}</span> },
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
      )}
      </div>
    </div>
  );
}
