'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ContentLink } from '@/components/ContentLink';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { buildDepartmentOptions, deptOptionsNextOffset } from '@/lib/department-options';
import { trimmedCode, uniqueRowKey } from '@/lib/code-match';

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
  // dot-1865 (fix-forward verify dot-1860): giá trị toàn khoảng trắng
  // (cột char đệm hệ gốc) là trống như '' — hiện '—', giá trị thật giữ
  // nguyên văn kể cả đệm hai đầu, số 0 giữ '0'.
  // dot-2049: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity') như SsoAdminGrids dot-2047.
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

/**
 * vòng 26 S2: ô trống "—" trần bị trình đọc màn hình đọc thành
 * dấu gạch — mắt thấy gạch, trình đọc nghe rõ là trống như
 * ManageBrowse/Field chi tiết người dùng (vòng 23 S3).
 */
function dashAware(value: string) {
  // MRQC r73 S2 (residual vòng 71): dashAware chỉ chặn "—" đúng
  // một dạng nên "-"/" — " đệm cột char hiện gạch trần cho trình
  // đọc màn hình; trim rồi chặn cả hai dạng gạch như nameLabel
  // vòng 64–71, giá trị thật giữ nguyên.
  const trimmed = value.trim();
  return trimmed === '—' || trimmed === '-' ? (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Không có dữ liệu</span>
    </>
  ) : (
    value
  );
}

/**
 * MRQC r38 S3: tên người dùng rỗng thành "—" qua text() — đưa
 * thẳng vào aria-label liên kết dòng thì trình đọc nghe dấu
 * gạch, không phân biệt được người; lùi về "Chưa có tên" như
 * cây chọn người dùng, người có tên giữ nguyên tên.
 */
function nameLabel(v: unknown, fallback: string): string {
  const t = text(v).trim();
  return t === '—' || t === '-' ? fallback : t;
}

function userDisplayName(row: UserRow): string {
  // MRQC r68 S2: text() giữ đệm cột char — tên ghép vào aria-label
  // phải trim, không để trình đọc nghe đệm hai đầu tên.
  // MRQC r73 S2: tên gạch trần "-"/" — " cũng là chưa có tên,
  // không để aria-label nghe dấu gạch thay tên người.
  return nameLabel(row.name, 'Chưa có tên');
}

/** Trạng thái khóa — chỉ ghi đúng giá trị dữ liệu, không suy diễn thêm. */
export function lockText(locked: boolean | null): string {
  if (locked === true) return 'Đã khóa';
  if (locked === false) return 'Không khóa';
  return 'Không rõ';
}


/**
 * dot-2107 (partial-fix62): chốt semantics total theo mẫu
 * dot-2104..2106 — BFF total zod int().nonnegative() nên số
 * lẻ/âm/Infinity/1e21/chuỗi là hỏng; dòng null/số/chuỗi/mảng
 * lồng từng crash render, total nhỏ hơn dòng thật hiện tổng sai.
 *
 * dot-2170 (partial-fix123, residual verify162): mẫu lọc-dòng/
 * fallback-total chưa theo fail-closed mới nhất (ssoAdminGridState
 * dot-2163/2164/2165, usersPageState web-or dot-2168 + herp/
 * base-hosp/base-web dot-2169) — dòng rác bị lọc thành thiếu/rỗng
 * giả, total hỏng lùi rows.length và total < dòng thật bị Math.max
 * nâng thành tổng giả khi BFF lạ. Đối chiếu spec từng portal:
 * BFF GET /api/nguoi-dung (lib/users.ts usersOk/fetchSysUserPage)
 * ok:true luôn trả data là mảng dòng object qua toPublicUser
 * (SysUserRowSchema parse từng dòng, loại userPassword/
 * userSecretkey; dòng không-object ném -> BFF 502, không ok:true)
 * và total safe-int >=0 (zod int().nonnegative() dot-2081, hoặc
 * filtered.length khi lọc khoa >= lát trang trả về). .NET gốc:
 * SysUserDmnService.GetPagintionUserList ->
 * BaseDmnService.GetJoinOrderbyPageList trả PageResponseRow
 * {rows: lát trang, total: totalNumber SqlSugar đếm toàn bộ khớp}
 * nên total >= rows.length luôn đúng, []+total:0 là rỗng thật và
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
 * Bảng user chỉ-đọc (dot-111 #120, MRQC — copy mẫu dot-56 #61): tìm kiếm theo tên/Account + lọc khoa
 * (dropdown lấy từ khoa có thật trong dữ liệu trả về, không hardcode) +
 * phân trang server-side (offset/limit) + sort theo Account (asc/desc).
 * Không nút tạo/sửa/xóa/reset/mở khóa. dot-1592: biểu mẫu luôn hiện khi
 * tải/lỗi; bảng cũ khi tải lại được ghi rõ thuộc lần tải trước; danh sách
 * khoa tải lỗi/thiếu hiện rõ thay vì im lặng chỉ còn
 * "Tất cả khoa" (dot-2033: gom phân trang tới total/trần 1000 như mẫu
 * dot-2032 thay vì chỉ 100 dòng đầu); rỗng phân biệt lọc/trang vượt
 * tổng/chưa có; từ khóa sửa
 * dở chưa tìm không bị trình bày như đã áp dụng; phản hồi muộn không ghi đè.
 * dot-1624: nhãn đếm/rỗng/phân trang gắn điều kiện ĐÃ tải thành công
 * (loaded) — trước đây từ khóa/khoa/trang mới gắn ngay vào số của lần
 * tải trước trong lúc đang tải lại.
 */
export function UsersClient() {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [dept, setDept] = useState('');
  const [deptOptions, setDeptOptions] = useState<{ code: string; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [deptError, setDeptError] = useState<string | null>(null);
  const [deptTruncated, setDeptTruncated] = useState(false);
  // MRQC r78 S3: trạng thái bận của luồng tải danh sách khoa —
  // trước đây không có cờ nào nên ô chọn Khoa/nút Tải lại không
  // aria-busy/aria-disabled/describedby và không vùng sống nào
  // thông báo đang tải/tải xong; ban đầu true cho lần tải đầu.
  const [deptLoading, setDeptLoading] = useState(true);
  const [loaded, setLoaded] = useState<{ keyword: string; dept: string; page: number; pageSize: number } | null>(null);
  const seqRef = useRef(0);
  const deptSeqRef = useRef(0);
  // MRQC r38 S3: nút tải lại khoa bị tháo khi tải thành công xóa
  // lỗi (r78: lỗi giữ suốt lúc thử lại) — giữ ref ô chọn Khoa
  // để đưa focus về đó trước khi tải lại, không rơi về body.
  const deptSelectRef = useRef<HTMLSelectElement>(null);
  // MRQC r54 S3: khối lỗi danh sách + dòng đếm — thử lại thành
  // công chuyển focus từ nút Thử lại sắp tháo tới dòng đếm kết
  // quả thay vì rơi về body (mẫu SsoAdminGrids vòng 27).
  const errorRef = useRef<HTMLDivElement | null>(null);
  const countRef = useRef<HTMLParagraphElement | null>(null);
  // MRQC r69 S3: vùng bảng + phân trang — tải lại lỗi thay cả
  // vùng này bằng khối lỗi, tải xong dòng cũ có thể biến mất;
  // focus đang ở liên kết dòng bảng phải được cứu trước khi
  // bật loading (kích hoạt tìm kiếm bằng trình đọc màn hình/
  // giọng nói không đưa focus vào nút gửi).
  const resultAreaRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    // MRQC r69 S3: cứu focus trong bảng/phân trang sang dòng
    // đếm luôn mounted trước khi tải (mẫu ManageBrowse vòng
    // 67); focus ở biểu mẫu/nút Thử lại không bị cướp.
    const active = document.activeElement;
    if (active instanceof HTMLElement && resultAreaRef.current?.contains(active))
      countRef.current?.focus();
    // MRQC r54 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ),
    // như SsoAdminGrids/SysConfigClient/UserDetailClient.
    setLoading(true);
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
        // dot-2107: error ''/trắng/object qua ?? chặn fallback 401/HTTP.
        throw new Error(
          typeof body?.error === 'string' && body.error.trim()
            ? body.error.trim()
            : r.status === 401
              ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.'
              : `Không tải được dữ liệu (HTTP ${r.status})`,
        );
      }
      if (seq !== seqRef.current) return;
      // dot-2170: payload lệch spec BFF/.NET là lỗi tường minh
      // (trước dot-1629/2107 lọc dòng rác/fallback total thành
      // thiếu/rỗng/tổng giả), không hiện như danh sách thật.
      const pageState = usersPageState(body.data, body.total);
      if (!pageState) throw new Error('Dữ liệu người dùng trả về không đúng định dạng');
      // MRQC r54 S3: thử lại thành công thì khối lỗi biến mất —
      // focus đang ở nút Thử lại trong khối lỗi thì chuyển tới
      // dòng đếm kết quả; tải bằng tìm kiếm/phân trang/đổi bộ
      // lọc không chuyển focus.
      const focusInError = errorRef.current?.contains(document.activeElement) ?? false;
      setRows(pageState.rows);
      setTotal(pageState.total);
      setLoadError(null);
      setLoaded({ keyword: appliedKeyword, dept, page, pageSize });
      if (focusInError) requestAnimationFrame(() => countRef.current?.focus());
    } catch (e: unknown) {
      if (seq !== seqRef.current) return;
      setRows(null);
      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [page, pageSize, order, appliedKeyword, dept]);

  useEffect(() => {
    void load();
  }, [load]);

  // Dropdown khoa: lấy từ khoa có thật trong dữ liệu trả về.
  // dot-1592: lỗi tải / tổng vượt số dòng đã lấy phải hiện rõ — im lặng để
  // dropdown chỉ còn "Tất cả khoa" sẽ bị đọc thành tổ chức chưa có khoa nào.
  // dot-2033 (copy mẫu dot-2032 EMR/OR/BaseWeb/BaseHosp/MRMS, CIS
  // dot-1690/1964, Sett/PDS dot-2029): phân trang gom tới total/trần
  // 1000 thay vì chỉ 100 user đầu (khoa của user thứ 101+ từng thiếu,
  // chỉ có cảnh báo truncated); lỗi giữa chừng giữ options đã gom
  // được + cờ lỗi/thử lại riêng phần khoa, vượt trần 1000 giữ cảnh
  // báo truncated.
  const loadDeptOptions = useCallback(async () => {
    // dot-1952: race guard như load chính/loadDoctors TinNhan — bấm
    // Tải lại danh sách khoa chồng lần tải đầu thì phản hồi cũ về
    // muộn (kể cả lỗi) trước đây ghi đè options/trạng thái của lần
    // mới, dropdown khoa biến mất kèm lỗi giả dù lần mới thành công.
    const seq = ++deptSeqRef.current;
    // MRQC r78 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Tải lại phải còn mounted suốt lúc thử lại (mẫu các nút Thử
    // lại anh em), chỉ xóa khi tải thành công; lỗi lại thì cập
    // nhật chữ tại chỗ trong vùng alert luôn mounted vòng 38.
    setDeptLoading(true);
    const collected: UserRow[] = [];
    let lastTotal: number | null = null;
    try {
      let offset: number | null = 0;
      while (offset !== null) {
        if (seq !== deptSeqRef.current) break;
        const r = await fetch(
          `/api/nguoi-dung?offset=${offset}&limit=100&sort=Account&order=asc`,
          { credentials: 'same-origin' },
        );
        const body = (await r.json().catch(() => null)) as ListResponse | null;
        if (!r.ok || body?.ok !== true || !Array.isArray(body.data)) {
          throw new Error(
            typeof body?.error === 'string' && body.error.trim()
              ? body.error.trim()
              : `Không tải được danh sách khoa (HTTP ${r.status})`,
          );
        }
        // dot-2170: cùng payload /api/nguoi-dung như main load —
        // dòng rác bị lọc lặng từng làm thiếu khoa, total hỏng
        // fallback offset+dòng từng dừng gom sớm lặng + lastTotal
        // giả cho cờ truncated. Lệch spec -> ném vào deptError
        // (giữ khoa đã gom + thử lại), không thiếu giả.
        const pageState = usersPageState(body.data, body.total);
        if (!pageState) throw new Error('Dữ liệu người dùng trả về không đúng định dạng');
        collected.push(...pageState.rows);
        lastTotal = pageState.total;
        offset = deptOptionsNextOffset(offset, pageState.total, pageState.rows.length);
      }
      if (seq !== deptSeqRef.current) return;
      // dot-1897: dedupe theo mã khoa đã trim (lib/department-options) —
      // 'KS01' và 'KS01   ' trước đây thành 2 option cho cùng một lọc;
      // tên trắng rơi về mã (dot-1865), sắp theo tên đã trim (dot-1890).
      // dot-2033: dedupe thêm hoa/thường + bỏ mã NaN/Infinity (mẫu
      // dot-2032) ngay trong lib.
      setDeptOptions(buildDepartmentOptions(collected));
      setDeptTruncated(lastTotal !== null && lastTotal > 1000);
      // MRQC r78 S3: tải thành công mới xóa lỗi cũ (xem đầu hàm).
      setDeptError(null);
    } catch (e: unknown) {
      if (seq !== deptSeqRef.current) return;
      // Lỗi giữa chừng: giữ khoa đã gom được thay vì xóa sạch dropdown
      // (mẫu dot-2032); chưa gom được dòng nào thì options rỗng như cũ.
      setDeptOptions(buildDepartmentOptions(collected));
      setDeptTruncated(lastTotal !== null && lastTotal > 1000);
      setDeptError(friendlyErrorMessage(e, 'Không tải được danh sách khoa'));
    } finally {
      // MRQC r78 S3: lần tải bị thay thế không tắt cờ bận của
      // lần tải mới đang chạy (race guard seq ở trên).
      if (seq === deptSeqRef.current) setDeptLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDeptOptions();
  }, [loadDeptOptions]);

  const totalPages = Math.max(1, Math.ceil(total / (loaded?.pageSize ?? pageSize)));

  const deptLabel = useMemo(() => {
    const loadedDept = loaded?.dept ?? '';
    if (!loadedDept) return '';
    const found = deptOptions.find((d) => d.code === loadedDept);
    if (!found) return loadedDept;
    // MRQC r73 S2: tên khoa gạch trần không chặn mã khoa thật.
    const foundName = nameLabel(found.name, '');
    return foundName ? `${foundName} (${found.code})` : found.code;
  }, [loaded, deptOptions]);

  const keywordChanged = keyword.trim() !== appliedKeyword.trim();
  const filtered = (loaded?.keyword.trim() ?? '') !== '' || (loaded?.dept ?? '') !== '';
  // Rỗng ở trang vượt tổng (total > 0) không có nghĩa là chưa có người dùng.
  const pageBeyondTotal = rows !== null && rows.length === 0 && total > 0;
  const emptyTitle = pageBeyondTotal
    ? 'Trang này không có người dùng nào'
    : filtered
      ? 'Không tìm thấy người dùng nào'
      : 'Chưa có người dùng nào';
  const emptyDescription = pageBeyondTotal
    ? `Điều kiện đã tìm có tổng ${total} người dùng nhưng trang ${loaded?.page ?? page} không có dòng nào. Quay lại trang trước để xem.`
    : filtered
      ? 'Không có người dùng nào khớp từ khóa và khoa đã tìm trong dữ liệu trả về. Thử từ khóa khác hoặc xóa bộ lọc khoa.'
      : 'Chưa có người dùng nào trong dữ liệu trả về của tổ chức này.';

  return (
    // vòng 10 S2: khung gốc/bảng min-w-0 + max-w-full, ô chọn khoa/
    // số dòng w-full + min-w-0, ô chữ bảng bẻ dòng — tên khoa/tổ chức
    // dài không khoảng trắng không còn ép tràn ngang mobile.
    <div className="min-w-0 max-w-full">
      <form
        role="search"
        aria-label="Tìm kiếm người dùng"
        className="mb-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          // MRQC r69 S3: đang tải thì khóa gửi chồng như nút
          // gửi các màn anh em; từ khóa sửa dở vẫn hiện status
          // "chưa được tìm" sau khi tải xong.
          if (loading) return;
          setAppliedKeyword(keyword);
          setPage(1);
        }}
      >
        <label className="flex min-w-0 grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm theo tên nhân viên / mã tài khoản
          <input
            type="search"
            name="nguoi-dung-keyword"
            enterKeyHint="search"
            autoComplete="off"
            data-testid="nguoi-dung-search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập tên nhân viên hoặc tài khoản"
            aria-label="Tìm kiếm theo tên nhân viên / mã tài khoản (Nhập tên nhân viên hoặc tài khoản)"
            className="min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"
          />
        </label>
        <label className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-medium text-slate-800">
          Khoa
          <select
            ref={deptSelectRef}
            name="nguoi-dung-department"
            data-testid="nguoi-dung-dept"
            autoComplete="off"
            value={dept}
            onChange={(e) => {
              setDept(e.target.value);
              setPage(1);
            }}
            // MRQC r78 S3: đang tải danh sách khoa thì ô chọn nói
            // rõ đang bận + mô tả lý do qua vùng status luôn
            // mounted dưới biểu mẫu, tránh lọc theo danh sách
            // khoa chưa tải xong mà tưởng đã đủ.
            aria-busy={deptLoading || undefined}
            aria-describedby={deptLoading ? 'mrqc-nguoi-dung-dept-status' : undefined}
            className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"
          >
            <option value="">Tất cả khoa</option>
            {deptOptions.map((d) => (
              <option key={d.code} value={d.code}>
                {/* MRQC r73 S2: tên khoa gạch trần chỉ hiện mã khoa. */}
                {nameLabel(d.name, '') ? `${nameLabel(d.name, '')} (${d.code})` : d.code}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          aria-label="Tìm kiếm người dùng"
          aria-disabled={loading || undefined}
          aria-busy={loading || undefined}
          aria-describedby={loading ? 'mrqc-nguoi-dung-count' : undefined}
          data-testid="nguoi-dung-search-btn"
          className={`inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#003087] px-4 text-sm font-medium text-white shadow-none hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2${loading ? ' cursor-not-allowed opacity-50' : ''}`}
        >
          Tìm kiếm
        </button>
        {/* MRQC r84 S3: nút sắp xếp kích hoạt tải lại nhưng
            không khóa khi đang tải (đổi chiều nhanh, race guard
            seqRef) — describedby trỏ dòng đếm luôn mounted vòng
            69 chỉ khi đang tải để nghe được bảng/dòng đếm vẫn
            là của lần tải trước, rảnh thì bỏ; Label-in-Name giữ
            nguyên (tên truy cập bắt đầu bằng nhãn đang hiện). */}
        <button
          type="button"
          data-testid="nguoi-dung-sort"
          aria-label={`Tài khoản: ${order === 'asc' ? 'A → Z' : 'Z → A'}, sắp xếp tài khoản ${order === 'asc' ? 'tăng dần A đến Z' : 'giảm dần Z đến A'}, bấm để đổi chiều sắp xếp`}
          aria-describedby={loading ? 'mrqc-nguoi-dung-count' : undefined}
          onClick={() => {
            setOrder(order === 'asc' ? 'desc' : 'asc');
            setPage(1);
          }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
        >
          Tài khoản: {order === 'asc' ? 'A → Z' : 'Z → A'}
        </button>
        <label className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-medium text-slate-800">
          Số dòng / trang
          <select
            name="nguoi-dung-page-size"
            data-testid="nguoi-dung-pagesize"
            autoComplete="off"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            // MRQC r84 S3: ô số dòng kích hoạt tải lại nhưng
            // không khóa khi đang tải — describedby trỏ dòng
            // đếm luôn mounted vòng 69 chỉ khi đang tải như nút
            // sắp xếp ở trên, rảnh thì bỏ.
            aria-describedby={loading ? 'mrqc-nguoi-dung-count' : undefined}
            className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </form>

      {/* MRQC r38 S3: vùng sống luôn mounted (trống thì sr-only)
          để chữ nạp vào sau được thông báo tin cậy, thay vì chèn
          cả vùng kèm nội dung; nút thử lại nằm ngoài vùng alert
          và trả focus về ô chọn Khoa trước khi tải lại vì chính
          nút bị tháo khi lỗi được xóa. */}
      {/* MRQC r78 S3: vùng status sr-only luôn mounted nói trạng
          thái tải danh sách khoa (đang tải/tải lại/đã tải bao
          nhiêu khoa) và làm đích aria-describedby lý do khóa
          của ô chọn Khoa + nút Tải lại khi bận; có lỗi thì trống
          vì vùng alert ngay dưới đã nói. */}
      <span id="mrqc-nguoi-dung-dept-status" role="status" className="sr-only">
        {deptLoading
          ? deptError
            ? 'Đang tải lại danh sách khoa…'
            : 'Đang tải danh sách khoa…'
          : deptError
            ? ''
            : `Đã tải danh sách khoa: ${deptOptions.length} khoa.`}
      </span>
      <p className={deptError ? 'mb-2 break-words text-sm text-red-700' : 'sr-only'} role="alert" data-testid="nguoi-dung-dept-error">
        {deptError
          ? `${deptError} Chưa tải đủ danh sách khoa. Danh sách khoa để lọc chưa tải được — mục “Tất cả khoa” ở trên không có nghĩa là tổ chức chưa có khoa nào.`
          : ''}
      </p>
      {deptError ? (
        <button
          type="button"
          data-testid="nguoi-dung-dept-retry"
          // MRQC r78 S3: khóa bận như các nút Thử lại anh em —
          // aria-disabled giữ nút trong thứ tự Tab suốt lúc thử
          // lại, describedby nói lý do khóa, chữ hiện + tên truy
          // cập cùng bắt đầu "Đang xử lý…" khi bận
          // (Label-in-Name), guard chặn bấm chồng.
          aria-label={deptLoading ? 'Đang xử lý… tải lại danh sách khoa' : 'Tải lại danh sách khoa'}
          aria-disabled={deptLoading || undefined}
          aria-busy={deptLoading || undefined}
          aria-describedby={deptLoading ? 'mrqc-nguoi-dung-dept-status' : undefined}
          className={`mb-2 inline-flex min-h-[44px] items-center px-2 text-sm font-medium text-[#003087] underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${deptLoading ? ' cursor-not-allowed opacity-50' : ''}`}
          onClick={() => {
            if (deptLoading) return;
            deptSelectRef.current?.focus();
            void loadDeptOptions();
          }}
        >
          {deptLoading ? 'Đang xử lý…' : 'Tải lại danh sách khoa'}
        </button>
      ) : null}
      <p className={!deptError && deptTruncated ? 'mb-2 text-sm text-slate-600' : 'sr-only'} role="status">
        {!deptError && deptTruncated
          ? 'Danh sách khoa để lọc chỉ lấy từ 1000 người dùng đầu tiên nên có thể còn thiếu khoa; lọc theo từ khóa vẫn tra toàn bộ danh sách.'
          : ''}
      </p>
      <p className={keywordChanged && !loading ? 'mb-2 break-words text-sm text-slate-600' : 'sr-only'} role="status">
        {keywordChanged && !loading
          ? `Từ khóa trên biểu mẫu đã thay đổi nhưng chưa được tìm; kết quả bên dưới vẫn thuộc lần tìm trước${appliedKeyword.trim() ? ` với từ khóa “${appliedKeyword.trim()}”` : ' (không lọc từ khóa)'}. Bấm Tìm kiếm để áp dụng.`
          : ''}
      </p>

      {/* MRQC r69 S3: dòng đếm role="status" LUÔN mounted ngoài
          ba nhánh lỗi/tải/bảng (sr-only khi chưa có bảng) — trước
          đây chỉ mount trong nhánh bảng, trạng thái thử lại chỉ
          mount trong nhánh lỗi nên chuyển nhánh thì vùng sống
          chèn kèm nội dung, không thông báo tin cậy. Chữ đang
          tải/thử lại điền vào chính vùng này; dòng nhìn thấy
          trong khối lỗi giữ nguyên nhưng aria-hidden để không
          thông báo trùng. */}
      <p ref={countRef} tabIndex={-1} id="mrqc-nguoi-dung-count" className={rows !== null && !loadError ? 'mb-2 break-words text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status" data-testid="nguoi-dung-count">
        {loading && loadError
          ? 'Đang tải lại danh sách người dùng…'
          : loading && rows === null
            ? 'Đang tải danh sách người dùng…'
            : loadError
              ? 'Chưa tải được danh sách người dùng.'
              : rows !== null ? (
                <>
                  Tổng số: {rows.length} / {total} người dùng
                  {loaded?.keyword.trim() ? ` — khớp từ khóa đã tải “${loaded.keyword.trim()}”` : ''}
                  {deptLabel ? ` — khoa ${deptLabel}` : ''}
                  {loading ? ' — đang tải lại, số này là của lần tải trước' : ''}
                </>
              ) : ''}
      </p>

      {loadError ? (
        <div data-testid="nguoi-dung-error" ref={errorRef}>
          <ErrorState
            title="Không tải được danh sách người dùng"
            description={`${loadError} Danh sách trống ở đây không có nghĩa là chưa có người dùng nào; thử lại sẽ tải đúng từ khóa, khoa và trang của lần yêu cầu trước.`}
            onRetry={() => { if (!loading) void load(); }}
          />
          {/* MRQC r54 S3: bấm Thử lại được thông báo đang tải
              lại thay vì lặng lẽ; nút Thử lại của ErrorState
              dùng chung không có aria-disabled nên chặn bấm
              chồng tại onRetry ở trên, nút vẫn mounted + giữ
              focus. MRQC r69 S3: thông báo đi qua dòng đếm luôn
              mounted ở trên, dòng này chỉ còn cho mắt thấy. */}
          <p aria-hidden="true" className={loading ? 'pb-4 text-center text-sm text-slate-600' : 'sr-only'}>
            {loading ? 'Đang tải lại danh sách người dùng…' : ''}
          </p>
        </div>
      ) : rows === null ? (
        <div data-testid="nguoi-dung-loading">
          <LoadingState label="Đang tải danh sách người dùng…" />
        </div>
      ) : (
        <>
          {/* MRQC r38 S3: vùng status luôn mounted trong nhánh
              bảng, trống sr-only khi không tải lại. */}
          <p className={loading ? 'mb-2 text-sm text-slate-600' : 'sr-only'} role="status" data-testid="nguoi-dung-reloading">
            {loading
              ? 'Đang tải lại… Bảng bên dưới là kết quả của lần tải trước, chưa phải điều kiện đang yêu cầu.'
              : ''}
          </p>
      <div ref={resultAreaRef}>
      <div className="min-w-0 max-w-full" data-testid="nguoi-dung-table">
        <AppTable
          caption="Danh sách người dùng"
          columns={[
            {
              key: 'account',
              header: 'Tài khoản',
              // dot-1940: account đệm char đi nguyên văn vào href/
              // testid trong khi BFF [account] trim segment — link mã
              // đệm/trắng dẫn tới 404/400 giả; nay đích là mã đã trim,
              // account trắng/vắng chỉ hiện '—' không link mã trắng
              // (như PatientSearch dot-1928), hiển thị gốc giữ nguyên.
              render: (r: UserRow) => {
                // MRQC r73 S2: tài khoản gạch trần là placeholder,
                // không thành liên kết/aria-label mã "-"; mã lạ
                // thật giữ nguyên đã trim.
                const accountCode = nameLabel(r.account, '');
                return accountCode ? (
                  <ContentLink
                    href={`/nguoi-dung/${encodeURIComponent(accountCode)}`}
                    aria-label={`${accountCode} — xem chi tiết người dùng ${userDisplayName(r)}`}
                    data-testid={`nguoi-dung-row-${accountCode}`}
                    className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center font-mono text-sm font-medium text-[#003087] underline [overflow-wrap:anywhere] hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                  >
                    {accountCode}
                  </ContentLink>
                ) : (
                  dashAware('—')
                );
              },
            },
            // MRQC r50 S2: Tên/Khoa/Tổ chức rỗng qua dashAware như
            // cột Tài khoản — trước đây ba cột này lách dashAware
            // trong chính file, ô trống vẫn là gạch trần cho trình
            // đọc màn hình; liên kết tài khoản thêm sàn ngang 44px
            // (tài khoản 1 ký tự đích chạm hẹp dưới 44px).
            { key: 'name', header: 'Tên nhân viên', render: (r: UserRow) => <span className="break-words [overflow-wrap:anywhere]">{dashAware(nameLabel(r.name, '—'))}</span> },
            {
              key: 'dept',
              header: 'Khoa',
              render: (r: UserRow) => {
                // MRQC r73 S2: tên khoa gạch trần không chặn mã
                // khoa thật; mã gạch trần không dính "( - )".
                const deptName = nameLabel(r.departmentName, '');
                const deptCode = nameLabel(r.departmentCode, '');
                return (
                  <span className="break-words [overflow-wrap:anywhere]">{dashAware(deptName && deptCode ? `${deptName} (${deptCode})` : deptName || deptCode || '—')}</span>
                );
              },
            },
            {
              key: 'org',
              header: 'Tổ chức',
              // MRQC r73 S2: tên tổ chức gạch trần/trống hiện mã
              // tổ chức thật thay gạch trần.
              render: (r: UserRow) => <span className="break-words [overflow-wrap:anywhere]">{dashAware(nameLabel(r.organizeName, '') || nameLabel(r.organizeId, '') || '—')}</span>,
            },
            {
              key: 'status',
              // vòng 17 S2: khóa và trạng thái tài khoản (zt) là hai
              // chiều khác nhau — ngăn bằng ' · ', không gộp trong ngoặc
              // như thể Đang/Ngừng dùng là một phần của trạng thái khóa;
              // mã zt lạ trim trước khi hiện 'Mã trạng thái …'.
              header: 'Trạng thái',
              render: (r: UserRow) => {
                // MRQC r73 S2: zt gạch trần là chưa có trạng thái,
                // không thành "Mã trạng thái -"; mã lạ giữ nguyên.
                const zt = nameLabel(r.zt, '');
                return (
                  <span className="break-words [overflow-wrap:anywhere]">
                    {lockText(r.locked)}
                    {zt ? ` · ${zt === '1' ? 'Đang dùng' : zt === '0' ? 'Ngừng dùng' : `Mã trạng thái ${zt}`}` : ''}
                  </span>
                );
              },
            },
            {
              key: 'detail',
              header: 'Thao tác',
              render: (r: UserRow) => {
                const accountCode = nameLabel(r.account, '');
                return accountCode ? (
                  <ContentLink
                    href={`/nguoi-dung/${encodeURIComponent(accountCode)}`}
                    aria-label={`Xem chi tiết người dùng ${userDisplayName(r)} (${accountCode})`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                  >
                    Xem chi tiết
                  </ContentLink>
                ) : (
                  dashAware('—')
                );
              },
            },
          ]}
          rows={rows}
          // dot-1940: hai dòng account trùng/đệm/trắng trước đây
          // trùng khóa React; khóa mã trim + chỉ số, cả hai dòng vẫn hiện.
          getRowKey={(row: UserRow, i: number) => uniqueRowKey(trimmedCode(row.account) || trimmedCode(row.id), i)}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />
      </div>

      <nav className="mt-2 flex flex-wrap items-center gap-2 break-words text-sm text-slate-600" aria-label="Phân trang danh sách người dùng" data-testid="nguoi-dung-pagination">
        Trang {loaded?.page ?? page} / {totalPages} — tổng {total} người dùng{loading ? ' (đang tải lại, trang/tổng này là của lần tải trước)' : ''}.
        {/* MRQC r69 S3: lý do khóa phân trang nghe được qua
            aria-describedby — gợi ý sr-only luôn mounted trong
            nav, chữ đổi theo trạng thái khóa hiện tại. */}
        <span id="mrqc-nguoi-dung-pagination-hint" className="sr-only">
          {loading
            ? 'Đang tải lại danh sách người dùng, phân trang tạm khóa.'
            : page <= 1 && page >= totalPages
              ? 'Đang ở trang duy nhất, không có trang trước và trang sau.'
              : page <= 1
                ? 'Đang ở trang đầu, không có trang trước.'
                : page >= totalPages
                  ? 'Đang ở trang cuối, không có trang sau.'
                  : ''}
        </span>
        {/* MRQC r16 S3: aria-disabled thay disabled — nút đang focus
            tới trang đầu/cuối hoặc đang tải lại không bị disabled
            làm focus rơi về body; onClick chặn khi đã khóa (mẫu
            phân trang ManageBrowse/SsoAdminGrids). */}
        <button
          type="button"
          data-testid="nguoi-dung-prev"
          aria-label={page > 1 ? `Trang trước danh sách người dùng, tới trang ${page - 1}` : 'Trang trước danh sách người dùng'}
          aria-disabled={loading || page <= 1 || undefined}
          aria-describedby={loading || page <= 1 ? 'mrqc-nguoi-dung-pagination-hint' : undefined}
          onClick={() => { if (!loading && page > 1) setPage(page - 1); }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
        >
          Trang trước
        </button>
        <button
          type="button"
          data-testid="nguoi-dung-next"
          aria-label={page < totalPages ? `Trang sau danh sách người dùng, tới trang ${page + 1}` : 'Trang sau danh sách người dùng'}
          aria-disabled={loading || page >= totalPages || undefined}
          aria-describedby={loading || page >= totalPages ? 'mrqc-nguoi-dung-pagination-hint' : undefined}
          onClick={() => { if (!loading && page < totalPages) setPage(page + 1); }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
        >
          Trang sau
        </button>
      </nav>
      </div>
        </>
      )}

      <p className="mt-4 text-sm text-slate-600">
        Nguồn: danh sách người dùng từ hệ thống gốc. Tên tổ chức trống trong dữ liệu gốc hiển thị mã tổ chức nếu có, không có mã mới hiển thị “—”.
      </p>
    </div>
  );
}
