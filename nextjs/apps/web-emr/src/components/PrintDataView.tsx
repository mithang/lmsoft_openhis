'use client';

/**
 * dot-162 — print-data YzPreView gốc qua BFF /api/emr/print (EMR.API
 * GetPrintCqyz/GetPrintLsyz/GetInpatInfo/GetPrintHljl): bảng dữ liệu in
 * thật theo số nhập viện. Chỉ dữ liệu; bản xem DCWriter vẫn HARD-BAN.
 */
import { useState } from 'react';
import { DataTable, DetailList, Field, State, btnCls, rowsOf, useBff, type Row } from './EmrUi';
import { DEFAULT_ZYH } from '@/lib/emr-record';

const YZ_COLS = ['xmmc', 'yzpcmc', 'kssj', 'tzsj', 'ysgh', 'deptname', 'bedCode', 'yzzt'];
const HL_COLS = ['rqsj', 'tw', 'ml', 'hxpl', 'xy', 'ysqk', 'hsqm'];

function PrintSection({
  title, url, preferred, emptyText,
}: {
  title: string;
  url: string;
  preferred: string[];
  emptyText: string;
}) {
  const { res, loading } = useBff(url);
  const rows = rowsOf(res);
  return (
    <section className="mt-6">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <State loading={loading} res={res} hasData={rows.length > 0} emptyText={emptyText} />
      <DataTable rows={rows} preferred={preferred} maxCols={8} />
    </section>
  );
}

export function PrintDataView() {
  const [zyh, setZyh] = useState(DEFAULT_ZYH);
  const [isSign, setIsSign] = useState('');
  const [hljb, setHljb] = useState('');
  const [applied, setApplied] = useState({ zyh: DEFAULT_ZYH, isSign: '', hljb: '' });
  const q = (action: string, extra: Record<string, string> = {}) =>
    `/api/emr/print?${new URLSearchParams({ action, zyh: applied.zyh, ...extra })}`;
  const inpat = useBff(q('inpat'));
  const inpatRow: Row | null =
    inpat.res?.ok && inpat.res.data && typeof inpat.res.data === 'object' && !Array.isArray(inpat.res.data)
      ? (inpat.res.data as Row)
      : null;

  return (
    <div data-testid="print-data">
      <form
        className="mt-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied({ zyh: zyh.trim(), isSign: isSign.trim(), hljb: hljb.trim() });
        }}
      >
        <Field label="Số nhập viện (zyh)" value={zyh} onChange={setZyh} />
        <Field label="Ký y lệnh (isSign, để trống = tất cả)" value={isSign} onChange={setIsSign} />
        <Field label="Cấp điều dưỡng (hljb)" value={hljb} onChange={setHljb} />
        <button type="submit" className={btnCls} disabled={!zyh.trim()}>Tải dữ liệu in</button>
      </form>

      <section className="mt-6">
        <h3 className="text-base font-semibold text-slate-900">Thông tin bệnh nhân nội trú (GetInpatInfo)</h3>
        <State
          loading={inpat.loading}
          res={inpat.res}
          hasData={inpatRow !== null}
          emptyText="Không có thông tin bệnh nhân nội trú cho số nhập viện này."
        />
        <DetailList data={inpatRow} />
      </section>

      <PrintSection
        title="Dữ liệu in y lệnh dài hạn (GetPrintCqyz)"
        url={q('cqyz', { isSign: applied.isSign })}
        preferred={YZ_COLS}
        emptyText="Không có dòng y lệnh dài hạn nào cho số nhập viện này."
      />
      <PrintSection
        title="Dữ liệu in y lệnh lâm thời (GetPrintLsyz)"
        url={q('lsyz', { isSign: applied.isSign })}
        preferred={YZ_COLS}
        emptyText="Không có dòng y lệnh lâm thời nào cho số nhập viện này."
      />
      <PrintSection
        title="Dữ liệu in phiếu điều dưỡng (GetPrintHljl)"
        url={q('hljl', { hljb: applied.hljb })}
        preferred={HL_COLS}
        emptyText="Không có dòng phiếu điều dưỡng nào cho số nhập viện này."
      />
    </div>
  );
}
