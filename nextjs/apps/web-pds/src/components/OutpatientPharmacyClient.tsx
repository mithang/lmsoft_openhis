'use client';

/**
 * dot-163 — phát thuốc ngoại trú đọc thật qua BFF
 * /api/pds/outpatient-pharmacy → Sett.API api/OutpatientPharmacy/*:
 * - Bảng chính GetfyMainInfoList (keyword lọc tên/thẻ/số đơn/số hóa đơn).
 * - Hàng chờ xếp/phát WaitingDispenseMedicineQuery (yfbmCode/yxq).
 * - Bấm 1 đơn: chi tiết thuốc GetfyDetailInfoList (cfh) + tổng tiền/nhà
 *   thuốc GetcfInfoBycfnm + chi tiết xếp thuốc GetpyParListBycfnm (cfnm).
 * - Ghi Updatefyzt: backend trả FAIL OUTPATIENT_PHARMACY_WRITE_NOT_APPROVED
 *   (chờ quyết token/F-API-01) — hiển thị nguyên trạng, không giả lập
 *   thành công, không đổi trạng thái trên UI.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { fetchYfbmOptions, type SelectOption } from '@/lib/yfbm-options';

type Row = Record<string, unknown>;
const pick = (r: Row, ...keys: string[]): string => {
  // dot-2056: pick là identity (cfh/cfnm param) + hiển thị — object/
  // mảng/bool/Infinity/trắng trước đây thành '[object Object]'/'1'/
  // 'true' và chặn alias dự phòng; nay chỉ scalar thật mới thắng.
  for (const k of keys) {
    const v = r[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return '';
};

/** dot-251: ngày/tiền hiển thị vi-VN (trước hiện ISO thô 2024-10-22 00:00:00). */
const fmt = (r: Row, ...keys: string[]): string => {
  for (const k of keys) {
    const v = r[k];
    if (v !== null && v !== undefined && v !== '') return formatCellValue(v, k);
  }
  return '';
};

export function fybzText(v: unknown): string {
  // dot-2056: chỉ mã scalar — mảng ['1'] trước đây khớp giả 'Đã xếp',
  // object/bool/Infinity/trắng thành '[object Object]'/'true'/trắng thô.
  const code =
    typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  switch (code) {
    case '0':
      return 'Chưa xếp';
    case '1':
      return 'Đã xếp';
    case '2':
      return 'Đã phát';
    case '3':
      return 'Đã trả';
    default:
      return code === '' ? '—' : code;
  }
}

const inputCls =
  'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
const btnCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50';

/**
 * dot-2146 (partial-fix100, mau objectRows mrqc dot-2145): callBff
 * truoc day chi kiem Array.isArray(json.data) roi cast tran Row[],
 * data khong phai mang thanh [] (rong gia: "chua co don" khi BFF/
 * upstream sai shape) va dong null/so/chuoi/bool/mang long vo render
 * pick()/fmt() (r[k] tren null) hoac dem thanh dong that. Spec doi
 * chieu: 6 action doc Sett.API OutpatientPharmacyService deu qua
 * Q() List<Dictionary<string,object>> nen data hop le luon la mang
 * dong object; BFF route tra nguyen data do. Nay loc cung chuan:
 * giu dong object that nguyen thu tu, bo dong rac; khong phai mang
 * hoac co dong ma 0 dong object -> null de caller bao loi tai thay
 * vi rong gia; mang rong that giu []. Rieng Updatefyzt la ghi
 * (backend hien FAIL chua phe duyet, ack tuong lai chua co spec
 * mang) nen giu khoan dung cu: ack khong phai mang -> [], khong
 * bien ghi thanh cong thanh loi gia; mang ack van loc dong rac.
 */
export function outpatientPharmacyRows(data: unknown, action: string): Row[] | null {
  if (!Array.isArray(data)) return action === 'Updatefyzt' ? [] : null;
  const rows = data.filter(
    (r): r is Row => r !== null && typeof r === 'object' && !Array.isArray(r),
  );
  if (action === 'Updatefyzt') return rows;
  return data.length > 0 && rows.length === 0 ? null : rows;
}

async function callBff(action: string, params: Record<string, unknown>): Promise<Row[]> {
  const res = await fetch('/api/pds/outpatient-pharmacy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, params }),
  });
  const json = (await res.json().catch(() => null)) as
    | { ok?: boolean; data?: unknown; error?: string; code?: string | number }
    | null;
  if (!res.ok || json?.ok !== true) {
    const code = json?.code ? ` (${json.code})` : '';
    throw new Error(`${typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Máy chủ trả HTTP ${res.status}`}${code}`);
  }
  const rows = outpatientPharmacyRows(json.data, action);
  if (rows === null) throw new Error('Dữ liệu phát thuốc trả về không đúng định dạng');
  return rows;
}

function DataTable({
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

const td = 'break-words px-3 py-2';

export function OutpatientPharmacyClient() {
  const [keyword, setKeyword] = useState('');
  const [mainRows, setMainRows] = useState<Row[] | null>(null);
  const [mainError, setMainError] = useState('');
  const [yfbmCode, setYfbmCode] = useState('');
  // dot-1487: options kho động theo phiên; để trống vẫn = tất cả hàng chờ.
  const [yfbmOptions, setYfbmOptions] = useState<SelectOption[]>([]);
  const [yxq, setYxq] = useState('');
  const [waitRows, setWaitRows] = useState<Row[] | null>(null);
  const [waitError, setWaitError] = useState('');
  const [selected, setSelected] = useState<Row | null>(null);
  const [detailRows, setDetailRows] = useState<Row[] | null>(null);
  const [cfInfo, setCfInfo] = useState<Row[] | null>(null);
  const [pyRows, setPyRows] = useState<Row[] | null>(null);
  const [detailError, setDetailError] = useState('');
  const [writeMsg, setWriteMsg] = useState('');
  const [busy, setBusy] = useState(false);
  // dot-1967: seq guard 3 luồng + applied snapshot — retry/tải lại sau
  // ghi dùng lọc đã nộp, không trộn chữ sửa dở chưa nộp.
  const mainSeqRef = useRef(0);
  const waitSeqRef = useRef(0);
  const detailSeqRef = useRef(0);
  const [appliedMain, setAppliedMain] = useState('');
  const [appliedWait, setAppliedWait] = useState({ yfbmCode: '', yxq: '' });

  const loadMain = useCallback(async (kw: string) => {
    const seq = ++mainSeqRef.current;
    const isLatest = () => seq === mainSeqRef.current;
    setAppliedMain(kw);
    setMainError('');
    try {
      const rows = await callBff('GetfyMainInfoList', { keyword: kw });
      if (!isLatest()) return;
      setMainRows(rows);
    } catch (e) {
      if (!isLatest()) return;
      setMainError(friendlyErrorMessage(e, 'Không tải được danh sách phát thuốc'));
      setMainRows([]);
    }
  }, []);

  const loadWaiting = useCallback(async (yfbm: string, days: string) => {
    const seq = ++waitSeqRef.current;
    const isLatest = () => seq === waitSeqRef.current;
    setAppliedWait({ yfbmCode: yfbm, yxq: days });
    setWaitError('');
    try {
      const params: Record<string, unknown> = {};
      if (yfbm.trim()) params.yfbmCode = yfbm.trim();
      if (days.trim()) params.yxq = days.trim();
      const rows = await callBff('WaitingDispenseMedicineQuery', params);
      if (!isLatest()) return;
      setWaitRows(rows);
    } catch (e) {
      if (!isLatest()) return;
      setWaitError(friendlyErrorMessage(e, 'Không tải được hàng chờ phát thuốc'));
      setWaitRows([]);
    }
  }, []);

  useEffect(() => {
    void loadMain('');
    void loadWaiting('', '');
    void fetchYfbmOptions()
      .then(setYfbmOptions)
      .catch(() => setYfbmOptions([]));
  }, [loadMain, loadWaiting]);

  const openDetail = async (row: Row) => {
    const seq = ++detailSeqRef.current;
    const isLatest = () => seq === detailSeqRef.current;
    setSelected(row);
    setDetailRows(null);
    setCfInfo(null);
    setPyRows(null);
    setDetailError('');
    setWriteMsg('');
    const cfh = pick(row, 'cfh');
    const cfnm = pick(row, 'cfnm', 'pcfnm');
    try {
      const [detail, info, py] = await Promise.all([
        cfh ? callBff('GetfyDetailInfoList', { keyword: cfh }) : Promise.resolve([]),
        cfnm ? callBff('GetcfInfoBycfnm', { cfnm }) : Promise.resolve([]),
        cfnm ? callBff('GetpyParListBycfnm', { cfnm }) : Promise.resolve([]),
      ]);
      if (!isLatest()) return;
      setDetailRows(detail);
      setCfInfo(info);
      setPyRows(py);
    } catch (e) {
      if (!isLatest()) return;
      setDetailError(friendlyErrorMessage(e, 'Không tải được chi tiết đơn thuốc'));
      setDetailRows([]);
      setCfInfo([]);
      setPyRows([]);
    }
  };

  const submitUpdatefyzt = async () => {
    if (!selected) return;
    setBusy(true);
    setWriteMsg('');
    try {
      await callBff('Updatefyzt', {
        cfnm: pick(selected, 'cfnm', 'pcfnm'),
        cfh: pick(selected, 'cfh'),
        fybz: '2',
      });
      setWriteMsg('Đã cập nhật trạng thái phát thuốc.');
      void loadMain(appliedMain);
      void loadWaiting(appliedWait.yfbmCode, appliedWait.yxq);
    } catch (e) {
      // Trung thực: backend chưa phê duyệt ghi — hiện nguyên lỗi, không đổi UI.
      setWriteMsg(
        `Chưa ghi được trạng thái phát thuốc: ${friendlyErrorMessage(e, 'lỗi không rõ')}`,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-4" data-testid="outpatient-pharmacy">
      <h2 className="text-lg font-semibold text-slate-900">Danh sách phát thuốc ngoại trú</h2>
      <p className="mt-1 text-sm text-slate-600">
        Đơn đã quyết toán thật, mới nhất trước. Tìm theo tên bệnh nhân, số thẻ, số đơn hoặc số
        hóa đơn. Bấm “Chi tiết” để xem thuốc trong đơn.
      </p>
      <form
        className="mb-3 mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          void loadMain(keyword);
        }}
      >
        <label className="text-sm font-medium text-slate-800">
          Từ khóa (tên / thẻ / số đơn / hóa đơn)
          <input
            className={inputCls}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: số đơn thuốc"
          />
        </label>
        <div className="flex items-end">
          <button className={btnCls} type="submit">
            Tìm đơn thuốc
          </button>
        </div>
      </form>
      {mainError ? (
        <div data-testid="fy-main-error">
          <ErrorState
            title="Không tải được danh sách phát thuốc"
            description={mainError}
            onRetry={() => void loadMain(appliedMain)}
          />
        </div>
      ) : null}
      {mainRows === null && !mainError ? (
        <LoadingState label="Đang tải danh sách phát thuốc…" />
      ) : null}
      {mainRows !== null ? (
        <>
          <p className="mb-2 text-sm text-slate-600" data-testid="fy-main-count">
            Tổng số dòng: {mainRows.length}
          </p>
          <DataTable
            testId="fy-main-table"
            headers={['Số hóa đơn', 'Bệnh nhân', 'Số thẻ', 'Số đơn', 'Thời gian thu', 'Tổng tiền', 'Khoa', 'Bác sĩ', 'Trạng thái phát', '']}
            rows={mainRows}
            emptyText="Không có đơn thuốc nào khớp."
            renderRow={(row, i) => (
              <tr key={i} className="border-t border-slate-100 hover:bg-teal-50">
                <td className={td}>{pick(row, 'fph')}</td>
                <td className={td}>{pick(row, 'xm')}</td>
                <td className={td}>{pick(row, 'kh', 'CardNo')}</td>
                <td className={td}>{pick(row, 'cfh')}</td>
                <td className={td}>{fmt(row, 'sfsj')}</td>
                <td className={td}>{fmt(row, 'je', 'zje')}</td>
                <td className={td}>{pick(row, 'ks', 'ksmc')}</td>
                <td className={td}>{pick(row, 'ys', 'ysmc')}</td>
                <td className={td}>{fybzText(row.fybz)}</td>
                <td className={td}>
                  <button type="button" className={btnGhostCls} onClick={() => void openDetail(row)}>
                    Chi tiết
                  </button>
                </td>
              </tr>
            )}
          />
        </>
      ) : null}

      {selected ? (
        <section className="mt-4 rounded-md border border-slate-200 bg-white p-3" data-testid="fy-detail">
          <h3 className="font-semibold">
            Chi tiết đơn {pick(selected, 'cfh')} — {pick(selected, 'xm')} (trạng thái phát:{' '}
            {fybzText(selected.fybz)})
          </h3>
          {detailError ? (
            <div data-testid="fy-detail-error">
              <ErrorState title="Không tải được chi tiết đơn thuốc" description={detailError} />
            </div>
          ) : null}
          {detailRows === null && !detailError ? (
            <LoadingState label="Đang tải chi tiết đơn thuốc…" />
          ) : null}
          {cfInfo !== null && cfInfo.length > 0 ? (
            <p className="mt-2 text-sm text-slate-700" data-testid="cf-info">
              Tổng tiền: {fmt(cfInfo[0], 'zje')} · Nhà thuốc nhận: {pick(cfInfo[0], 'lyyf')} ·
              Cửa phát: {pick(cfInfo[0], 'lyck') || '—'}
            </p>
          ) : null}
          {detailRows !== null ? (
            <>
              <p className="mb-2 mt-2 text-sm text-slate-600" data-testid="fy-detail-count">
                Thuốc trong đơn: {detailRows.length} dòng
              </p>
              <DataTable
                testId="fy-detail-table"
                headers={['Thuốc', 'Mã thuốc', 'Đơn vị', 'Đơn giá', 'Số lượng', 'Thành tiền', 'Liều dùng', 'Cách dùng']}
                rows={detailRows}
                emptyText="Đơn không có dòng thuốc nào."
                renderRow={(row, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className={td}>{pick(row, 'ypmc')}</td>
                    <td className={td}>{pick(row, 'ypCode', 'yp')}</td>
                    <td className={td}>{pick(row, 'dw')}</td>
                    <td className={td}>{fmt(row, 'dj')}</td>
                    <td className={td}>{fmt(row, 'sl')}</td>
                    <td className={td}>{fmt(row, 'je')}</td>
                    <td className={td}>
                      {[pick(row, 'jl'), pick(row, 'jldw')].filter(Boolean).join(' ')}
                    </td>
                    <td className={td}>
                      {[pick(row, 'yl'), pick(row, 'yldw')].filter(Boolean).join(' ')}
                    </td>
                  </tr>
                )}
              />
            </>
          ) : null}
          {pyRows !== null ? (
            <p className="mt-2 text-sm text-slate-600" data-testid="py-par-count">
              Dòng xếp thuốc: {pyRows.length}
            </p>
          ) : null}
          <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3">
            <p className="text-sm font-medium text-amber-900">
              Cập nhật trạng thái phát — chờ quyết định F-API-01
            </p>
            <p className="mt-1 text-sm text-slate-700">
              Đọc dữ liệu đã nối thật; ghi trạng thái phát chưa được phê duyệt nên máy chủ trả lỗi rõ
              và không ghi gì vào dữ liệu. Bấm nút dưới
              chỉ để kiểm chứng trạng thái chặn — không giả lập phát thuốc thành công.
            </p>
            <button
              type="button"
              className={`${btnGhostCls} mt-2`}
              disabled={busy}
              onClick={() => void submitUpdatefyzt()}
              data-testid="updatefyzt-btn"
            >
              {busy ? 'Đang gửi…' : 'Ghi đã phát'}
            </button>
            {writeMsg ? (
              <p className="mt-2 rounded-md bg-white px-3 py-2 text-sm text-slate-800" data-testid="updatefyzt-msg">
                {writeMsg}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Hàng chờ xếp / phát thuốc</h2>
      <p className="mt-1 text-sm text-slate-600">
        Đơn đã quyết toán, chưa phát. Lọc theo mã nhà thuốc nhận và hạn phát (ngày) nếu cần; để trống là toàn bộ hàng chờ của tổ chức.
      </p>
      <form
        className="mb-3 mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          void loadWaiting(yfbmCode, yxq);
        }}
      >
        <label className="text-sm font-medium text-slate-800">
          Nhà thuốc nhận
          <select
            className={inputCls}
            value={yfbmCode}
            onChange={(e) => setYfbmCode(e.target.value)}
          >
            <option value="">Tất cả kho được gán</option>
            {yfbmOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label} ({o.value})
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-800">
          Hạn phát (ngày)
          <input
            className={inputCls}
            value={yxq}
            onChange={(e) => setYxq(e.target.value)}
            inputMode="numeric"
            placeholder="Để trống = không giới hạn"
          />
        </label>
        <div className="flex items-end">
          <button className={btnCls} type="submit">
            Tải hàng chờ
          </button>
        </div>
      </form>
      {waitError ? (
        <div data-testid="waiting-error">
          <ErrorState
            title="Không tải được hàng chờ phát thuốc"
            description={waitError}
            onRetry={() => void loadWaiting(appliedWait.yfbmCode, appliedWait.yxq)}
          />
        </div>
      ) : null}
      {waitRows === null && !waitError ? <LoadingState label="Đang tải hàng chờ…" /> : null}
      {waitRows !== null ? (
        <>
          <p className="mb-2 text-sm text-slate-600" data-testid="waiting-count">
            Tổng số dòng chờ: {waitRows.length}
          </p>
          <DataTable
            testId="waiting-table"
            headers={['Số đơn', 'Bệnh nhân', 'Số thẻ', 'Số khám', 'Thời gian thu', 'Tổng tiền', 'Khoa', 'Bác sĩ', 'Nhà thuốc nhận', 'Trạng thái phát', '']}
            rows={waitRows}
            emptyText="Hàng chờ trống — không có đơn đã quyết toán nào chưa phát."
            renderRow={(row, i) => (
              <tr key={i} className="border-t border-slate-100 hover:bg-teal-50">
                <td className={td}>{pick(row, 'cfh')}</td>
                <td className={td}>{pick(row, 'xm')}</td>
                <td className={td}>{pick(row, 'kh')}</td>
                <td className={td}>{pick(row, 'mzh')}</td>
                <td className={td}>{fmt(row, 'sfsj')}</td>
                <td className={td}>{fmt(row, 'Zje', 'je')}</td>
                <td className={td}>{pick(row, 'ksmc', 'ks')}</td>
                <td className={td}>{pick(row, 'ys', 'ysmc')}</td>
                <td className={td}>{pick(row, 'lyyf')}</td>
                <td className={td}>{fybzText(row.fybz)}</td>
                <td className={td}>
                  <button type="button" className={btnGhostCls} onClick={() => void openDetail(row)}>
                    Chi tiết
                  </button>
                </td>
              </tr>
            )}
          />
        </>
      ) : null}
    </section>
  );
}
