'use client';

import { useRef, useState } from 'react';
import { formatCellValue } from '@his-next/i18n';
import { ghztLabel, type OutpReg } from '@/lib/manage-api';
import { formatFee, outpRegTotalFee, validateOutpRegInput } from '@/lib/outp-reg';
import { displayText, errorText } from '@/lib/text-normalize';
import { outpRegPageState } from '@/lib/outp-reg-page';
// dot-1889: ô chuỗi-số thô cùng họ normalizeYplxCode như yfmc trang
// chủ; boolean/mảng sai kiểu hiện '—' thay 'Có'/'k, n'.
// dot-1907: ô ngày ghrq cùng chuẩn hoá như birth/ryrq dot-1863 —
// ghrq là ngày đăng ký (nullableStr BFF, chuỗi yyyy-MM-dd HH:mm:ss),
// không phải boolean thật nên boolean/mảng/object sai kiểu từng qua
// formatCellValue hiện 'Có'/'Không'/JSON thô ở cột Ngày đăng ký.
import { normalizeYplxCode } from '@/lib/drug-usage-dict';

/**
 * Tra cứu đăng ký khám — dot-126 #139 (Outpatient/OutpRegQuery qua BFF
 * /api/cis/dang-ky-kham). Chỉ đọc theo kh và/hoặc mzh biết trước —
 * endpoint vendor không liệt kê toàn viện. ghzt hiện mã thô + nhãn
 * vendor (0 Chờ quyết toán / 1 Đã quyết toán / 2 Đã trả); brxz và các
 * mã khác hiện thô. Không hardcode kh/mzh demo.
 */
export function OutpRegSearch() {
  const [kh, setKh] = useState('');
  const [mzh, setMzh] = useState('');
  const [rows, setRows] = useState<OutpReg[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // dot-1631: tra cứu lại khi request cũ chưa về, response cũ ghi đè.
  const seqRef = useRef(0);
  async function search() {
    const validated = validateOutpRegInput(kh, mzh);
    if (!validated.ok) {
      // dot-1662: submit không hợp lệ từng không vô hiệu request
      // cũ đang bay — response cũ về sau ghi đè lỗi vừa hiện.
      seqRef.current += 1;
      setLoading(false);
      setError(validated.error);
      setRows(null);
      return;
    }
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (validated.query.kh) params.set('kh', validated.query.kh);
      if (validated.query.mzh) params.set('mzh', validated.query.mzh);
      const res = await fetch(`/api/cis/dang-ky-kham?${params.toString()}`);
      const json = (await res.json().catch(() => null)) as
        | { ok: boolean; data?: unknown; error?: string }
        | null;
      if (seq !== seqRef.current) return;
      // dot-1631: HTTP lỗi kèm ok:true từng hiện kết quả như thành
      // công (điểm còn sót sau dot-1619); JSON hỏng vào nhánh lỗi.
      // dot-1792/dot-2138: ok phải đúng true (ok:'false'/1 truthy từng
      // qua guard); bỏ tiền tố truthy thừa dot-1631.
      if (!res.ok || json?.ok !== true || !Array.isArray(json.data)) {
        setError(errorText('Không tra cứu được đăng ký khám.', json?.error));
        setRows(null);
        return;
      }
      // dot-2191 partial-fix144: payload lệch spec BFF (dòng rác,
      // total/count != data.length) -> lỗi tường minh thay lọc
      // lặng objectRows thành rỗng giả; rỗng thật []/0/0 giữ nguyên.
      const page = outpRegPageState<OutpReg>(json);
      if (!page) {
        setError(errorText('Không tra cứu được đăng ký khám.', json?.error));
        setRows(null);
        return;
      }
      setRows(page.data);
    } catch {
      if (seq === seqRef.current) {
        setError('Không kết nối được máy chủ, vui lòng thử lại.');
        setRows(null);
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  const inputCls =
    'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none';
  const thCls = 'px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500';
  const tdCls = 'px-3 py-2 text-sm text-slate-800';
  // dot-1987: chuẩn hoá ghrq trước khi hiện (giữ dot-1907), ô ngày
  // vẫn qua formatCellValue theo khóa dot-291.
  const displayRows = rows?.map((r) => ({ ...r, ghrq: normalizeYplxCode(r.ghrq) || null }));

  return (
    <div data-testid="outp-reg-search" className="mt-4">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <label className="min-w-44 flex-1 text-sm text-slate-700">
          Mã thẻ
          <input
            name="kh"
            aria-label="Mã thẻ"
            className={inputCls}
            value={kh}
            onChange={(e) => setKh(e.target.value)}
            placeholder="Nhập mã thẻ bệnh nhân"
            autoComplete="off"
          />
        </label>
        <label className="min-w-44 flex-1 text-sm text-slate-700">
          Số khám bệnh
          <input
            name="mzh"
            aria-label="Số khám bệnh"
            className={inputCls}
            value={mzh}
            onChange={(e) => setMzh(e.target.value)}
            placeholder="Nhập số khám bệnh"
            autoComplete="off"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {loading ? 'Đang tra…' : 'Tra cứu'}
        </button>
      </form>
      <p className="mt-2 text-sm text-slate-600">
        Nhập ít nhất một trong hai mã. Chỉ tra được bệnh nhân đã biết mã — danh sách chờ khám toàn viện chưa mở
        (chờ duyệt mã phương thức đặt lịch).
      </p>

      {error ? (
        <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {rows !== null && !error ? (
        rows.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">Không tìm thấy đăng ký khám nào khớp mã đã nhập.</p>
        ) : (
          <>
            <p className="mt-4 text-sm text-slate-600">Tìm thấy {rows.length} đăng ký khám.</p>
            <div className="mt-2 overflow-x-auto rounded-md border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={thCls}>Số khám</th>
                    <th className={thCls}>Bệnh nhân</th>
                    <th className={thCls}>Khoa</th>
                    <th className={thCls}>Bác sĩ</th>
                    <th className={thCls}>Ngày đăng ký</th>
                    <th className={thCls}>Trạng thái</th>
                    <th className={thCls}>Phí ghf / zlf / ckf / gbf</th>
                    <th className={thCls}>Tổng phí</th>
                    <th className={thCls}>Loại BN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(displayRows ?? []).map((r, i) => (
                    <tr key={`${r.ghnm ?? r.mzh ?? 'row'}-${i}`}>
                      <td className={tdCls}>{displayText(normalizeYplxCode(r.mzh))}</td>
                      <td className={tdCls}>
                        {displayText(normalizeYplxCode(r.xm))}
                        {displayText(normalizeYplxCode(r.kh)) !== '—' ? <span className="block text-xs text-slate-500">Số thẻ: {displayText(normalizeYplxCode(r.kh))}</span> : null}
                      </td>
                      <td className={tdCls}>{displayText(normalizeYplxCode(r.ks))}</td>
                      <td className={tdCls}>{displayText(normalizeYplxCode(r.ys))}</td>
                      <td className={tdCls}>{formatCellValue(r.ghrq, 'ghrq')}</td>
                      <td className={tdCls}>
                        {ghztLabel(r.ghzt)}
                      </td>
                      <td className={tdCls}>
                        {formatFee(r.ghf)} / {formatFee(r.zlf)} / {formatFee(r.ckf)} / {formatFee(r.gbf)}
                      </td>
                      <td className={`${tdCls} font-semibold`}>{formatFee(outpRegTotalFee(r))}</td>
                      <td className={tdCls}>{displayText(normalizeYplxCode(r.brxz))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      ) : null}
    </div>
  );
}
