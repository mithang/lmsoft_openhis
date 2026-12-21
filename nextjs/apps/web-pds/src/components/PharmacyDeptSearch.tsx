'use client';

import { useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { formatMzzybz } from '@/lib/pds-api';
import { finiteCellText, identityRowKey, identityText, numericIdText } from '@/lib/identity-text';

/**
 * Tra cứu bộ phận nhà thuốc theo thuốc — dữ liệu THẬT qua BFF
 * /api/pds/pharmacy-departments (dot-73 #82, mở lại #39 đợt 4).
 * Nhập ypId trực tiếp, hoặc tìm thuốc theo tên/mã để lấy ypId thật
 * (qua /api/pds/medicines). Chỉ đọc.
 */
interface MedicinePick {
  ypId: number | null;
  ypCode: string | null;
  ypmc: string | null;
  ypgg: string | null;
  zxdw: string | null;
}

interface DeptRow {
  yfbmId: number | null;
  yfbmmc: string | null;
  yfbmCode: string | null;
  mzzybz: string | null;
  yjbmjb: number | null;
  ksCode: string | null;
  zt: string | null;
}

interface DeptResult {
  ypId: string;
  drug: MedicinePick | null;
  rows: DeptRow[];
  total: number;
  notes: string[];
}

export function PharmacyDeptSearch() {
  const [ypId, setYpId] = useState('');
  const [drugKeyword, setDrugKeyword] = useState('');
  const [picks, setPicks] = useState<MedicinePick[] | null>(null);
  const [pickLoading, setPickLoading] = useState(false);
  const [result, setResult] = useState<DeptResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  const pickSeqRef = useRef(0);

  async function searchDrug() {
    const q = drugKeyword.trim();
    if (!q) return;
    // dot-1959: seq guard như lookup — tìm thuốc 2 lần liên tiếp, response
    // cũ về sau không được đè danh sách chọn của từ khóa mới; lỗi cũ xóa
    // ngay khi tìm lại. Dedupe theo ypId (khóa React + lookup cần ypId thật,
    // dòng ypId null bấm vào chỉ tra mã rỗng nên loại).
    const seq = ++pickSeqRef.current;
    const isLatest = () => seq === pickSeqRef.current;
    setPickLoading(true);
    setPicks(null);
    setError(null);
    try {
      const res = await fetch(`/api/pds/medicines?keyword=${encodeURIComponent(q)}&pageSize=10`);
      const json = (await res.json()) as { ok: boolean; error?: string; rows?: MedicinePick[] };
      if (!isLatest()) return;
      // dot-2066: error/rows runtime lệch kiểu (object/mảng) qua
      // identityText/Array.isArray — không render object (React
      // crash) hay '[object Object]'.
      if (json.ok !== true) setError(identityText(json.error) || 'Không tải được danh mục thuốc');
      else {
        // dot-2065: ypId qua numericIdText — mảng ['980']/bool/
        // Infinity/object (JSON runtime lệch kiểu khai) bị loại như
        // thiếu mã thay vì String(...) thành mã giả bấm tra được.
        const seen = new Set<string>();
        setPicks(
          (Array.isArray(json.rows) ? json.rows : []).filter((m) => {
            if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
            const id = numericIdText(m.ypId);
            if (id === '' || seen.has(id)) return false;
            seen.add(id);
            return true;
          }),
        );
      }
    } catch {
      if (isLatest()) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (isLatest()) setPickLoading(false);
    }
  }

  async function lookup(id: string) {
    const seq = ++seqRef.current;
    const isLatest = () => seq === seqRef.current;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/pds/pharmacy-departments?ypId=${encodeURIComponent(id)}`);
      const json = (await res.json()) as { ok: boolean; error?: string } & Partial<DeptResult>;
      if (!isLatest()) return;
      if (json.ok !== true) setError(identityText(json.error) || 'Không tải được bộ phận nhà thuốc');
      else {
        // dot-2066: rows/notes runtime không phải mảng (hoặc phần
        // tử null) -> rỗng thật thay vì crash khi render/key.
        const rows = (Array.isArray(json.rows) ? json.rows : []).filter(
          (r): r is DeptRow => !!r && typeof r === 'object' && !Array.isArray(r),
        );
        setResult({
          ...(json as DeptResult),
          rows,
          notes: Array.isArray(json.notes) ? json.notes : [],
        });
      }
    } catch {
      if (isLatest()) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (isLatest()) setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d+$/.test(ypId.trim())) {
      setError('Mã thuốc nội bộ phải là số (ví dụ: 980).');
      return;
    }
    void lookup(ypId.trim());
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Mã thuốc nội bộ
          <input
            value={ypId}
            onChange={(e) => setYpId(e.target.value)}
            placeholder="Ví dụ: 980"
            inputMode="numeric"
            required
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tải…' : 'Tra cứu bộ phận nhà thuốc'}
          </AppButton>
        </div>
      </form>

      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="font-semibold text-slate-900">Chưa biết mã thuốc nội bộ? Tìm thuốc để lấy mã</h2>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            value={drugKeyword}
            onChange={(e) => setDrugKeyword(e.target.value)}
            placeholder="Tên / mã / chữ đầu phiên âm thuốc, ví dụ: Hong hoa"
            aria-label="Tìm thuốc theo tên hoặc mã"
            className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
          <AppButton type="button" variant="secondary" disabled={pickLoading || !drugKeyword.trim()} onClick={() => void searchDrug()}>
            {pickLoading ? 'Đang tìm…' : 'Tìm thuốc'}
          </AppButton>
        </div>
        {picks && picks.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">Không tìm thấy thuốc nào khớp — thử từ khóa khác.</p>
        ) : picks ? (
          <ul className="mt-2 space-y-1" data-testid="dept-picks">
            {picks.map((m) => (
              <li key={numericIdText(m.ypId)}>
                <button
                  type="button"
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-left text-sm text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  onClick={() => {
                    const id = numericIdText(m.ypId);
                    setYpId(id);
                    void lookup(id);
                  }}
                >
                  {finiteCellText(m.ypmc)} <span className="font-mono text-slate-500">({finiteCellText(m.ypCode)})</span> — mã thuốc nội bộ{' '}
                  <strong>{numericIdText(m.ypId)}</strong>
                  {identityText(m.ypgg) ? ` · ${identityText(m.ypgg)}` : ''}
                  {identityText(m.zxdw) ? ` · ${identityText(m.zxdw)}` : ''}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {error ? (
        <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800" data-testid="dept-error">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="mt-4">
          <p className="text-sm text-slate-700" data-testid="dept-summary">
            Mã thuốc nội bộ <strong>{finiteCellText(result.ypId)}</strong>
            {result.drug ? (
              <>
                {' '}— {finiteCellText(result.drug.ypmc)} <span className="font-mono">({finiteCellText(result.drug.ypCode)})</span>
              </>
            ) : (
              ' — không tìm thấy thuốc này trong danh mục (chỉ tra bộ phận theo mã thuốc nội bộ đã nhập)'
            )}
            : <strong>{finiteCellText(result.total)}</strong> bộ phận nhà thuốc được ủy quyền.
          </p>
          <div className="mt-3">
            <AppTable<DeptRow>
              caption="Danh sách bộ phận nhà thuốc theo thuốc"
              columns={[
                { key: 'yfbmmc', header: 'Bộ phận nhà thuốc', render: (r) => finiteCellText(r.yfbmmc) },
                { key: 'yfbmCode', header: 'Mã dược', render: (r) => <span className="whitespace-nowrap font-mono">{finiteCellText(r.yfbmCode)}</span> },
                { key: 'mzzybz', header: 'Cờ ngoại trú/nội trú', render: (r) => formatMzzybz(r.mzzybz) },
                { key: 'yjbmjb', header: 'Cấp khoa dược', align: 'center', render: (r) => finiteCellText(r.yjbmjb) },
                { key: 'ksCode', header: 'Mã khoa', render: (r) => finiteCellText(r.ksCode) },
                { key: 'zt', header: 'Trạng thái', render: (r) => { const zt = identityText(r.zt); return zt === '1' ? 'Đang dùng' : zt === '0' ? 'Ngừng dùng' : zt ? `Trạng thái ${zt}` : '—'; } },
              ]}
              rows={result.rows}
              emptyTitle="Thuốc này chưa được ủy quyền cho dược nào"
              emptyDescription="Danh sách rỗng thật — không phải lỗi. Thử mã thuốc nội bộ khác."
              getRowKey={(r, i) => identityRowKey(identityText(r.yfbmCode) || identityText(r.yfbmId), i)}
            />
          </div>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-600">
            {result.notes.map((n, i) => {
              const note = identityText(n);
              return note ? <li key={`${note}-${i}`}>{note}</li> : null;
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
