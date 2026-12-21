'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { buildSaveInventoryPayload, isKiemKeEditChanged, kiemKeRowKey, type KiemKeEdit } from '@/lib/kiem-ke-save';
import { identityText } from '@/lib/identity-text';
import { kiemKeDateRowsOf, kiemKePagedOf } from '@/lib/kiem-ke-payload';
import { gridTotalOf, intParamOf } from '@/lib/int-param';

/**
 * Kiểm kê kho (dot-1314 + dot-1320 Save) — component riêng thay HerpGridView
 * generic vì pdId (đợt kiểm kê kc_pdxx.Id) nằm ở dropdown "Ngày kiểm kê" nạp
 * từ InventoryDates như gốc InventoryAction.cshtml (ddlRQ), không nằm ở dòng
 * lưới; generic không nạp được options từ action và rowAction không lấy
 * được pdId từ state. Không tự StartInventory khi mở trang như gốc — giữ
 * nút + confirm (an toàn hơn, lệch gốc có chủ đích). Cột deptSjsl/minSjsl
 * sửa được như gốc; Lưu (F8 gốc) chỉ gửi dòng đã sửa so với bản nạp của
 * trang hiện tại: theo lô pdmxId + sjsl tuyệt đối, không lô productId +
 * sjsl delta (xem lib/kiem-ke-save.ts).
 * Port chọn kho dot-1540/1761 (merge 1320, CONDITIONAL chờ parent
 * quyết): select Kho nạp CurrentUserKfList (kfId/kfName như ddlkfbm
 * gốc, tự chọn kho đầu = kho hiện tại gốc), đổi kho nạp lại
 * InventoryDates/pdId của đúng kho (tương đương optionsDependsOn:
 * 'warehouseId' của HerpGridView ours), Start/Cancel/End gửi
 * warehouseId đã chọn, sau Start/Cancel/End nạp lại danh sách phiếu
 * (tương đương refreshSearchSelect ours, Start chọn phiếu mới từ
 * ack inventory.pdId nếu có). Giữ nguyên sửa deptSjsl/minSjsl +
 * SaveInventory của dot-1320.
 */

type Row = Record<string, unknown>;
interface InventoryDate { pdId: number; pdsj: string }
interface Warehouse { kfId: string; kfName: string }

const PAGE_SIZE = 20;

// EnumKCXS gốc (Herp EnumDB.cs): -1 tất cả; DTO mặc định 0 = chỉ hiện
// tồn bằng 0 nên client luôn gửi kcxs tường minh, mặc định -1.
const KCXS_OPTIONS = [
  { value: '-1', label: 'Tất cả' },
  { value: '0', label: 'Hiện tồn kho bằng 0' },
  { value: '1', label: 'Không hiện số lượng lý thuyết bằng 0' },
  { value: '2', label: 'Không hiện số lượng thực tế bằng 0' },
  { value: '4', label: 'Không hiện khi cả hai bằng 0' },
];

const BASE_COLUMNS = [
  { key: 'wzmc', label: 'Tên vật tư' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'llsl', label: 'Số lý thuyết' },
  { key: 'deptSjsl', label: 'Số thực tế (đơn vị khoa phòng)' },
  { key: 'deptdw', label: 'Đơn vị khoa phòng' },
  { key: 'minSjsl', label: 'Số thực tế (đơn vị nhỏ nhất)' },
  { key: 'zxdw', label: 'Đơn vị nhỏ nhất' },
  { key: 'zhyz', label: 'Hệ số quy đổi' },
];
const LOT_COLUMNS = [
  { key: 'ph', label: 'Số lô' },
  { key: 'pc', label: 'Lô hàng' },
  { key: 'yxq', label: 'Hạn dùng' },
];
const TAIL_COLUMNS = [
  { key: 'lsj', label: 'Đơn giá bán lẻ' },
  { key: 'lllsje', label: 'Tổng giá bán lẻ lý thuyết' },
  { key: 'sjlsje', label: 'Tổng giá bán lẻ thực tế' },
  { key: 'py', label: 'Mã tra nhanh' },
];

async function bffGet(action: string, params: Record<string, string>): Promise<unknown> {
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

// dot-2109 (partial-fix64): message trắng/object qua ?? chặn msg thật
// (mẫu dot-2107/2108) — chỉ chuỗi không trắng mới là thông báo thật.
export function ackMessage(data: unknown): string {
  const r = (data as { result?: unknown } | null)?.result;
  if (r && typeof r === 'object') {
    for (const m of [(r as Row).message, (r as Row).msg]) {
      if (typeof m === 'string' && m.trim()) return m.trim();
    }
  }
  if (typeof r === 'string' && r.trim()) return r.trim();
  return 'Thao tác thành công';
}

interface Filters { keyWord: string; wzzt: string; lb: string; kcxs: string }

export function KiemKeClient() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [dates, setDates] = useState<InventoryDate[]>([]);
  const [datesLoaded, setDatesLoaded] = useState(false);
  const [pdId, setPdId] = useState('');
  const [lbOptions, setLbOptions] = useState<{ value: string; label: string }[]>([]);
  const [filters, setFilters] = useState<Filters>({ keyWord: '', wzzt: '', lb: '', kcxs: '-1' });
  const [theoLo, setTheoLo] = useState(false);
  const [autoCarryDown, setAutoCarryDown] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  // Bản sửa deptSjsl/minSjsl theo khóa dòng; rows là bản nạp để diff khi Lưu.
  const [edits, setEdits] = useState<Record<string, KiemKeEdit>>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadGrid = useCallback(async (p: number, selectedPdId: string, f: Filters, lot: boolean, wh: string) => {
    if (!selectedPdId) {
      setRows([]);
      setEdits({});
      setTotal(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {
        pdId: selectedPdId,
        kcxs: f.kcxs,
        page: String(p),
        rows: String(PAGE_SIZE),
      };
      if (wh) params.warehouseId = wh;
      if (f.keyWord.trim()) params.keyWord = f.keyWord.trim();
      if (f.wzzt) params.wzzt = f.wzzt;
      if (f.lb) params.lb = f.lb;
      const data = await bffGet(lot ? 'InventoryQueryList' : 'InventoryQueryNoPc', params);
      // dot-2157: paged sai shape -> lỗi tường minh (catch dưới hiện
      // alert), không nuốt thành lưới rỗng giả; {rows: []} thật giữ.
      const d = kiemKePagedOf(data);
      const list = d.rows;
      setRows(list);
      setEdits({});
      setTotal(gridTotalOf(d.records, d.total, list.length)); // dot-2100: Number() trần nhận true/hex/lẻ/âm/NaN thành tổng giả
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được chi tiết kiểm kê'));
      setRows([]);
      setEdits({});
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  /** Nạp lại dropdown đợt; chọn preferPdId nếu còn, không thì đợt mới nhất. */
  const reloadDates = useCallback(
    async (preferPdId: string, f: Filters, lot: boolean, wh: string) => {
      const data = await bffGet('InventoryDates', wh ? { warehouseId: wh } : {});
      // dot-2060: pdId qua identityText — bool true/mảng [5] không
      // thành đợt 1/5 giả; dot-2091: intParamOf thay Number() trần
      // ("0x10"->16/"1e2"->100/"5.5" thành đợt giả trên dropdown
      // rồi Lưu ghi nhầm đợt); pdsj rác thành '' trên option.
      // dot-2157: data không phải mảng row -> lỗi tường minh, không
      // nuốt thành "Chưa có đợt kiểm kê" giả; [] thật giữ nguyên.
      const list: InventoryDate[] = kiemKeDateRowsOf(data)
        .map((r) => ({ pdId: intParamOf(identityText(r.pdId), NaN), pdsj: identityText(r.pdsj) }))
        .filter((d) => Number.isFinite(d.pdId) && d.pdId > 0);
      setDates(list);
      setDatesLoaded(true);
      const selected = list.some((d) => String(d.pdId) === preferPdId)
        ? preferPdId
        : list.length
          ? String(list[0].pdId)
          : '';
      setPdId(selected);
      setPage(1);
      await loadGrid(1, selected, f, lot, wh);
      return list;
    },
    [loadGrid],
  );

  useEffect(() => {
    void (async () => {
      // dot-1540: nạp kho của user, tự chọn kho đầu (= kho hiện tại
      // gốc); lỗi/rỗng -> warehouseId '' backend tự lấy kho đầu.
      let firstWarehouseId = '';
      try {
        const kfData = await bffGet('CurrentUserKfList', {});
        const kfRows = (Array.isArray(kfData)
          ? kfData
          : ((kfData as { rows?: unknown[] } | null)?.rows ?? [])) as Row[];
        const kfList: Warehouse[] = kfRows
          .map((r) => ({ kfId: identityText(r.kfId), kfName: identityText(r.kfName) })) // dot-2060: kfId rác bị filter dưới bỏ, không gửi warehouseId giả
          .filter((w) => w.kfId);
        setWarehouses(kfList);
        firstWarehouseId = kfList[0]?.kfId ?? '';
        setWarehouseId(firstWarehouseId);
      } catch {
        setWarehouses([]);
      }
      try {
        await reloadDates('', { keyWord: '', wzzt: '', lb: '', kcxs: '-1' }, false, firstWarehouseId);
      } catch (e) {
        setDatesLoaded(true);
        setLoading(false);
        setError(friendlyErrorMessage(e, 'Không tải được danh sách đợt kiểm kê'));
      }
      try {
        const data = await bffGet('BmWzLb', {});
        const list = Array.isArray(data) ? data : [];
        setLbOptions(
          list
            .map((r) => ({ value: identityText((r as Row).Id), label: identityText((r as Row).lbmc) })) // dot-2060: option Id rác bị filter bỏ
            .filter((o) => o.value),
        );
      } catch {
        // Loại vật tư chỉ là bộ lọc phụ — lỗi nạp không chặn lưới kiểm kê.
        setLbOptions([]);
      }
    })();
    // Chỉ nạp lần đầu khi mở trang; không tự bắt đầu kiểm kê như gốc.
  }, []);

  const selectedPdsj = dates.find((d) => String(d.pdId) === pdId)?.pdsj ?? '';
  const columns = theoLo ? [...BASE_COLUMNS, ...LOT_COLUMNS, ...TAIL_COLUMNS] : [...BASE_COLUMNS, ...TAIL_COLUMNS];
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Dòng đã sửa so với bản nạp (rows); ô sai định dạng cũng tính là đã sửa
  // để không bị bỏ lặng lẽ khi đổi đợt/trang/chế độ.
  const changedCount = rows.reduce((count, r, i) => {
    const edit = edits[kiemKeRowKey(r, i, theoLo)];
    if (!edit) return count;
    // dot-2103: so đã-sửa theo đúng luật lưu (isKiemKeEditChanged)
    // thay Number() trần từng coi '0x10' = bản nạp 16 là chưa sửa.
    return isKiemKeEditChanged(r, edit) ? count + 1 : count;
  }, 0);

  function confirmDiscardEdits(): boolean {
    if (changedCount === 0) return true;
    return window.confirm(
      `Có ${changedCount} dòng đã sửa số thực tế chưa lưu. Bỏ các thay đổi này và tiếp tục?`,
    );
  }

  async function saveInventory() {
    if (!pdId) return;
    const built = buildSaveInventoryPayload({ rows, edits, theoLo, pdId });
    if (!built.ok) {
      // "Không có dữ liệu cần lưu" như gốc F8 khi không dòng nào thay đổi.
      setNotice('');
      setError(built.error);
      return;
    }
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const data = await bffPost('SaveInventory', { ...built.payload });
      setNotice(`Lưu thành công ${built.changed} dòng kiểm kê. ${ackMessage(data)}`);
      // Nạp lại lưới như gốc (trigger search) để bản nạp khớp số đã lưu.
      await loadGrid(page, pdId, filters, theoLo, warehouseId);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không lưu được kiểm kê'));
    } finally {
      setBusy(false);
    }
  }

  async function startInventory() {
    if (!confirmDiscardEdits()) return;
    if (!window.confirm('Bắt đầu đợt kiểm kê mới cho kho hiện tại?')) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const data = await bffPost('StartInventory', warehouseId ? { warehouseId } : {});
      const result = ((data as { result?: Row } | null)?.result ?? {}) as Row;
      const inventory = result.inventory as Row | null | undefined;
      const newPdId = inventory ? identityText(inventory.pdId) : ''; // dot-2060: pdId ack rác không chọn đợt giả
      await reloadDates(newPdId, filters, theoLo, warehouseId);
      setNotice(
        newPdId
          ? 'Đã bắt đầu đợt kiểm kê mới.'
          : 'Đã có đợt kiểm kê chưa kết thúc cho kho hiện tại — không tạo đợt mới, đang chọn đợt mới nhất.',
      );
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không bắt đầu được kiểm kê'));
    } finally {
      setBusy(false);
    }
  }

  async function cancelOrEnd(action: 'CancelInventory' | 'EndInventory') {
    if (!pdId) return;
    if (!confirmDiscardEdits()) return;
    const confirmText =
      action === 'CancelInventory'
        ? `Hủy đợt kiểm kê ${selectedPdsj}? Đợt chưa kết thúc sẽ bị xóa.`
        : `Kết thúc đợt kiểm kê ${selectedPdsj}?${autoCarryDown ? ' Hệ thống sẽ tự động kết chuyển kho sau khi kết thúc.' : ''}`;
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const payload: Record<string, unknown> =
        action === 'EndInventory'
          ? { pdId: Number(pdId), autoCarryDown: autoCarryDown ? '1' : '0' }
          : { pdId: Number(pdId) };
      if (warehouseId) payload.warehouseId = warehouseId;
      const data = await bffPost(action, payload);
      setNotice(ackMessage(data));
      await reloadDates('', filters, theoLo, warehouseId);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Thao tác kiểm kê thất bại'));
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    'min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
  const btnCls = 'min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white disabled:opacity-50';
  const btn2Cls =
    'min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 disabled:opacity-50';

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Kiểm kê kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chọn đợt kiểm kê theo ngày của kho hiện tại, tra cứu chi tiết theo lô hoặc không theo lô,
        sửa số thực tế rồi lưu, bắt đầu/hủy/kết thúc đợt kiểm kê. Khi lưu chỉ các dòng đã sửa trên
        trang hiện tại được gửi, đúng bản gốc. (Thực tế) Số khoa phòng là số đơn vị khoa phòng,
        (Thực tế) Số nhỏ nhất là số đơn vị nhỏ nhất — vui lòng sử dụng kết hợp hai số này.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Kho
          <select
            className={inputCls}
            value={warehouseId}
            onChange={(e) => {
              if (!confirmDiscardEdits()) return;
              setWarehouseId(e.target.value);
              // Đổi kho nạp lại phiếu của đúng kho (optionsDependsOn ours).
              void reloadDates('', filters, theoLo, e.target.value).catch((err) =>
                setError(friendlyErrorMessage(err, 'Không tải được danh sách đợt kiểm kê')),
              );
            }}
          >
            {warehouses.length === 0 ? (
              <option value="">Kho hiện tại (mặc định)</option>
            ) : null}
            {warehouses.map((w) => (
              <option key={w.kfId} value={w.kfId}>
                {w.kfName}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Ngày kiểm kê
          <select
            className={inputCls}
            value={pdId}
            disabled={!dates.length}
            onChange={(e) => {
              if (!confirmDiscardEdits()) return;
              setPdId(e.target.value);
              setPage(1);
              void loadGrid(1, e.target.value, filters, theoLo, warehouseId);
            }}
          >
            {dates.length === 0 ? <option value="">Chưa có đợt kiểm kê</option> : null}
            {dates.map((d) => (
              <option key={d.pdId} value={String(d.pdId)}>
                {d.pdsj}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Từ khóa
          <input
            className={inputCls}
            placeholder="Tên vật tư / mã tra nhanh"
            value={filters.keyWord}
            onChange={(e) => setFilters({ ...filters, keyWord: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (!confirmDiscardEdits()) return;
                setPage(1);
                void loadGrid(1, pdId, filters, theoLo, warehouseId);
              }
            }}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Trạng thái vật tư
          <select
            className={inputCls}
            value={filters.wzzt}
            onChange={(e) => setFilters({ ...filters, wzzt: e.target.value })}
          >
            <option value="">Tất cả</option>
            <option value="1">Hiệu lực</option>
            <option value="0">Không hiệu lực</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Loại vật tư
          <select
            className={inputCls}
            value={filters.lb}
            onChange={(e) => setFilters({ ...filters, lb: e.target.value })}
          >
            <option value="">Tất cả</option>
            {lbOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Hiển thị tồn kho
          <select
            className={inputCls}
            value={filters.kcxs}
            onChange={(e) => setFilters({ ...filters, kcxs: e.target.value })}
          >
            {KCXS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={theoLo}
            onChange={(e) => {
              if (!confirmDiscardEdits()) return;
              setTheoLo(e.target.checked);
              setPage(1);
              void loadGrid(1, pdId, filters, e.target.checked, warehouseId);
            }}
          />
          Theo lô
        </label>
        <button
          type="button"
          className={btnCls}
          disabled={!pdId}
          onClick={() => {
            if (!confirmDiscardEdits()) return;
            setPage(1);
            void loadGrid(1, pdId, filters, theoLo, warehouseId);
          }}
        >
          Tìm kiếm
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={btn2Cls} disabled={busy} onClick={() => void startInventory()}>
          Bắt đầu kiểm kê
        </button>
        <button
          type="button"
          className={btnCls}
          disabled={busy || !pdId || rows.length === 0}
          onClick={() => void saveInventory()}
        >
          Lưu kiểm kê{changedCount > 0 ? ` (${changedCount} dòng đã sửa)` : ''}
        </button>
        <button
          type="button"
          className={btn2Cls}
          disabled={busy || !pdId}
          onClick={() => void cancelOrEnd('CancelInventory')}
        >
          Hủy kiểm kê
        </button>
        <button
          type="button"
          className={btn2Cls}
          disabled={busy || !pdId}
          onClick={() => void cancelOrEnd('EndInventory')}
        >
          Kết thúc kiểm kê
        </button>
        <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={autoCarryDown}
            onChange={(e) => setAutoCarryDown(e.target.checked)}
          />
          Tự động kết chuyển khi kết thúc
        </label>
      </div>

      {notice ? (
        <p role="status" className="mt-3 rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-800">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {datesLoaded && dates.length === 0 && !error ? (
        <p className="mt-4 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          Chưa có đợt kiểm kê nào cho kho hiện tại. Bấm “Bắt đầu kiểm kê” để tạo đợt mới.
        </p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <caption className="sr-only">Chi tiết kiểm kê kho</caption>
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-600">
                  {columns.map((c) => (
                    <th key={c.key} className="px-2 py-2 font-semibold">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td className="px-2 py-4 text-slate-500" colSpan={columns.length}>
                      Đang tải dữ liệu thật…
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td className="px-2 py-4 text-slate-500" colSpan={columns.length}>
                      Không có dòng kiểm kê nào khớp điều kiện lọc của đợt đã chọn.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, i) => {
                    const rowKey = kiemKeRowKey(r, i, theoLo);
                    const edit = edits[rowKey];
                    return (
                      <tr key={rowKey} className="border-b border-slate-100">
                        {columns.map((c) =>
                          c.key === 'deptSjsl' || c.key === 'minSjsl' ? (
                            <td key={c.key} className="px-2 py-2 text-slate-800">
                              <input
                                type="number"
                                min={0}
                                step={1}
                                inputMode="numeric"
                                aria-label={`${c.label} — ${identityText(r.wzmc) || `dòng ${i + 1}`}`}
                                className={`min-h-[44px] w-24 rounded-md border px-2 text-right text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600 ${
                                  edit && edit[c.key as keyof KiemKeEdit] !== identityText(r[c.key])
                                    ? 'border-amber-500 bg-amber-50'
                                    : 'border-slate-300'
                                }`}
                                value={edit ? edit[c.key as keyof KiemKeEdit] : identityText(r[c.key])}
                                onChange={(e) =>
                                  setEdits((prev) => ({
                                    ...prev,
                                    [rowKey]: {
                                      deptSjsl: prev[rowKey]?.deptSjsl ?? identityText(r.deptSjsl),
                                      minSjsl: prev[rowKey]?.minSjsl ?? identityText(r.minSjsl),
                                      [c.key]: e.target.value,
                                    },
                                  }))
                                }
                              />
                            </td>
                          ) : (
                            <td key={c.key} className="px-2 py-2 text-slate-800">
                              {formatCellValue(r[c.key], c.key)}
                            </td>
                          ),
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <div className="mt-3 flex items-center gap-2 text-sm text-slate-700">
              <button
                type="button"
                className={btn2Cls}
                disabled={page <= 1}
                onClick={() => {
                  if (!confirmDiscardEdits()) return;
                  const p = page - 1;
                  setPage(p);
                  void loadGrid(p, pdId, filters, theoLo, warehouseId);
                }}
              >
                Trang trước
              </button>
              <span>
                Trang {page}/{totalPages} — {total} bản ghi
              </span>
              <button
                type="button"
                className={btn2Cls}
                disabled={page >= totalPages}
                onClick={() => {
                  if (!confirmDiscardEdits()) return;
                  const p = page + 1;
                  setPage(p);
                  void loadGrid(p, pdId, filters, theoLo, warehouseId);
                }}
              >
                Trang sau
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-600">{total} bản ghi</p>
          )}
        </>
      )}
    </div>
  );
}
