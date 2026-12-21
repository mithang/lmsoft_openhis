'use client';
import { bffErrorText, bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { friendlyErrorMessage } from '@his-next/i18n';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { CsvExportButton } from './CsvExportButton';
import {
  buildCsvDocument,
  csvFileName,
  opsDashboardToSections,
  paymentObjectGroupsToSection,
} from '@/lib/csv-export';
import { formatCountValue } from '@/lib/booking-esb';
import { formatDateTimeVi, formatTextValue, formatVND } from '@/lib/money';
import {
  formatSnapshotTimeVi,
  isOpsSnapshotData,
  loadOfflineSnapshot,
  OPS_SNAPSHOT_KEY,
  saveOfflineSnapshot,
} from '@/lib/offline-snapshot';
import {
  groupByPaymentObject,
  regRecordCallsForMzhs,
  type PaymentObjectGroup,
  type PaymentObjectRegRecordRow,
} from '@/lib/payment-object-groups';
import { LatestNotices } from './LatestNotices';
import {
  deptLabel,
  doctorLabel,
  isDischarged,
  summarizeInHos,
  summarizeOpd,
  wardLabel,
  type CountGroup,
  type InHosRow,
  type OpdRow,
} from '@/lib/ops-dashboard';

const AUTO_REFRESH_MS = 60_000;

/**
 * Dashboard vận hành / Command Center snapshot — tính năng #11 (nghiên cứu
 * 2026-12-12 §3 #11). Pattern: Epic Capacity Command Center, EloERP Command
 * Center (OPD Today + số đang chờ, Ward Occupancy từng khoa, Today by
 * Department, Live Queue, Headline KPI length of stay) — chỉ học
 * pattern/flow, không copy thiết kế.
 *
 * Chỉ đọc, không nút ghi, không nút giả: 2 BFF ĐÃ WIRE (Sett.API 7002,
 * không cần JWT) — registration (OutPatientRegistrationQuery, không lọc)
 * + in-hos-patients (InHosPatientQuery, không lọc). Tự cập nhật 60 giây
 * + nút "Cập nhật ngay" (đọc lại thật) + chế độ treo tường (số lớn, tối
 * giản, tự cập nhật, không cần tương tác — bật/tắt bằng nút thật).
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện, không giấu): demo chỉ có 1 ca chờ
 * khám + 1 BN nội trú (đã xuất viện) nên mọi số trên trang đều nhỏ — hiển
 * thị đúng số thật, không phóng đại. Không % lấp đầy/giường trống (không
 * endpoint giường trống), không doanh thu, không dự báo. Giá trị thô
 * Sett.API giữ nguyên (vd mjzbzValue, xm còn chữ Trung), không tự dịch.
 */
export function OpsDashboard() {
  const [loading, setLoading] = useState(true);
  const [opdRows, setOpdRows] = useState<OpdRow[] | null>(null);
  const [inHosRows, setInHosRows] = useState<InHosRow[] | null>(null);
  const [opdError, setOpdError] = useState<string | null>(null);
  const [inHosError, setInHosError] = useState<string | null>(null);
  const [inHosNote, setInHosNote] = useState<string | null>(null);
  // #36 — phí khám theo đối tượng: reg-record theo từng mzh (pha 2, tối đa 50 mzh).
  const [feeGroups, setFeeGroups] = useState<PaymentObjectGroup[] | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const [feeError, setFeeError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [wallMode, setWallMode] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const seqRef = useRef(0); // dot-1664: interval 60s chồng load/pha phí chậm, bản cũ không ghi đè
  // Snapshot offline #30: giờ lưu snapshot đang hiển thị (null = dữ liệu tươi).
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [showingSnapshot, setShowingSnapshot] = useState(false);

  /**
   * Khôi phục snapshot dashboard đã lưu (dữ liệu công khai: ca chờ khám + BN
   * nội trú + phí khám theo đối tượng của ca đang chờ). Trả true khi có snapshot.
   */
  const restoreSnapshot = useCallback((): boolean => {
    const snap = loadOfflineSnapshot(OPS_SNAPSHOT_KEY, isOpsSnapshotData);
    if (!snap) return false;
    setOpdRows(snap.data.opdRows);
    setInHosRows(snap.data.inHosRows);
    setFeeGroups(snap.data.feeGroups);
    setSnapshotAt(snap.savedAt);
    setShowingSnapshot(true);
    setOpdError(null);
    setInHosError(null);
    setFeeError(null);
    setInHosNote(null);
    return true;
  }, []);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    // dot-1675 (verify dot-1664 CONDITIONAL): load cũ đang pha phí mà
    // load mới nhất lỗi pha 1/mất mạng thì finally bản cũ bị seq guard,
    // feeLoading kẹt true tới chu kỳ thành công kế tiếp. Reset ngay đầu
    // load mới nhất (pha phí của nó tự bật lại) + outer finally bên dưới.
    setFeeLoading(false);
    setOpdError(null);
    setInHosError(null);
    setFeeError(null);
    try {
      const [regRes, inhRes] = await Promise.all([
        fetch('/api/sett/registration?rows=50&page=1'),
        fetch('/api/sett/in-hos-patients'),
      ]);
      // dot-1943: parse ca hai envelope roi moi seq-check + setState.
      // Truoc day check seq TRUOC await regRes.json() roi setOpdRows/
      // setOpdError/setFeeGroups ngay, khong recheck — load moi (interval
      // 60s/manual) bat dau trong luc parse json thi ban cu van ghi de
      // opd/error cua ban moi, chi dung o check sau inhJson. Anh em
      // (CashierDesk/DeptWaiting/DrugUsage) deu check SAU await json.
      // dot-1778: envelope unknown + guard/bffObjectRows, không cast thẳng.
      const regJson = (await regRes.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        data?: unknown; // dot-1801: qua bffObject duoi
      } | null;
      const inhJson = (await inhRes.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        note?: unknown;
        data?: unknown;
      } | null;
      if (seq !== seqRef.current) return;
      let loadedOpd: OpdRow[] | null = null;
      const regData = bffObject(regJson?.data);
      if (!regJson || typeof regJson !== 'object' || regJson.ok !== true || !regData || !Array.isArray(regData.list)) {
        setOpdRows(null);
        setOpdError(bffErrorText(regJson?.error, 'Không tải được danh sách chờ khám'));
        setFeeGroups(null);
      } else {
        loadedOpd = bffObjectRows<OpdRow>(regData.list);
        setOpdRows(loadedOpd);
      }
      let loadedInh: InHosRow[] | null = null;
      if (!inhJson || typeof inhJson !== 'object' || inhJson.ok !== true || !Array.isArray(inhJson.data)) {
        setInHosRows(null);
        setInHosError(bffErrorText(inhJson?.error, 'Không tải được danh sách nội trú'));
      } else {
        loadedInh = bffObjectRows<InHosRow>(inhJson.data);
        setInHosRows(loadedInh);
        setInHosNote(bffNoteText(inhJson?.note));
      }
      // dot-1747: pha 1 đã có câu trả lời từ máy chủ (tươi một phần hoặc
      // lỗi cả hai) thì dữ liệu snapshot cũ không còn đang hiện nữa —
      // tắt banner ngoại tuyến, không treo cạnh panel lỗi/dữ liệu tươi.
      // Snapshot chỉ quay lại ở nhánh catch mất mạng (restoreSnapshot).
      setShowingSnapshot(false);
      setSnapshotAt(null);
      // dot-1747: "Cập nhật lần cuối" chỉ đóng dấu khi cả hai nguồn chính
      // tải tươi đủ; lỗi một phần/cả hai thì giữ mốc lần đủ gần nhất,
      // không ghi giờ mới như thể dashboard vừa cập nhật xong.
      if (loadedOpd && loadedInh) setLastUpdated(new Date());
      // #36 — pha 2: reg-record theo từng mzh của các ca đang chờ (tái dùng
      // chu kỳ refresh 60s của dashboard, không timer riêng).
      let loadedFees: PaymentObjectGroup[] | null = null;
      if (loadedOpd) {
        setFeeLoading(true);
        try {
          const calls = regRecordCallsForMzhs(loadedOpd.map((r) => (typeof r.mzh === 'string' ? r.mzh : '')));
          const allRecords: PaymentObjectRegRecordRow[] = [];
          for (const call of calls) {
            // dot-1943: ban cu dung fan-out ngay khi co load moi, khong
            // goi tiep toi 50 reg-record roi moi bi seq-check sau vong.
            if (seq !== seqRef.current) return;
            const res = await fetch(call.url);
            const json = (await res.json().catch(() => null)) as {
              ok?: unknown;
              error?: unknown;
              data?: unknown;
            } | null;
            if (!json || typeof json !== 'object' || json?.ok !== true || !Array.isArray(json.data)) {
              throw new Error(bffErrorText(json?.error, 'Không tải được hồ sơ đăng ký'));
            }
            allRecords.push(...bffObjectRows<PaymentObjectRegRecordRow>(json.data));
          }
          if (seq !== seqRef.current) return;
          loadedFees = groupByPaymentObject(loadedOpd, allRecords);
          setFeeGroups(loadedFees);
        } catch (e) {
          if (seq !== seqRef.current) return;
          setFeeGroups(null);
          setFeeError(friendlyErrorMessage(e, 'Không tải được phí khám theo đối tượng'));
        } finally {
          if (seq === seqRef.current) setFeeLoading(false);
        }
      }
      // Snapshot offline #30: chỉ lưu khi cả 2 BFF chính đều tải tươi thành
      // công (đủ dữ liệu vẽ dashboard); phí #36 kèm theo nếu đã tải xong.
      if (loadedOpd && loadedInh) {
        saveOfflineSnapshot(OPS_SNAPSHOT_KEY, {
          opdRows: loadedOpd,
          inHosRows: loadedInh,
          feeGroups: loadedFees,
        });
        setSnapshotAt(null);
        setShowingSnapshot(false);
      }
    } catch {
      if (seq !== seqRef.current) return;
      // Mất mạng / không tới được BFF: hiện snapshot đã tải gần nhất (kèm giờ).
      if (!restoreSnapshot()) {
        // dot-1747: không khôi phục được snapshot thì banner cũ tắt theo.
        setShowingSnapshot(false);
        setSnapshotAt(null);
        setOpdRows(null);
        setInHosRows(null);
        setFeeGroups(null);
        setOpdError('Không kết nối được máy chủ, vui lòng thử lại');
        setInHosError('Không kết nối được máy chủ, vui lòng thử lại');
        setFeeError('Không kết nối được máy chủ, vui lòng thử lại');
      }
    } finally {
      if (seq === seqRef.current) {
        setLoading(false);
        setFeeLoading(false); // dot-1675: load mới nhất lỗi pha 1/catch không kẹt spinner phí
      }
    }
  }, [restoreSnapshot]);

  useEffect(() => {
    void load();
    timerRef.current = setInterval(() => void load(), AUTO_REFRESH_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [load]);

  const opd = opdRows ? summarizeOpd(opdRows) : null;
  const inh = inHosRows ? summarizeInHos(inHosRows) : null;
  const kpiNumber = wallMode ? 'text-6xl' : 'text-4xl';

  return (
    <div className="mt-4" data-testid="ops-dashboard">
      <div className="flex flex-wrap items-center gap-2">
        <AppButton type="button" disabled={loading} onClick={() => void load()}>
          {loading ? 'Đang cập nhật…' : 'Cập nhật ngay'}
        </AppButton>
        <button
          type="button"
          aria-pressed={wallMode}
          data-testid="ops-dashboard-wall-toggle"
          onClick={() => setWallMode((v) => !v)}
          className="inline-flex min-h-[44px] items-center rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800"
        >
          {wallMode ? 'Tắt chế độ treo tường' : 'Bật chế độ treo tường'}
        </button>
        <p className="text-sm text-slate-600">
          Tự động cập nhật mỗi 60 giây.
          {lastUpdated ? ` Cập nhật lần cuối: ${lastUpdated.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}.` : ''}
        </p>
      </div>

      {/* Snapshot offline #30: mất mạng thì hiện dữ liệu đã tải gần nhất, KÈM RÕ GIỜ — không bao giờ hiện dữ liệu cũ mà không ghi giờ. */}
      {showingSnapshot && snapshotAt ? (
        <div
          data-testid="ops-offline-banner"
          role="status"
          className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4"
        >
          <p className="font-semibold text-amber-900">
            Bạn đang ngoại tuyến — hiển thị dữ liệu đã tải trước đó
          </p>
          <p className="mt-1 text-sm text-amber-800">
            Dữ liệu lúc {formatSnapshotTimeVi(snapshotAt)}, chưa cập nhật — kiểm tra lại khi có mạng.
          </p>
          <p className="mt-1 text-sm text-amber-800">
            Chỉ số ca chờ khám + BN nội trú công khai mới được lưu — không lưu dữ liệu tra cứu cá nhân.
            Bấm “Cập nhật ngay” để thử tải lại khi có mạng.
          </p>
        </div>
      ) : null}

      {/* Xuất CSV — tính năng #28: danh sách ca chờ khám + BN nội trú + nhóm #36 đang hiển thị. */}
      <CsvExportButton
        csv={buildCsvDocument({
          source: 'Bảng điều khiển vận hành',
          sections: [
            ...opsDashboardToSections(opdRows ?? [], inHosRows ?? []),
            paymentObjectGroupsToSection(feeGroups ?? []),
          ],
        })}
        fileName={csvFileName('dashboard-van-hanh')}
        hasData={(opdRows?.length ?? 0) + (inHosRows?.length ?? 0) + (feeGroups?.length ?? 0) > 0}
        loading={loading || feeLoading}
        error={opdError !== null || inHosError !== null || feeError !== null}
      />

      {wallMode ? (
        <p className="mt-2 text-sm font-semibold text-slate-800">
          Chế độ treo tường đang bật — số lớn, tối giản, tự cập nhật, không cần tương tác.
        </p>
      ) : null}

      {loading && !opd && !inh ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tải dữ liệu vận hành qua Sett.API…</p> : null}

      {opdError || inHosError ? (
        <div data-testid="ops-dashboard-error" className="mt-4 rounded-md border border-red-300 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Chưa tải được dữ liệu vận hành</p>
          {opdError ? <p className="mt-1 text-sm text-slate-600">Ngoại trú: {opdError}</p> : null}
          {inHosError ? <p className="mt-1 text-sm text-slate-600">Nội trú: {inHosError}</p> : null}
          <p className="mt-1 text-sm text-slate-600">
            Kiểm tra Sett.API 7002 đang chạy rồi bấm “Cập nhật ngay” để thử lại.
          </p>
        </div>
      ) : null}

      {opd && inh ? (
        <div className={wallMode ? 'mt-6' : 'mt-4'}>
          {/* Headline KPI */}
          <section aria-label="Chỉ số vận hành chính" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Kpi label="Ca đang chờ khám (ngoại trú)" value={opd.total} big={kpiNumber} />
            <Kpi label="BN đang nằm (nội trú)" value={inh.currentlyIn} big={kpiNumber} />
            {/* #49 — ô "BN đã xuất viện" link sang danh sách ra viện #45 để khép luồng. */}
            <Kpi
              label="BN đã xuất viện (trong dữ liệu)"
              value={inh.discharged}
              big={kpiNumber}
              href="/danh-sach-ra-vien"
              hrefLabel="Xem danh sách ra viện →"
            />
            <Kpi
              label="Tổng BN nội trú (trong dữ liệu)"
              value={inh.total}
              big={kpiNumber}
            />
          </section>

          {/* #46 — Thông báo mới nhất (từ trang #32, tối đa 3 tin, không endpoint mới) */}
          <LatestNotices />

          {/* Ngoại trú */}
          <section aria-label="Ngoại trú — đang chờ khám" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-900">Ngoại trú — đang chờ khám</h2>
            {opd.total === 0 ? (
              <p className="mt-1 text-sm text-slate-600">
                Không có ca chờ khám nào trong dữ liệu tra cứu — kết quả đúng, không phải lỗi.
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-slate-600">
                  {opd.total} ca đang chờ khám
                  {opd.earliestGhsj ? ` — giờ đăng ký sớm nhất ${formatDateTimeVi(opd.earliestGhsj)}` : ''}
                  {opd.latestGhsj && opd.latestGhsj !== opd.earliestGhsj
                    ? `, muộn nhất ${formatDateTimeVi(opd.latestGhsj)}`
                    : ''}
                  {opd.earliestGhsj ? '.' : ' (không đọc được giờ đăng ký).'}
                  {opd.unknownTimeCount > 0 ? ` ${opd.unknownTimeCount} ca không đọc được giờ đăng ký nên không xếp vào sớm/muộn.` : ''}
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <GroupTable title="Theo khoa" groups={opd.byDept} />
                  <GroupTable title="Bác sĩ" groups={opd.byDoctor} />
                  <GroupTable title="Trạng thái đăng ký" groups={opd.byStatus} />
                </div>
                {!wallMode && opdRows ? (
                  <ul className="mt-4 flex flex-col gap-2 text-sm text-slate-600">
                    {opdRows.map((r, i) => (
                      <li key={`${formatTextValue(r.mzh)}|${formatTextValue(r.brxm)}|${formatCountValue(r.queno)}|${i}`} className="min-w-0 break-words">
                        {formatTextValue(r.brxm)} · Số khám bệnh {formatTextValue(r.mzh)} · {deptLabel(r.ksmc)}
                        {formatTextValue(r.ysxm) !== '—' ? ` · BS ${formatTextValue(r.ysxm)}` : ` · ${doctorLabel(r.ysxm)}`} · Số thứ tự {formatCountValue(r.queno)} ·{' '}
                        {formatDateTimeVi(r.ghsj)}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            )}
          </section>

          {/* #36 — Chờ khám + phí khám theo đối tượng thanh toán (góc nhìn thu ngân) */}
          <section
            aria-label="Chờ khám và phí khám theo đối tượng thanh toán"
            data-testid="payment-object-groups"
            className="mt-6 rounded-md border border-slate-200 bg-white p-4"
          >
            <h2 className="min-w-0 break-words text-lg font-semibold text-slate-900">
              Chờ khám + phí khám theo đối tượng thanh toán (góc nhìn thu ngân)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Gom các ca đang chờ khám theo đối tượng — mỗi nhóm hiện số ca, tổng phí khám đã trả
              (ghf + zlf từ hồ sơ đăng ký, gộp theo số khám bệnh) và phí trung bình/ca. Giá trị đối tượng giữ
              nguyên như Sett.API trả (vd “Tu chi tra”), không tự dịch.
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Giới hạn dữ liệu mẫu: hiện chỉ có 1 ca chờ khám (mzh 2410120860003, đối tượng “Tu chi tra”) nên
              bảng chỉ có 1 nhóm — giá trị chỉ chứng minh được ở bệnh viện thật. Tổng 50 ₫ của 4 lần khám trong
              lịch sử khám không phải tổng phí của ca đang chờ.
            </p>
            {feeLoading && !feeGroups ? (
              <p role="status" className="mt-2 text-sm text-slate-600">
                Đang tải phí khám theo đối tượng…
              </p>
            ) : null}
            {feeError ? (
              <div data-testid="payment-object-groups-error" className="mt-2 rounded-md border border-red-300 bg-red-50 p-3">
                <p className="text-sm font-semibold text-red-800">Chưa tải được phí khám theo đối tượng</p>
                <p className="mt-1 text-sm text-slate-600">{feeError}</p>
                <p className="mt-1 text-sm text-slate-600">Bấm “Cập nhật ngay” để thử lại.</p>
              </div>
            ) : null}
            {!feeLoading && !feeError && feeGroups ? (
              feeGroups.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">
                  Không có ca chờ khám nào nên không có nhóm đối tượng nào — kết quả đúng, không phải lỗi.
                </p>
              ) : (
                <div className="min-w-0 overflow-x-auto">
                  <table className="mt-2 w-full text-sm">
                    <caption className="sr-only">
                      Chờ khám và phí khám theo đối tượng thanh toán
                    </caption>
                    <thead>
                      <tr className="text-left text-slate-500">
                        <th scope="col" className="py-1 pr-2 font-medium">
                          Đối tượng thanh toán
                        </th>
                        <th scope="col" className="py-1 pr-2 text-right font-medium">
                          Số ca
                        </th>
                        <th scope="col" className="py-1 pr-2 text-right font-medium">
                          Tổng phí khám đã trả
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Trung bình/ca
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {feeGroups.map((g) => (
                        <tr key={g.label} className="border-t border-slate-100">
                          <td className="min-w-0 break-words py-1 pr-2 text-slate-800">
                            {g.label}
                            {g.feeCases < g.count ? (
                              <span className="block text-xs text-slate-500">
                                {g.feeCases} ca có dữ liệu phí / tổng {g.count} ca
                              </span>
                            ) : null}
                          </td>
                          <td className="py-1 pr-2 text-right font-semibold text-slate-900">{g.count}</td>
                          <td className="py-1 pr-2 text-right font-semibold text-slate-900">
                            {g.feeCases === 0 ? 'Chưa có dữ liệu phí' : formatVND(g.totalFee)}
                          </td>
                          <td className="py-1 text-right font-semibold text-slate-900">
                            {g.avgFee === null ? 'Chưa có dữ liệu phí' : formatVND(g.avgFee)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : null}
          </section>

          {/* Nội trú */}
          <section aria-label="Nội trú" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-900">Nội trú</h2>
            {inh.total === 0 ? (
              <p className="mt-1 text-sm text-slate-600">
                Không có bệnh nhân nội trú nào trong dữ liệu tra cứu — kết quả đúng, không phải lỗi.
                {inHosNote ? ` Sett.API: ${inHosNote}` : ''}
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-slate-600">
                  {inh.total} BN nội trú trong dữ liệu — {inh.currentlyIn} đang nằm, {inh.discharged} đã xuất viện.
                  {inHosNote ? ` Sett.API: ${inHosNote}` : ''}
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <GroupTable
                    title="BN đang nằm theo khu/buồng"
                    groups={inh.byWard}
                    emptyText={
                      inh.currentlyIn === 0
                        ? 'Không có BN đang nằm nên không có khu/buồng nào có BN — BN duy nhất trong dữ liệu đã xuất viện, không chiếm khu nữa.'
                        : undefined
                    }
                  />
                  <GroupTable title="Phân bố số ngày nằm" groups={inh.stayDistribution} />
                </div>
                {!wallMode && inHosRows ? (
                  <ul className="mt-4 flex flex-col gap-2 text-sm text-slate-600">
                    {inHosRows.map((r, i) => (
                      <li key={`${formatTextValue(r.zyh)}|${formatTextValue(r.xm)}|${formatTextValue(r.ryrq)}|${i}`} className="min-w-0 break-words">
                        {formatTextValue(r.xm)} · Số nội trú {formatTextValue(r.zyh)} · {wardLabel(r.bqmc)}
                        {formatTextValue(r.cw) !== '—' ? ` · Giường ${formatTextValue(r.cw)}` : ''} · Vào viện {formatDateTimeVi(r.ryrq)}
                        {typeof r.cyrq === 'string' && r.cyrq.trim() !== '' ? ` · Ra viện ${formatDateTimeVi(r.cyrq)}` : ''} ·{' '}
                        {formatCountValue(r.zyts) !== '—' ? `${formatCountValue(r.zyts)} ngày nằm` : 'Chưa rõ số ngày nằm'} ·{' '}
                        {isDischarged(r.zybz) /* dot-1901 fix-forward verify-1888: zybz so 3 cung la da xuat vien nhu summarizeInHos/CSV, khong chi chuoi '3' */
                          ? 'Đã xuất viện (mã 3)'
                          : formatTextValue(r.zybz) !== '—'
                            ? `Trạng thái mã ${formatTextValue(r.zybz)}`
                            : 'Chưa rõ trạng thái'}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            )}
          </section>

          {/* Giới hạn thật — luôn hiển thị, kể cả chế độ treo tường */}
          <section
            aria-label="Giới hạn thật của bảng điều khiển"
            data-testid="ops-dashboard-limits"
            className="mt-6 rounded-md border border-amber-300 bg-amber-50 p-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">Giới hạn thật — bảng điều khiển này không có gì sau đây</h2>
            <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">
              <li>Không có tỉ lệ lấp đầy hay số giường trống — không API nào trả số giường trống.</li>
              <li>Không có doanh thu tổng — chỉ phí khám đã trả của ca đang chờ, không đọc đơn hàng.</li>
              <li>Không có dự báo — chỉ đếm dữ liệu thật đã có, không đoán ca khám hay lượt nằm viện sắp tới.</li>
              <li>
                Dữ liệu mẫu hiện chỉ có 1 ca chờ khám (mzh 2410120860003, Khoa Noi, 12/10/2024) + 1 BN nội trú (zyh
                01000, vào 16/10/2024, ra 24/10/2024, 8 ngày) — mọi số trên trang đều nhỏ là đúng dữ liệu thật, không
                phải lỗi hiển thị.
              </li>
            </ul>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function Kpi({
  label,
  value,
  big,
  href,
  hrefLabel,
}: {
  label: string;
  value: number;
  big: string;
  href?: string;
  hrefLabel?: string;
}) {
  const body = (
    <>
      <p className={`font-bold text-slate-900 ${big}`}>{value}</p>
      <p className="mt-1 min-w-0 break-words text-sm text-slate-600">{label}</p>
      {href && hrefLabel ? <p className="mt-1 text-sm font-semibold text-teal-700">{hrefLabel}</p> : null}
    </>
  );
  if (href) {
    return (
      <Link prefetch={false}
        href={href}
        className="block min-w-0 rounded-md border border-slate-200 bg-white p-4 hover:border-teal-700"
      >
        {body}
      </Link>
    );
  }
  return <div className="min-w-0 rounded-md border border-slate-200 bg-white p-4">{body}</div>;
}

function GroupTable({
  title,
  groups,
  emptyText,
}: {
  title: string;
  groups: CountGroup[];
  emptyText?: string;
}) {
  return (
    <div className="min-w-0">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      {groups.length === 0 ? (
        <p className="mt-1 text-sm text-slate-600">{emptyText ?? 'Chưa có dữ liệu.'}</p>
      ) : (
        <table className="mt-2 w-full text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="text-left text-slate-500">
              <th scope="col" className="py-1 pr-2 font-medium">
                Nhóm
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Số lượng
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.label} className="border-t border-slate-100">
                <td className="min-w-0 break-words py-1 pr-2 text-slate-800">{g.label}</td>
                <td className="py-1 text-right font-semibold text-slate-900">{g.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
