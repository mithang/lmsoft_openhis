'use client';

/**
 * Bảng lượt khám dùng chung PatientSearch/EncounterSearch (dot-2038).
 * Trước đây cả hai chỉ hiện "Đã tải dữ liệu." dù BFF đã trả dòng thật
 * (cố định page 1/rows 20) — lượt khám thứ 21+ không xem được, dòng
 * đã tải cũng không hiện. Nay hiện cột PatientVisitInfoVO gốc
 * (xm/kh/mzzyh/ksmc/sj/jzlxmc/jsztmc; nhánh mzh lùi mzh/ghsj) +
 * chuyển trang; dot-2203 kiểm fail-closed payload Invoke
 * {rows,total,page,records} / sentinel {ok:true} nhánh mzh
 * (lib/patient-visit.ts) — lệch spec báo lỗi, không rỗng/dòng giả.
 */
import { displayText, firstNonBlank } from '@/lib/text-normalize';
import {
  PATIENT_VISIT_PAGE_SIZE,
  patientVisitHasNext,
  patientVisitListState,
  patientVisitSingleRows,
  patientVisitTimeText,
} from '@/lib/patient-visit';

export function PatientVisitResults({
  data,
  page,
  loading,
  paged,
  onPage,
  testIdPrefix,
}: {
  data: unknown;
  page: number;
  loading: boolean;
  /** false ở nhánh tra đúng 1 số khám (mzh) — không phân trang. */
  paged: boolean;
  onPage: (page: number) => void;
  testIdPrefix: string;
}) {
  const list = paged ? patientVisitListState(data, page) : null;
  const rows = paged ? list?.rows : (patientVisitSingleRows(data) ?? undefined);
  if (!rows) {
    return (
      <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
        Máy chủ trả dữ liệu lượt khám không đúng định dạng.
      </p>
    );
  }
  if (rows.length === 0) {
    return (
      <div>
        <p className="text-sm text-slate-600">
          {page > 1
            ? 'Trang này không có lượt khám nào.'
            : 'Không có lượt khám nào khớp điều kiện tra cứu.'}
        </p>
        {paged && page > 1 ? (
          <button
            type="button"
            data-testid={`${testIdPrefix}-prev`}
            disabled={loading}
            onClick={() => onPage(page - 1)}
            className="mt-2 min-h-[44px] rounded-md border border-slate-300 px-3 text-sm disabled:opacity-50"
          >
            Trang trước
          </button>
        ) : null}
      </div>
    );
  }
  const hasNext = !!list && patientVisitHasNext(list.records, page);
  return (
    <div>
      <p className="text-sm text-slate-600">
        {paged
          ? `Trang ${page}/${list?.total ?? 0} · ${rows.length} lượt khám (tổng ${list?.records ?? 0}, tối đa ${PATIENT_VISIT_PAGE_SIZE} dòng/trang).`
          : `${rows.length} lượt khám.`}
      </p>
      <div className="mt-2 overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-600">
              <th className="px-3 py-2 font-medium">Họ tên</th>
              <th className="px-3 py-2 font-medium">Mã thẻ</th>
              <th className="px-3 py-2 font-medium">Số khám / nội trú</th>
              <th className="px-3 py-2 font-medium">Khoa</th>
              <th className="px-3 py-2 font-medium">Thời gian</th>
              <th className="px-3 py-2 font-medium">Loại</th>
              <th className="px-3 py-2 font-medium">Quyết toán</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={`${firstNonBlank(row.jzId, row.mzzyh, row.mzh, row.kh)}-${i}`} className="border-b border-slate-100">
                <td className="px-3 py-2">{displayText(row.xm)}</td>
                <td className="px-3 py-2">{displayText(row.kh)}</td>
                <td className="px-3 py-2">{displayText(firstNonBlank(row.mzzyh, row.mzh, row.zyh))}</td>
                <td className="px-3 py-2">{displayText(firstNonBlank(row.ksmc, row.ghksmc))}</td>
                <td className="px-3 py-2">{patientVisitTimeText(row)}</td>
                <td className="px-3 py-2">{displayText(row.jzlxmc)}</td>
                <td className="px-3 py-2">{displayText(row.jsztmc)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {paged && (page > 1 || hasNext) ? (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            data-testid={`${testIdPrefix}-prev`}
            disabled={loading || page <= 1}
            onClick={() => onPage(page - 1)}
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm disabled:opacity-50"
          >
            Trang trước
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-next`}
            disabled={loading || !hasNext}
            onClick={() => onPage(page + 1)}
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm disabled:opacity-50"
          >
            Trang sau
          </button>
        </div>
      ) : null}
    </div>
  );
}
