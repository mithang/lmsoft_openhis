'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildChungTuPayload,
  CHUNG_TU_NUMBER_ACTION,
  CHUNG_TU_SAVE_ACTION,
  chungTuTotal,
  emptyChungTuLine,
  type ChungTuHeader,
  type ChungTuLine,
  type ChungTuMode,
} from '@/lib/chung-tu';

/**
 * Form chứng từ kho nhiều dòng (dot-160), giống gốc .NET Herp
 * InStorage/OutStorage: đầu phiếu (số phiếu sinh từ GenerateRkdh/NewCkdh,
 * phương thức StorageIOMode, nhà cung cấp/kho nhận, số phiếu giao hàng)
 * + lưới dòng chi tiết thêm/xóa, chọn vật tư từ ProductList thật.
 * Lưu = SaveInStorage/SaveOutStorage (chờ duyệt), Lưu tạm =
 * TempInStorage (chỉ nhập, như F9 gốc). Không tự ghi khi mở trang;
 * chỉ ghi khi người dùng bấm và xác nhận. Lỗi backend hiện nguyên văn.
 */

type Row = Record<string, unknown>;

const inputCls =
  'min-h-[40px] w-full rounded-md border border-slate-300 px-2 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
const btnCls = 'min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white disabled:opacity-50';
const btn2Cls = 'min-h-[40px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 disabled:opacity-50';

async function bffGet(action: string, params: Record<string, string> = {}): Promise<unknown> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/herp?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
  return json.data;
}

async function bffPost(action: string, payload: Record<string, unknown>): Promise<unknown> {
  const res = await fetch('/api/herp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
  return json.data;
}

function rowsOf(data: unknown): Row[] {
  if (Array.isArray(data)) return data as Row[];
  if (data && typeof data === 'object' && Array.isArray((data as Row).rows)) {
    return (data as { rows: Row[] }).rows;
  }
  return [];
}

// dot-2050: str nuôi form chứng từ (productId/partnerId/giá/đơn vị,
// số phiếu) + nhãn option. Chuỗi giữ nguyên, số hữu hạn String(v)
// như cũ (Id/giá số); bool/object/mảng/số không hữu hạn -> '' thay
// 'true'/'[object Object]'/'Infinity' để không gửi id/giá ma khi lưu.
const str = (v: unknown): string => {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  return '';
};

export function ChungTuForm({
  initialMode = 'in',
  lockMode = false,
}: {
  initialMode?: ChungTuMode;
  lockMode?: boolean;
}) {
  const [mode, setMode] = useState<ChungTuMode>(initialMode);
  const [header, setHeader] = useState<ChungTuHeader>({ pdh: '', deliveryNo: '', crkfs: '', partnerId: '' });
  const [lines, setLines] = useState<ChungTuLine[]>([emptyChungTuLine()]);
  const [crkfsOptions, setCrkfsOptions] = useState<Row[]>([]);
  const [suppliers, setSuppliers] = useState<Row[]>([]);
  const [productHits, setProductHits] = useState<{ line: number; rows: Row[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const productSeq = useRef(0);
  const optionsSeq = useRef(0);
  const optionsPending = useRef(false);
  const numberSeq = useRef(0);
  // dot-1937: busy state khóa nút chưa đủ chống bấm đúp xếp
  // hàng trước khi render — ref claim đồng bộ trước POST chặn
  // lần lưu thứ hai; identity header/lines/mode tươi nhất để
  // kết quả về muộn không reset form đã sửa tiếp lúc chờ POST,
  // lỗi cũ không hiện ma cạnh ô mới (notice giữ nguyên).
  const submitBusyRef = useRef(false);
  // dot-1947: Sinh số bấm đúp xếp hàng trước khi busy khóa nút
  // thì hai GET sinh số cùng dispatch (numberSeq chỉ bỏ hiển thị
  // lần cũ, máy chủ vẫn cấp hai số) — ref claim đồng bộ chặn lần
  // thứ hai; đổi mode/lưu vô hiệu lần đang chờ thì mở lại ref.
  const numberBusyRef = useRef(false);
  const headerRef = useRef(header);
  headerRef.current = header;
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const loadOptions = useCallback(async (m: ChungTuMode) => {
    // Đổi mode nhanh: response danh mục mode cũ về muộn không ghi đè
    // phương thức của mode mới (chọn nhầm crkfs khác mode), lỗi cũ
    // không hiện ma sau khi đã đổi mode.
    const seq = ++optionsSeq.current;
    optionsPending.current = true;
    try {
      const modes = rowsOf(await bffGet('StorageIOMode', { crkbz: m === 'in' ? '0' : '1' }));
      if (seq !== optionsSeq.current) return;
      setCrkfsOptions(modes);
      if (m === 'in') {
        const supplierRows = rowsOf(await bffGet('SupplierSelect'));
        if (seq !== optionsSeq.current) return;
        setSuppliers(supplierRows);
      }
    } catch (e) {
      if (seq !== optionsSeq.current) return;
      setError(friendlyErrorMessage(e, 'Không tải được danh mục phương thức/nhà cung cấp'));
    } finally {
      if (seq === optionsSeq.current) optionsPending.current = false;
    }
  }, []);

  useEffect(() => {
    void loadOptions(mode);
  }, [mode, loadOptions]);

  function switchMode(m: ChungTuMode) {
    // dot-1947: click đổi mode xếp hàng lúc đang lưu (nút chưa
    // kịp khóa busy) không reset form/setBusy(false) giữa lúc
    // chờ POST như generateNumber dot-1937 đã chặn.
    if (submitBusyRef.current) return;
    productSeq.current += 1;
    setProductHits(null);
    setMode(m);
    // Vô hiệu sinh số đang chờ của mode cũ: số phiếu nhập không lọt
    // vào form xuất (và ngược lại); nút đổi mode disabled khi busy
    // nên setBusy(false) ở đây không mở khóa giữa lúc đang lưu.
    numberSeq.current += 1;
    numberBusyRef.current = false;
    setBusy(false);
    // Vô hiệu lần tải danh mục đang chờ ngay đồng bộ: response
    // mode cũ về trong khe giữa clear dưới đây và effect
    // loadOptions(mode) dispatch sau commit không nạp lại option
    // mode cũ dưới nhãn mode mới.
    optionsSeq.current += 1;
    // Xóa danh mục mode cũ: lúc chờ tải mode mới (hoặc tải lỗi)
    // dropdown không còn option mode cũ dưới nhãn mode mới để
    // chọn nhầm crkfs khác mode.
    setCrkfsOptions([]);
    setSuppliers([]);
    // Bấm lại đúng mode hiện tại: effect không chạy lại vì mode
    // không đổi, nên tự nạp lại danh mục vừa xóa/vô hiệu ở trên.
    if (m === mode) void loadOptions(m);
    setHeader({ pdh: '', deliveryNo: '', crkfs: '', partnerId: '' });
    setLines([emptyChungTuLine()]);
    setNotice('');
    setError('');
  }

  async function generateNumber() {
    // dot-1937: click Sinh số xếp hàng lúc đang lưu không điền
    // số mới vào form đang chờ POST (nút đã disabled khi busy,
    // đây chặn khe trước khi render khóa nút).
    if (submitBusyRef.current) return;
    if (numberBusyRef.current) return;
    // Bấm Sinh số hai lần sát nhau (busy chưa kịp khóa nút) hoặc đổi
    // mode/lưu khi đang chờ: chỉ lần sinh mới nhất được điền số,
    // lỗi cũ không hiện ma, finally cũ không tắt busy của lần mới.
    const seq = ++numberSeq.current;
    numberBusyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const data = (await bffGet(CHUNG_TU_NUMBER_ACTION[mode])) as Row | null;
      if (seq !== numberSeq.current) return;
      const pdh = str(data?.pdh ?? data?.message);
      if (!pdh) throw new Error('Hệ thống không trả số phiếu');
      setHeader((h) => ({ ...h, pdh }));
    } catch (e) {
      if (seq !== numberSeq.current) return;
      setError(friendlyErrorMessage(e, 'Không sinh được số phiếu'));
    } finally {
      if (seq === numberSeq.current) numberBusyRef.current = false;
      if (seq === numberSeq.current) setBusy(false);
    }
  }

  async function searchProduct(lineIdx: number, keyword: string) {
    const seq = ++productSeq.current;
    if (keyword.trim().length < 2) {
      setProductHits(null);
      return;
    }
    // Xóa kết quả tra cũ ngay khi dispatch từ khóa mới: dropdown
    // của từ khóa/dòng trước không còn hiện/chọn được dưới chữ
    // đang gõ lúc chờ response (chọn nhầm vật tư của lần tra cũ).
    setProductHits(null);
    try {
      const rows = rowsOf(await bffGet('ProductList', { keyWord: keyword.trim(), page: '1', rows: '10' }));
      if (seq !== productSeq.current) return;
      setProductHits({ line: lineIdx, rows });
    } catch (e) {
      if (seq !== productSeq.current) return;
      setError(friendlyErrorMessage(e, 'Không tra được vật tư'));
    }
  }

  function pickProduct(lineIdx: number, r: Row) {
    productSeq.current += 1;
    setLines((ls) =>
      ls.map((l, i) =>
        i === lineIdx
          ? {
              ...l,
              productId: str(r.Id ?? r.productId ?? r.id),
              wzmc: str(r.name ?? r.wzmc),
              jj: l.jj || str(r.jj),
              lsj: l.lsj || str(r.lsj),
              unitName: l.unitName || str(r.minUnit ?? r.unitName),
            }
          : l,
      ),
    );
    setProductHits(null);
  }

  function setLine(i: number, patch: Partial<ChungTuLine>) {
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  }

  async function submit(kind: 'save' | 'temp') {
    // dot-1937: đang lưu thì lần bấm thứ hai không validate/
    // confirm/POST trùng, không đè notice/lỗi lần đang chờ.
    if (submitBusyRef.current) return;
    const { payload, errors } = buildChungTuPayload(mode, header, lines);
    if (errors.length || !payload) {
      // Vô hiệu pending search: lỗi/kết quả tra cũ không đè lỗi validate,
      // dropdown cũ không tự mở lại sau khi đã bấm lưu.
      productSeq.current += 1;
      setProductHits(null);
      setError(errors.join('; '));
      setNotice('');
      return;
    }
    const action = kind === 'temp' ? 'TempInStorage' : CHUNG_TU_SAVE_ACTION[mode];
    const label = kind === 'temp' ? 'lưu tạm' : mode === 'in' ? 'lưu chứng từ nhập (chờ duyệt)' : 'lưu chứng từ xuất (chờ duyệt)';
    if (!window.confirm(`Xác nhận ${label} số ${header.pdh.trim()} với ${payload.crkdjmx.length} dòng chi tiết?`)) return;
    // Vô hiệu pending search trước khi lưu: response tra cũ không mở lại
    // dropdown trên form đã reset sau lưu, lỗi tra cũ không đè kết quả lưu.
    // Vô hiệu luôn sinh số đang chờ: số cũ không điền vào form đã reset,
    // finally của nó không tắt busy của lần lưu (submit tự tắt ở finally).
    productSeq.current += 1;
    numberSeq.current += 1;
    numberBusyRef.current = false;
    // Danh mục còn đang tải khi lưu (lưu được ở mode xuất vì crkfs
    // không bắt buộc): vô hiệu lần tải cũ để lỗi muộn không hiện
    // cạnh notice đã lưu, rồi nạp lại ở finally để không mất danh
    // mục (mode không đổi được khi busy nên nạp đúng mode này).
    const reloadOptions = optionsPending.current;
    if (reloadOptions) optionsSeq.current += 1;
    const capturedHeader = header;
    const capturedLines = lines;
    const capturedMode = mode;
    submitBusyRef.current = true;
    setProductHits(null);
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await bffPost(action, payload as unknown as Record<string, unknown>);
      setNotice(
        kind === 'temp'
          ? `Đã lưu tạm chứng từ ${header.pdh.trim()} — xem ở Chứng từ tạm lưu.`
          : `Đã lưu chứng từ ${header.pdh.trim()} — chờ duyệt ở Duyệt chứng từ.`,
      );
      // dot-1937: chỉ reset khi form còn nguyên identity lúc
      // bấm lưu — sửa ô/thêm dòng lúc chờ POST thì giữ nguyên
      // nội dung mới để lưu tiếp, notice đã lưu vẫn hiện.
      if (headerRef.current === capturedHeader
        && linesRef.current === capturedLines
        && modeRef.current === capturedMode) {
        setHeader({ pdh: '', deliveryNo: '', crkfs: header.crkfs, partnerId: '' });
        setLines([emptyChungTuLine()]);
      }
    } catch (e) {
      if (headerRef.current === capturedHeader
        && linesRef.current === capturedLines
        && modeRef.current === capturedMode) {
        setError(friendlyErrorMessage(e, 'Lưu chứng từ thất bại'));
      }
    } finally {
      submitBusyRef.current = false;
      setBusy(false);
      if (reloadOptions) void loadOptions(mode);
    }
  }

  const total = chungTuTotal(lines);

  return (
    <section className="mt-4 rounded-md border border-slate-200 p-4" aria-label="Tạo chứng từ kho">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold text-slate-900">Tạo chứng từ kho nhiều dòng</h2>
        {!lockMode ? (
          <>
            <button type="button" className={mode === 'in' ? btnCls : btn2Cls} disabled={busy} onClick={() => switchMode('in')}>
              Nhập kho ngoài
            </button>
            <button type="button" className={mode === 'out' ? btnCls : btn2Cls} disabled={busy} onClick={() => switchMode('out')}>
              Xuất kho ngoài
            </button>
          </>
        ) : null}
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Số phiếu *
          <span className="flex gap-1">
            <input className={inputCls} value={header.pdh} placeholder="Số phiếu"
              onChange={(e) => setHeader({ ...header, pdh: e.target.value })} />
            <button type="button" className={btn2Cls} disabled={busy} onClick={() => void generateNumber()}>
              Sinh số
            </button>
          </span>
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          {mode === 'in' ? 'Phương thức nhập' : 'Phương thức xuất'}
          <select className={inputCls} value={header.crkfs}
            onChange={(e) => setHeader({ ...header, crkfs: e.target.value })}>
            <option value="">— Chọn —</option>
            {crkfsOptions.map((r) => (
              <option key={str(r.Id ?? r.id)} value={str(r.Id ?? r.id)}>
                {str(r.name ?? r.crkfsmc ?? r.Id ?? r.id)}
              </option>
            ))}
          </select>
        </label>
        {mode === 'in' ? (
          <label className="flex flex-col gap-1 text-sm text-slate-700">
            Nhà cung cấp *
            <select className={inputCls} value={header.partnerId}
              onChange={(e) => setHeader({ ...header, partnerId: e.target.value })}>
              <option value="">— Chọn nhà cung cấp —</option>
              {suppliers.map((r) => (
                <option key={str(r.Id ?? r.id)} value={str(r.Id ?? r.id)}>
                  {str(r.name ?? r.Id ?? r.id)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="flex flex-col gap-1 text-sm text-slate-700">
            Mã kho/khoa nhận *
            <input className={inputCls} value={header.partnerId} placeholder="Mã kho/khoa nhận"
              onChange={(e) => setHeader({ ...header, partnerId: e.target.value })} />
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Số phiếu giao hàng
          <input className={inputCls} value={header.deliveryNo} maxLength={50} placeholder="Số phiếu giao hàng"
            onChange={(e) => setHeader({ ...header, deliveryNo: e.target.value })} />
        </label>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <caption className="sr-only">Dòng chi tiết chứng từ</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-600">
              {['Vật tư *', 'SL *', 'Đơn vị', 'Hệ số', 'Số lô', ...(mode === 'out' ? ['Số mẻ'] : []),
                'Số hóa đơn', 'Hạn dùng *', 'Giá nhập', 'Giá bán lẻ', 'Ngày sản xuất', 'Ghi chú', ''].map((h) => (
                <th key={h} className="px-1 py-2 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} className="border-b border-slate-100 align-top">
                <td className="relative px-1 py-1">
                  <input className={inputCls} value={l.wzmc} placeholder="Gõ tên/mã vật tư để tra" aria-label={`Vật tư dòng ${i + 1}`} aria-required={true}
                    onChange={(e) => {
                      setLine(i, { wzmc: e.target.value, productId: '' });
                      void searchProduct(i, e.target.value);
                    }} />
                  {l.productId ? <span className="text-xs text-teal-700">Đã chọn: {l.productId}</span> : null}
                  {productHits?.line === i && productHits.rows.length > 0 ? (
                    <ul className="absolute z-10 mt-1 max-h-56 w-72 overflow-auto rounded-md border border-slate-200 bg-white shadow">
                      {productHits.rows.map((r, j) => (
                        <li key={j}>
                          <button type="button" className="w-full px-2 py-2 text-left text-sm hover:bg-teal-50"
                            onClick={() => pickProduct(i, r)}>
                            {str(r.productCode)} — {str(r.name ?? r.wzmc)} {str(r.gg)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </td>
                <td className="px-1 py-1"><input className={inputCls} type="number" min="1" step="1" value={l.sl} aria-label={`Số lượng dòng ${i + 1}`} aria-required={true}
                  onChange={(e) => setLine(i, { sl: e.target.value })} /></td>
                <td className="px-1 py-1">
                  <input className={inputCls} value={l.unitName} placeholder="Tên đơn vị" aria-label={`Tên đơn vị dòng ${i + 1}`}
                    onChange={(e) => setLine(i, { unitName: e.target.value })} />
                  <input className={`${inputCls} mt-1`} value={l.unitId} placeholder="Mã đơn vị" aria-label={`Mã đơn vị dòng ${i + 1}`}
                    onChange={(e) => setLine(i, { unitId: e.target.value })} />
                </td>
                <td className="px-1 py-1"><input className={inputCls} type="number" min="1" step="1" value={l.zhyz} aria-label={`Hệ số dòng ${i + 1}`}
                  onChange={(e) => setLine(i, { zhyz: e.target.value })} /></td>
                <td className="px-1 py-1"><input className={inputCls} value={l.ph} aria-label={`Số lô dòng ${i + 1}`}
                  onChange={(e) => setLine(i, { ph: e.target.value })} /></td>
                {mode === 'out' ? (
                  <td className="px-1 py-1"><input className={inputCls} value={l.pc} aria-label={`Số mẻ dòng ${i + 1}`}
                    onChange={(e) => setLine(i, { pc: e.target.value })} /></td>
                ) : null}
                <td className="px-1 py-1"><input className={inputCls} value={l.fph} aria-label={`Số hóa đơn dòng ${i + 1}`}
                  onChange={(e) => setLine(i, { fph: e.target.value })} /></td>
                <td className="px-1 py-1"><input className={inputCls} type="date" value={l.yxq} aria-label={`Hạn dùng dòng ${i + 1}`} aria-required={true}
                  onChange={(e) => setLine(i, { yxq: e.target.value })} /></td>
                <td className="px-1 py-1"><input className={inputCls} type="number" min="0" step="any" value={l.jj} aria-label={`Giá nhập dòng ${i + 1}`}
                  onChange={(e) => setLine(i, { jj: e.target.value })} /></td>
                <td className="px-1 py-1"><input className={inputCls} type="number" min="0" step="any" value={l.lsj} aria-label={`Giá bán lẻ dòng ${i + 1}`}
                  onChange={(e) => setLine(i, { lsj: e.target.value })} /></td>
                <td className="px-1 py-1"><input className={inputCls} type="date" value={l.scrq} aria-label={`Ngày sản xuất dòng ${i + 1}`}
                  onChange={(e) => setLine(i, { scrq: e.target.value })} /></td>
                <td className="px-1 py-1"><input className={inputCls} value={l.remark} aria-label={`Ghi chú dòng ${i + 1}`}
                  onChange={(e) => setLine(i, { remark: e.target.value })} /></td>
                <td className="px-1 py-1">
                  <button type="button" className={btn2Cls} disabled={lines.length <= 1}
                    onClick={() => { productSeq.current += 1; setProductHits(null); setLines((ls) => ls.filter((_, j) => j !== i)); }}>
                    Xóa dòng
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={btn2Cls}
          onClick={() => setLines((ls) => [...ls, emptyChungTuLine()])}>
          Thêm dòng
        </button>
        <span className="text-sm text-slate-700">
          Tổng tiền (Σ SL × giá nhập): <strong>{total.toLocaleString('vi-VN')}</strong>
        </span>
        <span className="flex-1" />
        {mode === 'in' ? (
          <button type="button" className={btn2Cls} disabled={busy} onClick={() => void submit('temp')}>
            Lưu tạm
          </button>
        ) : null}
        <button type="button" className={btnCls} disabled={busy} onClick={() => void submit('save')}>
          {mode === 'in' ? 'Lưu chứng từ nhập' : 'Lưu chứng từ xuất'}
        </button>
      </div>

      {notice ? (
        <p role="status" className="mt-3 rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-800">{notice}</p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
      ) : null}
    </section>
  );
}
