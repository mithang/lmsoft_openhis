'use client';

import { useState } from 'react';
import { btnCls, inputCls, useBff, type Row } from '@/components/EmrUi';
import { formatCellValue } from '@his-next/i18n';
import { FEE_ITEMS, SETTLEMENT_COLUMNS, formatFee, hasFeeData, settlementRowKey } from '@/lib/patient-fee';
import { parsePatientInsuranceFeeResp } from '@/lib/patient-insurance-fee-payload';
import { parsePatientFeeResp } from '@/lib/patient-fee-payload';

/**
 * Phí bệnh nhân / phí BHYT (dot-160): nhập số nhập viện (zyh) → BFF
 * /api/emr/home?action=fee|insurance-fee → EMR.API
 * GetPatientFeeDetail/GetPatientInsuranceFee (domain EMR/Sett gốc).
 * Chỉ đọc; demo trống hiện trống thật, lỗi hiện nguyên văn backend.
 */

function text(v: unknown): string {
  // dot-2049: String(v) thô từng hiện '[object Object]'/'true'/
  // 'Infinity'/chuỗi đệm ở ô họ tên/thẻ/bệnh án/đối tượng.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

function ZyhSearch({
  initialZyh,
  onApply,
}: {
  initialZyh: string;
  onApply: (zyh: string) => void;
}) {
  const [zyh, setZyh] = useState(initialZyh);
  return (
    <form
      className="mt-4 flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onApply(zyh.trim());
      }}
    >
      <label className="flex flex-col gap-1 text-sm text-slate-700">
        Số nhập viện
        <input className={inputCls} value={zyh} placeholder="Nhập số nhập viện"
          onChange={(e) => setZyh(e.target.value)} />
      </label>
      <button type="submit" className={btnCls}>Xem phí</button>
    </form>
  );
}

function StateText({ loading, error, empty }: { loading: boolean; error?: string; empty?: string }) {
  if (loading) return <p className="mt-4 text-sm text-slate-500">Đang tải dữ liệu thật…</p>;
  if (error) {
    return (
      <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
    );
  }
  if (empty) return <p className="mt-4 text-sm text-slate-500">{empty}</p>;
  return null;
}

export function PatientFeeView({ initialZyh = '' }: { initialZyh?: string }) {
  const [applied, setApplied] = useState(initialZyh);
  const { res, loading } = useBff(
    applied ? `/api/emr/home?action=fee&zyh=${encodeURIComponent(applied)}` : null,
  );
  // dot-2211: fee đủ 30 khoản decimal? (toàn null = rỗng thật);
  // payload lạ -> lỗi tường minh, không nuốt thành rỗng thật giả.
  const parsed = res ? parsePatientFeeResp(res) : null;
  const data = parsed?.ok === true ? parsed.data : null;
  const fee = data?.fee ?? null;
  return (
    <div>
      <ZyhSearch initialZyh={initialZyh} onApply={setApplied} />
      {!applied ? (
        <p className="mt-4 text-sm text-slate-500">Nhập số nhập viện để xem phí chi tiết theo khoản mục.</p>
      ) : (
        <>
          <StateText
            loading={loading}
            error={!loading && parsed && parsed.ok !== true ? parsed.error : undefined}
            empty={!loading && parsed?.ok === true && !hasFeeData(fee)
              ? `Bệnh nhân ${applied} chưa có dữ liệu phí (rỗng thật từ hệ thống gốc).`
              : undefined}
          />
          {fee && hasFeeData(fee) ? (
            <>
              <p className="mt-3 text-xs text-slate-500">
                Nguồn: {data?.source === 'view-fallback'
                  ? 'dữ liệu phí Sett dự phòng (đồng bộ phí lỗi, hệ thống tự dự phòng)'
                  : 'đồng bộ phí từ Sett như trang bìa gốc'}
              </p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[480px] border-collapse text-sm">
                  <caption className="sr-only">Phí điều trị theo khoản mục</caption>
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-600">
                      <th className="px-2 py-2 font-semibold">Khoản mục</th>
                      <th className="px-2 py-2 text-right font-semibold">Số tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FEE_ITEMS.map(({ key, label }) => (
                      <tr key={key} className="border-b border-slate-100">
                        <td className="px-2 py-2 text-slate-800">{label}</td>
                        <td className="px-2 py-2 text-right text-slate-800">{formatFee(fee[key])}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

export function PatientInsuranceFeeView({ initialZyh = '' }: { initialZyh?: string }) {
  const [applied, setApplied] = useState(initialZyh);
  const { res, loading } = useBff(
    applied ? `/api/emr/home?action=insurance-fee&zyh=${encodeURIComponent(applied)}` : null,
  );
  // dot-2209: settlements luôn mảng dòng thật (rỗng thật []); payload
  // lạ -> lỗi tường minh, không nuốt thành "chưa quyết toán" giả.
  const parsed = res ? parsePatientInsuranceFeeResp(res) : null;
  const data = parsed?.ok === true ? parsed.data : null;
  const settlements: Row[] = data?.settlements ?? [];
  const money = new Set(['zje', 'zlfy', 'zffy', 'flzffy', 'jzfy', 'xjzf']);
  return (
    <div>
      <ZyhSearch initialZyh={initialZyh} onApply={setApplied} />
      {!applied ? (
        <p className="mt-4 text-sm text-slate-500">
          Nhập số nhập viện để xem đối tượng BHYT và các lần quyết toán.
        </p>
      ) : (
        <>
          <StateText
            loading={loading}
            error={!loading && parsed && parsed.ok !== true ? parsed.error : undefined}
          />
          {data && !loading ? (
            <>
              <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
                {([
                  ['Họ tên', data.xm], ['Số thẻ/kh', data.kh], ['Số bệnh án', data.blh],
                  ['Đối tượng', data.brxzmc ?? data.brxz],
                ] as [string, unknown][]).map(([label, v]) => (
                  <div key={String(label)} className="rounded-md border border-slate-200 px-3 py-2">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="font-medium text-slate-900">{text(v)}</dd>
                  </div>
                ))}
              </dl>
              {settlements.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Bệnh nhân {applied} chưa có lần quyết toán nào (rỗng thật từ Sett zy_js).
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[860px] border-collapse text-sm">
                    <caption className="sr-only">Quyết toán BHYT</caption>
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-slate-600">
                        {SETTLEMENT_COLUMNS.map((c) => (
                          <th key={c.key} className="px-2 py-2 font-semibold">{c.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {settlements.map((r, i) => (
                        <tr key={settlementRowKey(r, i)} className="border-b border-slate-100">
                          {SETTLEMENT_COLUMNS.map((c) => (
                            <td key={c.key} className="px-2 py-2 text-slate-800">
                              {money.has(c.key)
                                ? formatFee(r[c.key])
                                : formatCellValue(r[c.key], c.key)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
