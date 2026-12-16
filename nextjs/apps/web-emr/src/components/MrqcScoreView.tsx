'use client';

/**
 * dot-162 — điểm QC bệnh án qua BFF /api/benh-an/mrqc-score (WebAPI.Manage
 * api/MRQCScore/GetMrqcScore, đúng đường gốc EMR Web GetMrqcScore).
 * Chỉ đọc; bảng rỗng = chưa có điểm QC thật, không bịa điểm.
 */
import { useState } from 'react';
import { DataTable, Field, State, btnCls, rowsOf, useBff } from './EmrUi';
import { DEFAULT_ZYH } from '@/lib/emr-record';

export function MrqcScoreView() {
  const [zyh, setZyh] = useState(DEFAULT_ZYH);
  const [bllxId, setBllxId] = useState('');
  const [applied, setApplied] = useState({ zyh: DEFAULT_ZYH, bllxId: '' });
  const { res, loading } = useBff(
    `/api/benh-an/mrqc-score?${new URLSearchParams(applied)}`,
  );
  const rows = rowsOf(res);
  return (
    <div data-testid="mrqc-score">
      <form
        className="mt-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied({ zyh: zyh.trim(), bllxId: bllxId.trim() });
        }}
      >
        <Field label="Số nhập viện (zyh)" value={zyh} onChange={setZyh} />
        <Field label="Loại bệnh án (bllxId)" value={bllxId} onChange={setBllxId} />
        <button type="submit" className={btnCls} disabled={!zyh.trim() && !bllxId.trim()}>
          Xem điểm QC
        </button>
      </form>
      <State
        loading={loading}
        res={res}
        hasData={rows.length > 0}
        emptyText="Chưa có điểm QC nào cho điều kiện này (dữ liệu thật từ Manage GetMrqcScore)."
      />
      <DataTable
        rows={rows}
        preferred={['Code', 'Name', 'Score', 'TotalScore', 'bllxmc', 'sl', 'Blmbmc', 'Remark']}
        maxCols={8}
      />
    </div>
  );
}
