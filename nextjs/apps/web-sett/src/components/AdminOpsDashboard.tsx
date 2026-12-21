'use client';

import { bffErrorText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { formatCountValue } from '@/lib/booking-esb';
import { formatCountVi, formatDateTimeVi, formatTextValue, formatVND } from '@/lib/money';
import type { InHosRow, OpdRow } from '@/lib/ops-dashboard';
import {
  buildAdminKpis,
  buildDeptWidgets,
  longestWaitingPatient,
  sharedAreas,
  type AreaRow,
  type DeptRow,
  type RegRecordFeeRow,
  type RelationRow,
} from '@/lib/admin-ops-dashboard';
import { deptLabel, parseSettDateTime } from '@/lib/ops-dashboard';

/**
 * Dashboard vận hành góc quản trị — tính năng #77 (nghiên cứu đợt 8 §#77),
 * vòng dot-79: mở rộng dashboard #11 (`OpsDashboard`, giữ nguyên) bằng 3 lớp
 * — KPI tổng (mỗi KPI có "so với cái gì"), widget theo khoa, việc cần chú ý.
 * Chỉ đọc, không nút ghi, không nút giả.
 *
 * Nguồn: 8 BFF đã wire/mới — registration + in-hos-patients + reg-record
 * (kh=10000, thẻ demo) + drug-usage + drug-formulations + danh-muc/khoa +
 * danh-muc/khu-benh + danh-muc/khu-theo-khoa. Tải độc lập với phần #11
 * (không sửa logic `OpsDashboard`), có nút "Cập nhật ngay" riêng.
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện, không giấu): demo chỉ có 1 ca chờ
 * khám + 1 BN nội trú (đã xuất viện) + 0 đơn hàng nên dashboard demo gần
 * như toàn số 0/1 — giá trị chỉ hiện ở bệnh viện thật. 50 ₫ là tổng phí
 * LỊCH SỬ của thẻ demo kh=10000 (4 lần khám), KHÔNG phải doanh thu hôm nay.
 * KPI 0 = 0 dòng dữ liệu thật, không phải lỗi. Không % lấp đầy (không tổng
 * số giường), không doanh thu ngày, không công nợ, không dự báo.
 * Thuốc sắp hết hạn: CHƯA CÓ DỮ LIỆU (#82 chưa làm) — panel ghi rõ.
 */

type SourceKey =
  | 'registration'
  | 'in-hos-patients'
  | 'reg-record'
  | 'drug-usage'
  | 'drug-formulations'
  | 'khoa'
  | 'khu-benh'
  | 'khu-theo-khoa';

interface LoadedData {
  opdRows: OpdRow[] | null;
  inHosRows: InHosRow[] | null;
  regRecordRows: RegRecordFeeRow[] | null;
  drugUsageCount: number | null;
  drugFormulationCount: number | null;
  departments: DeptRow[] | null;
  areas: AreaRow[] | null;
  relations: RelationRow[] | null;
}

const EMPTY_DATA: LoadedData = {
  opdRows: null,
  inHosRows: null,
  regRecordRows: null,
  drugUsageCount: null,
  drugFormulationCount: null,
  departments: null,
  areas: null,
  relations: null,
};

// dot-1801: data chua tin cay tra unknown; consumer duoi guard
// Array.isArray/bffObjectRows/total nguyen, generic cu chi la type noi doi.
async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  // dot-1754: ok/error unknown đúng runtime, narrowing qua guard/bffErrorText.
  const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; data?: unknown } | null;
  if (!json || typeof json !== 'object' || json?.ok !== true) {
    throw new Error(bffErrorText(json?.error, `máy chủ trả lỗi ở ${url}`));
  }
  return json.data;
}

export function AdminOpsDashboard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<LoadedData>(EMPTY_DATA);
  const [errors, setErrors] = useState<{ source: SourceKey; message: string }[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  // dot-1700: component fetch duy nhất còn thiếu seq — bấm Làm mới đúp
  // trước khi nút kịp disabled (hoặc load đầu chồng refresh) thì bản cũ
  // chậm ghi đè bản mới + tắt loading sớm. Chỉ bản mới nhất được ghi.
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    const next: LoadedData = { ...EMPTY_DATA };
    const nextErrors: { source: SourceKey; message: string }[] = [];
    const calls: [SourceKey, Promise<unknown>][] = [
      ['registration', fetchJson('/api/sett/registration?rows=50&page=1')],
      ['in-hos-patients', fetchJson('/api/sett/in-hos-patients')],
      ['reg-record', fetchJson('/api/sett/reg-record?kh=10000')],
      ['drug-usage', fetchJson('/api/drug-usage?rows=1')],
      ['drug-formulations', fetchJson('/api/drug-formulations?rows=1')],
      ['khoa', fetchJson('/api/danh-muc/khoa')],
      ['khu-benh', fetchJson('/api/danh-muc/khu-benh')],
      ['khu-theo-khoa', fetchJson('/api/danh-muc/khu-theo-khoa')],
    ];
    const settled = await Promise.allSettled(calls.map(([, p]) => p));
    if (seq !== seqRef.current) return;
    settled.forEach((r, i) => {
      const source = calls[i][0];
      if (r.status === 'rejected') {
        nextErrors.push({ source, message: r.reason instanceof Error ? r.reason.message : 'Không tải được' });
        return;
      }
      const v = r.value;
      // dot-1637: envelope ok nhưng data:null/số/chuỗi — (v).list/.total
      // crash trong forEach làm load() kẹt loading, không nguồn nào hiện.
      // Chỉ object thường mới đọc list/total, còn lại lỗi dạng dữ liệu.
      const obj = bffObject(v); // dot-1754: narrowing dùng chung, list/total unknown
      switch (source) {
        case 'registration':
          next.opdRows = Array.isArray(obj?.list) ? bffObjectRows<OpdRow>(obj.list) : null;
          if (next.opdRows === null) nextErrors.push({ source, message: 'Máy chủ trả dữ liệu không đúng dạng' });
          break;
        case 'in-hos-patients':
          next.inHosRows = Array.isArray(v) ? bffObjectRows<InHosRow>(v) : null;
          if (next.inHosRows === null) nextErrors.push({ source, message: 'Máy chủ trả dữ liệu không đúng dạng' });
          break;
        case 'reg-record':
          next.regRecordRows = Array.isArray(v) ? bffObjectRows<RegRecordFeeRow>(v) : null;
          if (next.regRecordRows === null) nextErrors.push({ source, message: 'Máy chủ trả dữ liệu không đúng dạng' });
          break;
        case 'drug-usage':
          next.drugUsageCount = typeof obj?.total === 'number' &&
            Number.isInteger(obj.total) &&
            obj.total >= 0
            ? obj.total
            : null;
          if (next.drugUsageCount === null) nextErrors.push({ source, message: 'Máy chủ trả dữ liệu không đúng dạng' });
          break;
        case 'drug-formulations':
          next.drugFormulationCount = typeof obj?.total === 'number' &&
            Number.isInteger(obj.total) &&
            obj.total >= 0
            ? obj.total
            : null;
          if (next.drugFormulationCount === null) nextErrors.push({ source, message: 'Máy chủ trả dữ liệu không đúng dạng' });
          break;
        case 'khoa':
          next.departments = Array.isArray(v) ? bffObjectRows<DeptRow>(v) : null;
          if (next.departments === null) nextErrors.push({ source, message: 'Máy chủ trả dữ liệu không đúng dạng' });
          break;
        case 'khu-benh':
          next.areas = Array.isArray(v) ? bffObjectRows<AreaRow>(v) : null;
          if (next.areas === null) nextErrors.push({ source, message: 'Máy chủ trả dữ liệu không đúng dạng' });
          break;
        case 'khu-theo-khoa':
          next.relations = Array.isArray(v) ? bffObjectRows<RelationRow>(v) : null;
          if (next.relations === null) nextErrors.push({ source, message: 'Máy chủ trả dữ liệu không đúng dạng' });
          break;
      }
    });
    setData(next);
    setErrors(nextErrors);
    // dot-1747: "Cập nhật lần cuối" chỉ đóng dấu khi đủ mọi nguồn tải
    // được; lỗi một phần/toàn bộ thì giữ mốc lần đủ gần nhất, không ghi
    // giờ mới như thể góc quản trị vừa cập nhật xong.
    if (nextErrors.length === 0) setLastUpdated(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const kpis = useMemo(() => {
    if (
      data.opdRows === null ||
      data.inHosRows === null ||
      data.regRecordRows === null ||
      data.drugUsageCount === null ||
      data.drugFormulationCount === null ||
      data.departments === null
    ) {
      return null;
    }
    return buildAdminKpis({
      opdRows: data.opdRows,
      inHosRows: data.inHosRows,
      regRecordRows: data.regRecordRows,
      drugUsageCount: data.drugUsageCount,
      drugFormulationCount: data.drugFormulationCount,
      departments: data.departments,
    });
  }, [data]);

  const widgets = useMemo(() => {
    if (
      data.opdRows === null ||
      data.inHosRows === null ||
      data.departments === null ||
      data.areas === null ||
      data.relations === null
    ) {
      return null;
    }
    return buildDeptWidgets({
      opdRows: data.opdRows,
      inHosRows: data.inHosRows,
      departments: data.departments,
      areas: data.areas,
      relations: data.relations,
    });
  }, [data]);

  const shared = useMemo(() => {
    if (data.areas === null || data.relations === null || data.departments === null) return [];
    return sharedAreas({ areas: data.areas, relations: data.relations, departments: data.departments });
  }, [data]);

  const longest = useMemo(() => (data.opdRows ? longestWaitingPatient(data.opdRows) : null), [data.opdRows]);
  const longestDays = useMemo(() => {
    if (!longest) return null;
    const ms = parseSettDateTime(longest.ghsj);
    if (ms === null) return null;
    return Math.max(0, Math.floor((Date.now() - ms) / 86_400_000));
  }, [longest]);

  const allLoaded = kpis !== null && widgets !== null;

  return (
    <section
      aria-label="Bảng điều khiển vận hành góc quản trị"
      data-testid="admin-ops-dashboard"
      className="mt-8 rounded-md border border-slate-200 bg-white p-4"
    >
      <h2 className="text-lg font-semibold text-slate-900">Góc quản trị — KPI tổng + theo khoa + việc cần chú ý</h2>
      <p className="mt-1 text-sm text-slate-600">
        Mở rộng bảng điều khiển vận hành sang góc nhìn quản trị (tính năng): hàng KPI tổng, widget theo khoa, danh
        sách việc cần chú ý. Chỉ xem, không ghi. Số liệu mẫu ít (1 ca chờ + 1 BN nội trú + 0 đơn hàng) nên bảng điều khiển
        mẫu gần như toàn số 0/1 — giá trị chỉ hiện ở bệnh viện thật.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <AppButton type="button" disabled={loading} onClick={() => void load()}>
          {loading ? 'Đang cập nhật…' : 'Cập nhật ngay (góc quản trị)'}
        </AppButton>
        <p className="text-sm text-slate-600">
          {lastUpdated ? `Cập nhật lần cuối: ${lastUpdated.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}.` : ''}
        </p>
      </div>

      {loading && !allLoaded ? (
        <p role="status" className="mt-4 text-sm text-slate-600">
          Đang tải dữ liệu góc quản trị…
        </p>
      ) : null}

      {errors.length > 0 ? (
        <div data-testid="admin-ops-error" className="mt-4 rounded-md border border-red-300 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Chưa tải được một phần dữ liệu góc quản trị</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
            {errors.map((e) => (
              <li key={e.source}>
                {e.source}: {e.message}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-sm text-slate-600">
            Các số đã tải vẫn hiển thị đúng; số chưa tải được ghi “Chưa tải được”, không đoán. Bấm “Cập nhật ngay (góc
            quản trị)” để thử lại.
          </p>
        </div>
      ) : null}

      {/* 1. Hàng KPI tổng — mỗi KPI đều có "so với cái gì" */}
      <section aria-label="KPI tổng góc quản trị" className="mt-6">
        <h3 className="font-semibold text-slate-900">KPI tổng</h3>
        {kpis ? (
          <div className="mt-2 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <KpiCard
              testId="admin-kpi-waiting"
              label="Ca chờ khám"
              value={formatCountVi(kpis.waiting)}
              compare={`So với ${formatCountVi(kpis.inHosTotal)} BN nội trú trong dữ liệu (chờ : nội trú = ${kpis.waiting}:${kpis.inHosTotal}).`}
            />
            <KpiCard
              testId="admin-kpi-inhos"
              label="BN nội trú"
              value={formatCountVi(kpis.inHosTotal)}
              compare={`Trong đó ${formatCountVi(kpis.currentlyIn)} đang nằm / ${formatCountVi(kpis.discharged)} đã ra viện.`}
            />
            <KpiCard
              testId="admin-kpi-reg-history"
              label="Lần khám ngoại trú lịch sử (thẻ mẫu kh=10000)"
              value={`${formatCountVi(kpis.regVisits)} lần`}
              compare={`Tổng phí lịch sử ${formatVND(kpis.regTotalFee)} — KHÔNG phải doanh thu hôm nay.`}
            />
            <KpiCard
              testId="admin-kpi-drugs"
              label="Thuốc (danh mục)"
              value={`${formatCountVi(kpis.drugUsageCount)} / ${formatCountVi(kpis.drugFormulationCount)}`}
              compare={`${formatCountVi(kpis.drugUsageCount)} cách dùng so với ${formatCountVi(kpis.drugFormulationCount)} dạng bào chế (2 danh mục thuốc thật).`}
            />
            <KpiCard
              testId="admin-kpi-depts"
              label="Khoa / phòng đang hoạt động"
              value={formatCountVi(kpis.deptCount)}
              compare={`${formatCountVi(kpis.deptCount)} khoa đang dùng trong danh sách khoa thật (so với 0 ca ở hầu hết các khoa — xem bảng bên dưới).`}
            />
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-600">
            Chưa tải đủ dữ liệu để tính KPI tổng — xem lỗi bên trên, bấm “Cập nhật ngay (góc quản trị)” để thử lại.
          </p>
        )}
      </section>

      {/* 2. Tiện ích theo khoa */}
      <section aria-label="Tiện ích theo khoa" className="mt-6">
        <h3 className="font-semibold text-slate-900">Theo khoa</h3>
        <p className="mt-1 text-sm text-slate-600">
          Mỗi khoa đúng 3 số: chờ khám / đang nằm / đã ra viện. % lấp đầy LOẠI — không có tổng số giường nên không
          tính được (xem blocked bed-occupancy-pct). Chỉ hiện widget cho khoa có ≥1 số khác 0; các khoa còn lại gom
          vào 1 dòng tóm tắt bên dưới.
        </p>
        {widgets ? (
          widgets.widgets.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">
              Không khoa nào có số liệu — kết quả đúng, không phải lỗi (0 dòng dữ liệu thật).
            </p>
          ) : (
            <div className="mt-2 grid gap-4 md:grid-cols-2">
              {widgets.widgets.map((w) => (
                <div
                  key={w.code}
                  data-testid={`admin-dept-widget-${w.code}`}
                  className="min-w-0 rounded-md border border-slate-200 p-4"
                >
                  <h4 className="min-w-0 break-words font-semibold text-slate-900">
                    {w.name} <span className="font-normal text-slate-500">({w.code})</span>
                  </h4>
                  <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <dt className="text-xs text-slate-500">Chờ khám</dt>
                      <dd className="text-2xl font-bold text-slate-900">{w.waiting}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Đang nằm</dt>
                      <dd className="text-2xl font-bold text-slate-900">{w.currentlyIn}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Đã ra viện</dt>
                      <dd className="text-2xl font-bold text-slate-900">{w.discharged}</dd>
                    </div>
                  </dl>
                  {w.sharedArea ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Khu của BN nội trú ở khoa này gắn với nhiều khoa — BN hiện ở cả các widget khoa chung khu;
                      KPI tổng vẫn đếm 1 BN.
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )
        ) : (
          <p className="mt-2 text-sm text-slate-600">
            Chưa tải đủ dữ liệu để vẽ widget theo khoa — xem lỗi bên trên.
          </p>
        )}
        {widgets ? (
          <div data-testid="admin-dept-summary" className="mt-3 text-sm text-slate-600">
            <p>
              {widgets.zeroDeptCount} khoa còn lại: 0 ca chờ, 0 nội trú, 0 ra viện (0 dòng dữ liệu thật)
              {widgets.zeroDeptNames.length > 0 ? ` — ${widgets.zeroDeptNames.join(', ')}.` : '.'}
            </p>
            {widgets.unassignedWaiting > 0 ? (
              <p className="mt-1">
                {widgets.unassignedWaiting} ca chờ khám chưa gán được khoa (tên khoa không khớp danh mục: {widgets.unassignedWaitingLabels.join(', ')}).
              </p>
            ) : null}
            {widgets.unassignedInHos > 0 ? (
              <p className="mt-1">
                {widgets.unassignedInHos} BN nội trú chưa gán được khoa (khu không khớp danh mục khu/quan hệ khoa–khu).
              </p>
            ) : null}
            {shared.map((s) => (
              <p key={s.areaName} className="mt-1">
                Khu “{s.areaName}” gắn với {s.deptNames.length} khoa ({s.deptNames.join(' + ')}) nên BN nội trú ở khu
                này hiện ở cả {s.deptNames.length} widget khoa — KPI tổng vẫn đếm 1 BN.
              </p>
            ))}
          </div>
        ) : null}
      </section>

      {/* 3. Việc cần chú ý */}
      <section aria-label="Việc cần chú ý" className="mt-6">
        <h3 className="font-semibold text-slate-900">Việc cần chú ý</h3>
        <div className="mt-2 grid gap-4 md:grid-cols-2">
          <div data-testid="admin-longest-waiting" className="min-w-0 rounded-md border border-slate-200 p-4">
            <h4 className="font-semibold text-slate-900">BN chờ lâu nhất</h4>
            {longest ? (
              <>
                <p className="mt-1 min-w-0 break-words text-sm text-slate-700">
                  {formatTextValue(longest.brxm)} · Số khám bệnh {formatTextValue(longest.mzh)} · {deptLabel(longest.ksmc)} · Số
                  thứ tự {formatCountValue(longest.queno)} · Đăng ký {formatDateTimeVi(longest.ghsj)}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Dữ liệu mẫu từ 2024 — ca này trên giấy tờ đã chờ{' '}
                  {longestDays !== null ? `${longestDays} ngày` : 'rất lâu'} vì dữ liệu mẫu không có ca mới, không phải ca
                  thật đang chờ ở quầy.
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-600">
                Không có ca chờ khám nào trong dữ liệu — kết quả đúng, không phải lỗi.
              </p>
            )}
          </div>
          <div data-testid="admin-drug-expiry" className="min-w-0 rounded-md border border-amber-300 bg-amber-50 p-4">
            <h4 className="font-semibold text-slate-900">Thuốc sắp hết hạn</h4>
            <p className="mt-1 text-sm text-slate-700">
              Chưa có dữ liệu — tính năng chưa làm: không có điểm cuối nào đọc hạn dùng thuốc nên không hiện danh
              sách giả.
            </p>
          </div>
        </div>
      </section>

      {/* Giới hạn thật của góc quản trị */}
      <section
        aria-label="Giới hạn thật của góc quản trị"
        data-testid="admin-ops-limits"
        className="mt-6 rounded-md border border-amber-300 bg-amber-50 p-4"
      >
        <h3 className="text-base font-semibold text-slate-900">Giới hạn thật — góc quản trị không có gì sau đây</h3>
        <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">
          <li>
            Không có doanh thu ngày / công nợ — InHosBillUnpaid mẫu 0 dòng, OrderQuery mẫu 0 đơn (KPI tiền LOẠI).
          </li>
          <li>
            Không có % lấp đầy giường — không điểm cuối nào trả tổng số giường / trạng thái giường (blocked
            bed-occupancy-pct).
          </li>
          <li>Không có dự báo số bệnh nhân đang nằm, không có thời gian chờ trung bình (dữ liệu mẫu chỉ 1 ca từ 2024 — mọi số trung bình đều vô nghĩa).</li>
          <li>
            Tổng phí 50 ₫ là tổng phí LỊCH SỬ của 4 lần khám gắn với thẻ mẫu kh=10000, không phải doanh thu hôm nay
            hay tổng phí của ca đang chờ.
          </li>
          <li>KPI 0 trên trang này = 0 dòng dữ liệu thật, không phải lỗi hiển thị.</li>
        </ul>
      </section>
    </section>
  );
}

function KpiCard({
  testId,
  label,
  value,
  compare,
}: {
  testId: string;
  label: string;
  value: string;
  compare: string;
}) {
  return (
    <div data-testid={testId} className="min-w-0 rounded-md border border-slate-200 p-4">
      <p className="min-w-0 break-words text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 min-w-0 break-words text-sm font-semibold text-slate-800">{label}</p>
      <p className="mt-1 min-w-0 break-words text-xs text-slate-600">{compare}</p>
    </div>
  );
}
