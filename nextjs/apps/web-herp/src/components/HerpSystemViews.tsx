'use client';

/**
 * dot-163 — hệ thống Herp thật qua BFF /api/he-thong → Herp.API
 * api/Default/{SysConfigList,SysConfigSubmit,GetSysLogGridJson,
 * GetSysRoleGridJson} (HerpDb). Mẫu web-emr SysConfigClient/SsoAdminGrids
 * dot-162. Demo org SysConfig có thể rỗng — hiển thị rỗng trung thực.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';

type Row = Record<string, unknown>;
const pick = (r: Row, a: string, b: string): string => {
  const v = r[a] ?? r[b];
  // dot-2050: pick nuôi cả lưới lẫn form sửa cấu hình. Chuỗi giữ
  // nguyên văn (kể cả đệm — payload ghi không đổi), số hữu hạn/bool
  // giữ String(v) như cũ (Result 'true'/'false', px số); object/mảng/
  // số không hữu hạn -> '' thay '[object Object]'/'Infinity' để
  // không hiện thô và không nạp vào form rồi lưu đè.
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (typeof v === 'boolean') return String(v);
  return '';
};
// dot-2050: guard riêng đường ghi — Mã/Giá trị gốc không phải
// scalar (object/mảng/số không hữu hạn) thì không điền form,
// tránh bấm lưu ghi đè cấu hình thật bằng ''/'[object Object]'.
const isConfigScalar = (v: unknown): boolean =>
  v === null || v === undefined || typeof v === 'string' || typeof v === 'boolean' ||
  (typeof v === 'number' && Number.isFinite(v));
const configRowFillable = (r: Row): boolean =>
  isConfigScalar(r.Code ?? r.code) && isConfigScalar(r.Value ?? r.value);

const inputCls =
  'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
const btnCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50';
const td = 'break-words px-3 py-2';

interface Paged {
  rows: Row[];
  total: number;
  page: number;
  records: number;
}

const isRow = (r: unknown): r is Row =>
  !!r && typeof r === 'object' && !Array.isArray(r);

/**
 * dot-2155 (partial-fix109): config từng
 * `Array.isArray(data) ? (data as Row[]) : []` — data không phải
 * mảng bị nuốt thành [] giả ("Không có dòng cấu hình nào", đếm 0),
 * dòng rác null/số/chuỗi/mảng lồng cast trần vào lưới (pick trên
 * null còn crash render). Spec: .NET Herp.API DefaultController
 * SysConfigList trả `resp.data = q...Take(100).ToList()` (List
 * entity, rỗng thật khi org chưa có cấu hình); BFF /api/he-thong
 * action=config qua getHerpSysConfigList kind 'rows'
 * (HerpRowsSchema=pagedRows) nên ok:true luôn kèm data mảng dòng
 * object. Lệch shape -> null để caller hiện lỗi tường minh;
 * [] thật giữ nguyên.
 */
export function herpConfigRows(data: unknown): Row[] | null {
  if (!Array.isArray(data) || !data.every(isRow)) return null;
  return data;
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  const json = (await res.json().catch(() => null)) as
    | { ok?: boolean; data?: unknown; error?: string }
    | null;
  // dot-2108: error trắng/object qua || chặn fallback HTTP / '[object Object]'.
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `máy chủ trả HTTP ${res.status}`,
    );
  return json.data;
}

function GridTable({
  testId,
  headers,
  rows,
  emptyText,
  renderRow,
}: {
  testId: string;
  headers: string[];
  rows: Row[];
  emptyText: string;
  renderRow: (row: Row, i: number) => React.ReactNode;
}) {
  return (
    <div className="max-w-full overflow-x-auto rounded-md border border-slate-200 bg-white">
      <table className="min-w-full text-left text-sm" data-testid={testId}>
        <thead className="bg-slate-100">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(renderRow)}
          {rows.length === 0 ? (
            <tr>
              <td className="px-3 py-4 text-slate-500" colSpan={headers.length}>
                {emptyText}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}

export function HerpSysConfigClient() {
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [code, setCode] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  // dot-1831: seq chống race tải cấu hình (tìm/lưu xong tải lại
  // chồng nhau thì lần cũ về muộn không ghi đè lưới/lỗi lần mới).
  const configSeq = useRef(0);
  // dot-1870: từ khóa tươi nhất cho tải lại sau lưu — sửa ô từ
  // khóa lúc chờ POST thì lưới nạp theo chữ đang hiện, không
  // theo closure lúc bấm lưu (ô tìm kiếm không disabled khi lưu).
  const keywordRef = useRef(keyword);
  keywordRef.current = keyword;
  // dot-1937: busy state khóa nút chưa đủ chống Enter/bấm đúp
  // xếp hàng trước khi render — ref claim đồng bộ trước POST
  // chặn lần lưu thứ hai; identity code/value tươi nhất để
  // msg/lỗi về muộn không hiện cạnh ô đã sửa/bấm dòng khác
  // lúc chờ POST (tải lại lưới theo keywordRef giữ nguyên).
  const saveBusyRef = useRef(false);
  const codeRef = useRef(code);
  codeRef.current = code;
  const valueRef = useRef(value);
  valueRef.current = value;

  const load = useCallback(async (kw: string) => {
    const seq = ++configSeq.current;
    setError('');
    try {
      const data = await fetchJson(
        `/api/he-thong?action=config&keyword=${encodeURIComponent(kw)}`,
      );
      if (seq !== configSeq.current) return;
      const configRows = herpConfigRows(data);
      if (!configRows) throw new Error('Dữ liệu trả về không đúng định dạng');
      setRows(configRows);
    } catch (e) {
      if (seq !== configSeq.current) return;
      setError(friendlyErrorMessage(e, 'Không tải được cấu hình hệ thống'));
      setRows([]);
    }
  }, []);

  useEffect(() => {
    void load('');
  }, [load]);

  return (
    <section className="mt-4" data-testid="herp-sys-config">
      <form
        className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          void load(keyword);
        }}
      >
        <label className="text-sm font-medium text-slate-800">
          Từ khóa (Mã/Tên cấu hình)
          <input className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </label>
        <div className="flex items-end">
          <button className={btnCls} type="submit">
            Truy vấn
          </button>
        </div>
      </form>
      {error ? (
        <div data-testid="herp-sys-config-error">
          <ErrorState title="Không tải được cấu hình hệ thống" description={error} onRetry={() => void load(keyword)} />
        </div>
      ) : null}
      {rows === null && !error ? <LoadingState label="Đang tải cấu hình hệ thống…" /> : null}
      {rows !== null ? (
        <>
          <p className="mb-2 text-sm text-slate-600" data-testid="herp-sys-config-count">
            Tổng số dòng: {rows.length}
          </p>
          <GridTable
            testId="herp-sys-config-table"
            headers={['Mã', 'Tên', 'Giá trị', 'Ghi chú', 'Người sửa cuối', 'Sửa cuối lúc']}
            rows={rows}
            emptyText="Không có dòng cấu hình nào cho tổ chức này."
            renderRow={(row, i) => (
              <tr
                key={i}
                className="cursor-pointer border-t border-slate-100 hover:bg-teal-50"
                onClick={() => {
                  if (!configRowFillable(row)) {
                    setError('Dòng cấu hình có Mã/Giá trị không phải văn bản — không điền vào form để tránh ghi đè dữ liệu thật');
                    return;
                  }
                  setCode(pick(row, 'Code', 'code'));
                  setValue(pick(row, 'Value', 'value'));
                }}
              >
                <td className={td}>{pick(row, 'Code', 'code')}</td>
                <td className={td}>{pick(row, 'Name', 'name')}</td>
                <td className={`max-w-[240px] ${td}`}>{pick(row, 'Value', 'value')}</td>
                <td className={td}>{pick(row, 'Memo', 'memo')}</td>
                <td className={td}>{pick(row, 'LastModifierCode', 'lastModifierCode')}</td>
                <td className={td}>{formatCellValue(pick(row, 'LastModifyTime', 'lastModifyTime'), 'lastModifyTime')}</td>
              </tr>
            )}
          />
        </>
      ) : null}
      <section className="mt-4 rounded-md border border-slate-200 bg-white p-3">
        <h2 className="font-semibold">Cập nhật giá trị cấu hình</h2>
        <p className="mt-1 text-sm text-slate-600">
          Chỉ sửa Value của dòng đã có (theo Mã, đúng tổ chức); đảo ngược bằng cách ghi lại giá trị
          cũ. Mã không tồn tại sẽ báo lỗi rõ, không tạo dòng mới. Bấm 1 dòng ở bảng để điền sẵn.
        </p>
        <form noValidate
          className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
          onSubmit={async (e) => {
            e.preventDefault();
            // dot-1937: đang lưu thì submit lặp không confirm/
            // POST trùng, không vô hiệu tải lại của lần đang chờ.
            if (saveBusyRef.current) return;
            // dot-321: trống chặn tiếng Việt trước hộp xác nhận, không gọi API.
            if (!code.trim()) { configSeq.current += 1; setError('Vui lòng nhập Mã cấu hình'); return; }
            if (!window.confirm('Lưu cấu hình? Thao tác ghi vào dữ liệu thật.')) return;
            // dot-1831: bắt đầu lưu là ý định mới nhất — load cũ
            // đang chờ không ghi đè kết quả/lỗi lưu; tải lại sau
            // lưu thành công là dispatch mới nên vẫn áp như cũ.
            const capturedCode = code;
            const capturedValue = value;
            saveBusyRef.current = true;
            configSeq.current += 1;
            setBusy(true);
            setMsg('');
            setError('');
            try {
              const res = await fetch('/api/he-thong', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, value }),
              });
              const json = (await res.json().catch(() => null)) as
                | { ok?: boolean; message?: string; error?: string }
                | null;
              if (!res.ok || json?.ok !== true)
                throw new Error(
                  typeof json?.error === 'string' && json.error.trim()
                    ? json.error.trim()
                    : `máy chủ trả HTTP ${res.status}`,
                );
              // dot-1937: chỉ hiện msg khi ô còn nguyên code/
              // value lúc bấm lưu; tải lại lưới vẫn vô điều kiện
              // theo từ khóa tươi nhất như dot-1870.
              if (codeRef.current === capturedCode && valueRef.current === capturedValue) {
                setMsg(
                  typeof json.message === 'string' && json.message.trim()
                    ? json.message.trim()
                    : 'Đã cập nhật cấu hình hệ thống',
                );
              }
              void load(keywordRef.current);
            } catch (err) {
              if (codeRef.current === capturedCode && valueRef.current === capturedValue) {
                setError(friendlyErrorMessage(err, 'Không lưu được cấu hình'));
              }
            } finally {
              saveBusyRef.current = false;
              setBusy(false);
            }
          }}
        >
          <label className="text-sm font-medium text-slate-800">
            Mã cấu hình
            <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
          <label className="text-sm font-medium text-slate-800">
            Giá trị mới
            <input className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <div className="flex items-end">
            <button className={btnCls} type="submit" disabled={busy}>
              {busy ? 'Đang lưu…' : 'Lưu cấu hình'}
            </button>
          </div>
        </form>
        {msg ? (
          <p className="mt-2 rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="herp-sys-config-msg">
            {msg}
          </p>
        ) : null}
      </section>
    </section>
  );
}

/**
 * dot-2108 (partial-fix63): PagedGrid nhận total/page/records/rows
 * trần — Infinity/1e21/lẻ/âm/chuỗi/object thành Trang x/Infinity,
 * nút Trang sau không khóa, dòng null crash renderRow (mẫu
 * dot-2104..2107; BFF log đã sanitize nhưng role/client vẫn chốt).
 * total là số trang (tối thiểu 1 khi có dòng), records nâng bằng
 * số dòng thật, page hỏng lùi trang đã yêu cầu.
 * dot-2155 (partial-fix109): phần shape rows trước đây còn nuốt
 * payload lạ thành rỗng/thiếu giả — data không phải object hoặc
 * rows không phải mảng -> rows [] + records 0 ("Không có nhật
 * ký/vai trò nào khớp" giả), dòng rác bị filter bỏ lặng lẽ đếm
 * thiếu. Spec: .NET Herp.API DefaultController
 * GetSysLogGridJson/GetSysRoleGridJson trả
 * `{rows: list ?? new List<...>(), records, page, total}` (rows
 * rỗng thật khi không khớp); BFF /api/he-thong action=log|role
 * qua kind 'paged' (HerpPagedSchema, log thêm
 * sanitizeHerpSysLogGrid) nên ok:true luôn kèm object rows mảng
 * dòng object. Lệch shape -> null để caller hiện lỗi tường minh.
 * dot-2212 (partial-fix165): bỏ nốt fallback counts dot-2108 còn
 * sót sau khi BFF strict ở dot-2207 — đối chiếu trực tiếp
 * HerpPagedSchema (rows dòng object strict; total/records
 * safe-int >=0 bắt buộc, page safe-int >=1, records >=
 * rows.length, records=0 <=> total=0) và .NET
 * DefaultController GetSysLogGridJson/GetSysRoleGridJson (page
 * ép >=1, records = count(1) >= số dòng trang, total =
 * ceil(records/rows) nên =0 đúng khi records=0; Paged/PagedList
 * + Pagination.total cùng invariant). safeCount cũ ép chuỗi số
 * và lùi/nâng total/page/records (total 0 cạnh dòng thật -> 1,
 * records thiếu -> rows.length, page hỏng -> trang yêu cầu)
 * thành tổng/trang giả. Nay counts lệch invariant -> null để
 * caller ném lỗi tường minh (ErrorState sẵn có); rỗng thật
 * {rows:[],total:0,page:1,records:0}, trang vượt cuối
 * {rows:[],total>=1,page>total,records>0} và field nullable
 * trong dòng giữ nguyên. requestedPage giữ trong chữ ký cho
 * caller/test hiện có nhưng không còn dùng để bịa page.
 */
export function pagedGridState(data: unknown, _requestedPage: number): Paged | null {
  void _requestedPage;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const d = data as {
    rows?: unknown; total?: unknown; page?: unknown; records?: unknown;
  };
  if (!Array.isArray(d.rows) || !d.rows.every(isRow)) return null;
  const rows = d.rows;
  const isCount = (v: unknown, min: number): v is number =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min;
  if (!isCount(d.total, 0) || !isCount(d.page, 1) || !isCount(d.records, 0)) return null;
  if (d.records < rows.length || (d.records === 0) !== (d.total === 0)) return null;
  return { rows, total: d.total, page: d.page, records: d.records };
}

function PagedGrid({
  action,
  testId,
  keywordLabel,
  headers,
  emptyText,
  renderRow,
}: {
  action: 'log' | 'role';
  testId: string;
  keywordLabel: string;
  headers: string[];
  emptyText: string;
  renderRow: (row: Row, i: number) => React.ReactNode;
}) {
  const [keyword, setKeyword] = useState('');
  // dot-1916: từ khóa đã Truy vấn của lưới đang hiện — sửa ô
  // chưa Truy vấn rồi chuyển trang thì vẫn trang của từ khóa đã
  // áp, không nhảy trang 2 của từ khóa mới bỏ qua trang 1.
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [data, setData] = useState<Paged | null>(null);
  const [error, setError] = useState('');
  // dot-1922: đang tải thì data còn là lưới cũ — khóa nút
  // chuyển trang tới khi lần tải mới nhất xong, tránh Truy vấn
  // từ khóa mới (trang 1 đang tải) rồi bấm Trang sau theo
  // data.page cũ nhảy trang của từ khóa mới bỏ qua trang 1.
  const [loading, setLoading] = useState(false);
  const pageSize = 20;
  // dot-1831: seq chống race tìm/chuyển trang nhật ký/vai trò.
  const pagedSeq = useRef(0);

  const load = useCallback(
    async (kw: string, page: number) => {
      const seq = ++pagedSeq.current;
      setLoading(true);
      setError('');
      try {
        const d = (await fetchJson(
          `/api/he-thong?action=${action}&keyword=${encodeURIComponent(kw)}&page=${page}&rows=${pageSize}`,
        )) as Paged;
        if (seq !== pagedSeq.current) return;
        const st = pagedGridState(d, page);
        if (!st) throw new Error('Dữ liệu trả về không đúng định dạng');
        setData(st);
      } catch (e) {
        if (seq !== pagedSeq.current) return;
        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
        setData({ rows: [], total: 1, page: 1, records: 0 });
      } finally {
        // Lần cũ bị vượt không mở khóa trang của lần mới.
        if (seq === pagedSeq.current) setLoading(false);
      }
    },
    [action],
  );

  useEffect(() => {
    void load('', 1);
  }, [load]);

  return (
    <section className="mt-4" data-testid={testId}>
      <form
        className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          setAppliedKeyword(keyword);
          void load(keyword, 1);
        }}
      >
        <label className="text-sm font-medium text-slate-800">
          {keywordLabel}
          <input className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </label>
        <div className="flex items-end">
          <button className={btnCls} type="submit">
            Truy vấn
          </button>
        </div>
      </form>
      {error ? (
        <div data-testid={`${testId}-error`}>
          <ErrorState title="Không tải được dữ liệu" description={error} onRetry={() => { setAppliedKeyword(keyword); void load(keyword, 1); }} />
        </div>
      ) : null}
      {data === null && !error ? <LoadingState label="Đang tải dữ liệu…" /> : null}
      {data !== null ? (
        <>
          <p className="mb-2 text-sm text-slate-600" data-testid={`${testId}-count`}>
            Tổng số bản ghi: {data.records} · Trang {data.page}/{Math.max(1, data.total)}
          </p>
          <GridTable
            testId={`${testId}-table`}
            headers={headers}
            rows={data.rows}
            emptyText={emptyText}
            renderRow={renderRow}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={btnGhostCls}
              disabled={loading || data.page <= 1}
              onClick={() => void load(appliedKeyword, data.page - 1)}
            >
              Trang trước
            </button>
            <button
              type="button"
              className={btnGhostCls}
              disabled={loading || data.page >= Math.max(1, data.total)}
              onClick={() => void load(appliedKeyword, data.page + 1)}
            >
              Trang sau
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}

export function HerpSysLogGrid() {
  return (
    <PagedGrid
      action="log"
      testId="herp-sys-log"
      keywordLabel="Từ khóa (tài khoản)"
      headers={['Thời gian', 'Tài khoản', 'Tên', 'Loại', 'Địa chỉ IP', 'Mô-đun', 'Kết quả', 'Mô tả']}
      emptyText="Không có nhật ký nào khớp."
      renderRow={(row, i) => (
        <tr key={i} className="border-t border-slate-100">
          <td className={td}>{formatCellValue(pick(row, 'Date', 'date'), 'date')}</td>
          <td className={td}>{pick(row, 'Account', 'account')}</td>
          <td className={td}>{pick(row, 'NickName', 'nickName')}</td>
          <td className={td}>{pick(row, 'Type', 'type')}</td>
          <td className={td}>{pick(row, 'IPAddress', 'ipAddress')}</td>
          <td className={td}>{pick(row, 'ModuleName', 'moduleName')}</td>
          <td className={td}>{pick(row, 'Result', 'result') === 'true' ? 'Thành công' : pick(row, 'Result', 'result') === 'false' ? 'Thất bại' : pick(row, 'Result', 'result')}</td>
          <td className={`max-w-[320px] ${td}`}>{pick(row, 'Description', 'description')}</td>
        </tr>
      )}
    />
  );
}

export function HerpSysRoleGrid() {
  return (
    <PagedGrid
      action="role"
      testId="herp-sys-role"
      keywordLabel="Từ khóa (tên/mã vai trò)"
      headers={['Tên vai trò', 'Mã', 'Mô tả', 'Thứ tự', 'Trạng thái', 'Người tạo', 'Tạo lúc']}
      emptyText="Không có vai trò nào khớp."
      renderRow={(row, i) => (
        <tr key={i} className="border-t border-slate-100">
          <td className={td}>{pick(row, 'Name', 'name')}</td>
          <td className={td}>{pick(row, 'Code', 'code')}</td>
          <td className={`max-w-[320px] ${td}`}>{pick(row, 'Description', 'description')}</td>
          <td className={td}>{pick(row, 'px', 'px')}</td>
          <td className={td}>{pick(row, 'zt', 'zt') === '1' ? 'Đang dùng' : pick(row, 'zt', 'zt')}</td>
          <td className={td}>{pick(row, 'CreatorCode', 'creatorCode')}</td>
          <td className={td}>{formatCellValue(pick(row, 'CreateTime', 'createTime'), 'createTime')}</td>
        </tr>
      )}
    />
  );
}
