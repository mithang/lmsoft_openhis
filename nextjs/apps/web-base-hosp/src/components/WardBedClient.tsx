'use client';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useMemo, useRef, useState } from 'react';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';
import {
  BED_STATUSES,
  bedCellsForArea,
  countPatientsByArea,
  dedupeWardDeptRelations,
  type BedCell,
  type InHosPatientRow,
  type PatiArea,
  type WardDeptRelation,
} from '@/lib/ward-bed-shared';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2730 X-36

/**
 * Sơ đồ giường — client tương tác (dot-78, CHỈ ĐỌC, vòng 1).
 *
 * Dữ liệu thật qua 3 BFF route:
 * - GET /api/danh-muc/khu-benh (BaseAPI GetsysPatiAreaList, 3 khu)
 * - GET /api/danh-muc/khu-theo-khoa (BaseAPI GetsysWardDeptRelation, 4 dòng)
 * - GET /api/noi-tru/benh-nhan (Sett.API InHosPatientQuery, BN nội trú + giường đang dùng)
 *
 * GIỚI HẠN HIỂN THỊ (không bịa, không tạo ô giả):
 * - Lưới giường CHỈ có ô "Đang có BN" (đếm từ InHosPatientQuery). Các trạng
 *   thái Trống / Đã gán / Đang dọn / Khóa–Bảo trì KHÔNG có endpoint đọc nên
 *   không hiện ô giường cho các trạng thái đó — ghi rõ trong chú thích.
 * - Tổng số giường theo khu: "chưa có dữ liệu (không có endpoint đọc)".
 * - Bấm 1 ô giường → panel tóm tắt inline từ dữ liệu InHosPatientQuery đã
 *   có (trang tóm tắt đợt nằm viện #7 `/tom-tat-nam-vien?zyh=` thuộc portal
 *   Sett, khác cổng staging — không link chéo portal).
 */

interface BffList<T> {
  ok: boolean;
  data: T[];
  total?: number;
  found?: boolean;
  error?: string;
}

async function fetchAll(): Promise<{
  areas: PatiArea[];
  relations: WardDeptRelation[];
  patients: InHosPatientRow[];
}> {
  const [aRes, rRes, pRes] = await Promise.all([
    fetch('/api/danh-muc/khu-benh'),
    fetch('/api/danh-muc/khu-theo-khoa'),
    fetch('/api/noi-tru/benh-nhan'),
  ]);
  const [aJson, rJson, pJson] = (await Promise.all([aRes.json(), rRes.json(), pRes.json()])) as [
    BffList<PatiArea>,
    BffList<WardDeptRelation>,
    BffList<InHosPatientRow>,
  ];
  if (!aRes.ok || aJson.ok !== true) throw new Error(typeof aJson.error === 'string' && aJson.error.trim() ? aJson.error.trim() : 'Không tải được danh sách khu bệnh');
  if (!rRes.ok || rJson.ok !== true) throw new Error(typeof rJson.error === 'string' && rJson.error.trim() ? rJson.error.trim() : 'Không tải được quan hệ khu theo khoa');
  if (!pRes.ok || pJson.ok !== true) throw new Error(typeof pJson.error === 'string' && pJson.error.trim() ? pJson.error.trim() : 'Không tải được danh sách bệnh nhân nội trú');
  return { areas: aJson.data ?? [], relations: rJson.data ?? [], patients: pJson.data ?? [] };
}

const ALL_AREAS = 'all';

function displayText(v: unknown): string {
  // dot-2050: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity'); chuỗi đệm trim, trắng -> —.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

export function WardBedClient() {
  const [areas, setAreas] = useState<PatiArea[]>([]);
  const [relations, setRelations] = useState<WardDeptRelation[]>([]);
  const [patients, setPatients] = useState<InHosPatientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedArea, setSelectedArea] = useState<string>(ALL_AREAS);
  const [tab, setTab] = useState<'giuong' | 'cho-xep'>('giuong');
  const [selectedZyh, setSelectedZyh] = useState<string | null>(null);
  // dot-2828 (review149 X-21): nút kích hoạt disabled={busy}/
  // unmount cùng nhánh lỗi/loading làm focus rơi BODY suốt chu
  // kỳ, xong không ai trả — pending {gốc, kề, panel} + armed
  // gate theo chu kỳ busy thật, chỉ trả khi focus đã rơi BODY
  // (mẫu dot-2752/2811/2823).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (loading) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [loading]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await fetchAll();
        if (cancelled) return;
        setAreas(data.areas);
        setRelations(data.relations);
        setPatients(data.patients);
      } catch (e) {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Lỗi máy chủ'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const areaCounts = useMemo(() => countPatientsByArea(patients, areas), [patients, areas]);
  // dot-1934: bang quan he theo dong da trim/dedupe/bo ma trang.
  const relationRows = useMemo(() => dedupeWardDeptRelations(relations), [relations]);
  const bedCells: BedCell[] = useMemo(
    () => bedCellsForArea(patients, areas, selectedArea === ALL_AREAS ? null : selectedArea),
    [patients, areas, selectedArea],
  );
  const selectedPatient = useMemo(
    // dot-1962: zyh BN dem trang khop selectedZyh da trim tu o giuong.
    () => patients.find((p) => (p.zyh ?? '').trim() === (selectedZyh ?? '').trim() && (selectedZyh ?? '').trim() !== '') ?? null,
    [patients, selectedZyh],
  );
  const selectedAreaName =
    selectedArea === ALL_AREAS
      ? 'Tất cả các khu'
      : (areas.find((a) => (a.bqCode ?? '').trim() === selectedArea.trim())?.bqmc?.trim() || selectedArea.trim());

  function retry() {
    pendingFocusRef.current = { id: 'ward-bed-retry-btn', fallbackId: 'ward-bed-area', panelId: 'ward-bed-panel' };
    setSelectedZyh(null);
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await fetchAll();
        setAreas(data.areas);
        setRelations(data.relations);
        setPatients(data.patients);
      } catch (e) {
        setLoadError(friendlyErrorMessage(e, 'Lỗi máy chủ'));
      } finally {
        setLoading(false);
      }
    })();
  }

  // dot-2730 (review133 X-36): nhãn đếm 3 trạng thái bền vững —
  // bỏ early-return loading/lỗi toàn màn, một dòng đếm phía trên
  // mọi branch; loading/lỗi chưa xác định (pagedCountStateLabel
  // showPage:false, thắng số cũ khi tải lại), thành công giữ
  // "N khu bệnh · M bệnh nhân nội trú" — dot-2913 (review161
  // X-36) bỏ "có giường": patients là mọi BN nội trú Sett trả,
  // ô giường bedCells lọc cw+zyh nên N giường ≤ M, nhãn cũ quá
  // scope khi BN chưa có giường (supersede dot-2730).
  const countLabel =
    !loading && !loadError
      ? `${areaCounts.length} khu bệnh · ${patients.length} bệnh nhân nội trú`
      : pagedCountStateLabel({
          loading,
          error: loadError ?? '',
          total: null,
          unit: 'bệnh nhân nội trú',
          page: 1,
          totalPages: null,
          showPage: false,
        });

  return (
    <div id="ward-bed-panel" tabIndex={-1} aria-busy={loading}>
      <p data-testid="ward-bed-count" aria-live="polite" className="mt-4 text-sm text-slate-600">
        {countLabel}
      </p>
      {loading ? (
        <p data-testid="ward-bed-loading" role="status" className="mt-4 text-sm text-slate-600">
          Đang tải sơ đồ giường…
        </p>
      ) : loadError ? (
        <div data-testid="ward-bed-error" role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">Không tải được sơ đồ giường</p>
          <p className="mt-1 text-sm text-red-700">{loadError}</p>
          <button
            type="button"
            id="ward-bed-retry-btn"
            aria-controls="ward-bed-panel"
            onClick={retry}
            className="mt-3 rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
          >
            Thử lại
          </button>
        </div>
      ) : (
        <>
      {/* Chọn khu */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label htmlFor="ward-bed-area" className="text-sm font-medium text-slate-700">
          Khu bệnh
        </label>
        <select
          id="ward-bed-area"
          data-testid="area-select"
          value={selectedArea}
          onChange={(e) => {
            setSelectedArea(e.target.value);
            setSelectedZyh(null);
          }}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value={ALL_AREAS}>Tất cả các khu</option>
          {dedupeDropdownOptions(
            areas.map((a) => ({
              value: a.bqCode,
              label: `${a.bqmc?.trim() ? a.bqmc.trim() : (a.bqCode ?? '').trim()} (${(a.bqCode ?? '').trim()})`,
            })),
          ).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {/* dot-2730: nhãn đếm chuyển lên dòng bền vững đầu trang
            (dot-1932 đếm khu dedupe/bỏ mã trắng như widget). */}
      </div>

      {/* Widget mỗi khu */}
      <div data-testid="area-widgets" className="mt-4 grid gap-3 sm:grid-cols-3">
        {areaCounts.length === 0 ? (
          <p data-testid="area-widgets-empty" className="text-sm text-slate-600">
            Chưa có khu bệnh nào.
          </p>
        ) : (
          areaCounts.map(({ area, count }) => (
            <div
              key={area.bqCode}
              data-testid={`area-widget-${area.bqCode ?? ''}`}
              className="rounded-md border border-slate-200 bg-white p-4"
            >
              <p className="text-base font-semibold text-slate-900">
                {displayText(area.bqmc)}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Mã khu: <span className="font-mono">{displayText(area.bqCode)}</span>
              </p>
              <p className="mt-2 text-sm text-slate-900">
                Giường đang có BN: <strong>{count}</strong>
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Tổng số giường: <strong>Chưa có dữ liệu (không có API đọc)</strong>
              </p>
            </div>
          ))
        )}
      </div>

      {/* Tab: sơ đồ giường / chờ xếp giường */}
      <div className="mt-6 flex gap-2" role="tablist" aria-label="Sơ đồ giường" onKeyDown={(e) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
          const tabs = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
          );
          const idx = tabs.indexOf(document.activeElement as HTMLButtonElement);
          if (idx < 0 || tabs.length === 0) return;
          e.preventDefault();
          const next =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          tabs[next]?.focus();
          tabs[next]?.click();
        }}>
        <button
          type="button"
          role="tab"
          id="ward-bed-tab-giuong"
          // dot-2685 (review126 X-21): panel tab không active bị
          // unmount nên aria-controls khai thẳng là IDREF treo;
          // chỉ khai khi panel đang hiện (mẫu dot-2655/2658).
          aria-controls={tab === 'giuong' ? 'ward-bed-panel-giuong' : undefined}
          aria-selected={tab === 'giuong'}
          tabIndex={tab === 'giuong' ? 0 : -1}
          data-testid="tab-giuong"
          onClick={() => setTab('giuong')}
          className={`rounded-md px-3 py-2 text-sm font-medium ${
            tab === 'giuong' ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          Sơ đồ giường
        </button>
        <button
          type="button"
          role="tab"
          id="ward-bed-tab-cho-xep"
          aria-controls={tab === 'cho-xep' ? 'ward-bed-panel-cho-xep' : undefined}
          aria-selected={tab === 'cho-xep'}
          tabIndex={tab === 'cho-xep' ? 0 : -1}
          data-testid="tab-cho-xep"
          onClick={() => setTab('cho-xep')}
          className={`rounded-md px-3 py-2 text-sm font-medium ${
            tab === 'cho-xep' ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          Chờ xếp giường
        </button>
      </div>

      {tab === 'giuong' ? (
        <div id="ward-bed-panel-giuong" role="tabpanel" aria-labelledby="ward-bed-tab-giuong" className="mt-4">
          <h2 className="text-lg font-semibold text-slate-900">Giường đang có bệnh nhân — {selectedAreaName}</h2>
          {/* dot-2904 (review160 X-36): nhãn đếm đúng scope khu
              đang chọn — nhãn toàn trang ward-bed-count không đổi
              khi đổi khu nên sweep không phân biệt được scope;
              rỗng thật của khu hiện Tổng 0 tại đây. */}
          <p data-testid="ward-bed-area-count" className="mt-1 text-sm text-slate-600">
            Tổng {bedCells.length} giường đang có bệnh nhân — {selectedAreaName}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Chỉ hiện giường đang có bệnh nhân (đếm từ Sett.API API gốc). Các trạng thái
            khác chưa có dữ liệu — xem chú thích trạng thái bên dưới, không tạo ô giường trống giả.
          </p>
          {bedCells.length === 0 ? (
            <p data-testid="bed-grid-empty" className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Khu này hiện không có giường nào đang có bệnh nhân theo Sett.API (dữ liệu thật, không phải lỗi tải).
            </p>
          ) : (
            <div data-testid="bed-grid" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {bedCells.map((cell) => (
                <button
                  key={cell.zyh}
                  type="button"
                  data-testid={`bed-cell-${cell.cw}`}
                  onClick={() => setSelectedZyh(cell.zyh)}
                  aria-pressed={selectedZyh === cell.zyh}
                  // dot-2658 (X-21): controls chỉ khai khi panel tóm
                  // tắt đang hiện (IDREF luôn tồn tại, mẫu dot-2655).
                  aria-controls={selectedZyh === cell.zyh && selectedPatient ? 'ward-bed-patient-summary' : undefined}
                  className={`rounded-md border p-4 text-left ${
                    selectedZyh === cell.zyh
                      ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-600'
                      : 'border-slate-200 bg-white hover:border-teal-500'
                  }`}
                >
                  <span className="block text-base font-semibold text-slate-900">Giường {cell.cw}</span>
                  {/* dot-2040: tên BN truncate trong ô giường — title hiện đủ tên, không cắt im lặng. */}
                  <span className="mt-1 block truncate text-sm text-slate-700" title={displayText(cell.xm)}>{displayText(cell.xm)}</span>
                  <span className="mt-2 inline-block rounded-full bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-800">
                    Đang có BN
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Số nội trú: <span className="font-mono">{cell.zyh}</span>
                    {cell.bqmc ? ` · ${cell.bqmc}` : ''}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* dot-2658 (X-21): announcer thường trực — panel hiện/
              đổi bên dưới lưới (có thể ngoài viewport) phải báo
              ngắn qua status, không đọc atomic cả tóm tắt dài. */}
          <p role="status" className="sr-only">
            {selectedPatient
              ? `Đã chọn giường ${displayText(selectedPatient.cw)} — tóm tắt đợt nằm viện của ${displayText(selectedPatient.xm)} hiện bên dưới lưới giường.`
              : ''}
          </p>
          {/* Panel tóm tắt inline khi bấm 1 ô giường */}
          {selectedPatient ? (
            <section
              id="ward-bed-patient-summary"
              aria-labelledby="ward-bed-patient-summary-heading"
              data-testid="patient-summary"
              className="mt-4 rounded-md border border-teal-200 bg-teal-50 p-4"
            >
              <h3 id="ward-bed-patient-summary-heading" className="text-base font-semibold text-slate-900">
                Tóm tắt đợt nằm viện — {displayText(selectedPatient.xm)}
              </h3>
              <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-slate-600">Số nội trú</dt>
                  <dd className="font-mono font-medium text-slate-900">{displayText(selectedPatient.zyh)}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Số thẻ</dt>
                  <dd className="font-mono font-medium text-slate-900">{displayText(selectedPatient.kh)}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Khu bệnh</dt>
                  <dd className="font-medium text-slate-900">{displayText(selectedPatient.bqmc)}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Giường</dt>
                  <dd className="font-mono font-medium text-slate-900">{displayText(selectedPatient.cw)}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Ngày vào viện</dt>
                  <dd className="font-medium text-slate-900">{formatCellValue(selectedPatient.ryrq, 'ryrq')}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Ngày xuất viện (nếu có)</dt>
                  <dd className="font-medium text-slate-900">{formatCellValue(selectedPatient.cyrq, 'cyrq')}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Số ngày nằm viện</dt>
                  <dd className="font-medium text-slate-900">{displayText(selectedPatient.zyts)}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Loại bệnh nhân</dt>
                  <dd className="font-medium text-slate-900">{displayText(selectedPatient.brxzmc)}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Tuổi</dt>
                  <dd className="font-medium text-slate-900">{displayText(selectedPatient.nl)}</dd>
                </div>
                <div>
                  <dt className="text-slate-600">Giới tính</dt>
                  <dd className="font-medium text-slate-900">{displayText(selectedPatient.xb)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-slate-600">
                Nguồn: Sett.API API gốc. Tên bệnh nhân giữ nguyên giá trị gốc chưa dịch.
                Trang tóm tắt đầy đủ nằm ở cổng Sett — cổng này chỉ hiện tóm tắt tại chỗ từ dữ liệu đã có.
              </p>
            </section>
          ) : null}

          {/* Chú thích trạng thái giường */}
          <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Trạng thái giường — 5 trạng thái chuẩn</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {BED_STATUSES.map((s) => (
                <li key={s.key}>
                  <strong>{s.label}</strong>
                  {s.hasData ? ' — có dữ liệu (ô giường phía trên).' : ' — chưa có dữ liệu (không có điểm cuối API đọc trạng thái giường), không hiện ô giường giả.'}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-slate-700">
              <strong>Tổng số giường / giường trống theo khu:</strong> chưa có dữ liệu — không có điểm cuối đọc
              bảng giường (API gốc). Không tính % chiếm giường (không có mẫu số).
            </p>
            <p className="mt-2 text-sm text-slate-700">
              <strong>Lưu ý:</strong> trang này hiện đúng dữ liệu Sett.API trả về và không
              suy diễn trạng thái chiếm giường khi danh sách bệnh nhân và cờ chiếm giường
              không khớp nhau.
            </p>
          </div>
        </div>
      ) : (
        <div id="ward-bed-panel-cho-xep" role="tabpanel" aria-labelledby="ward-bed-tab-cho-xep" className="mt-4">
          <h2 className="text-lg font-semibold text-slate-900">Chờ xếp giường</h2>
          {/* dot-2904 (review160 X-36): chưa có endpoint đọc yêu
              cầu giường -> nhãn đếm ghi chưa xác định, không
              Tổng 0/rỗng giả như đã đo được danh sách chờ. */}
          <p data-testid="ward-bed-waiting-count" className="mt-1 text-sm text-slate-600">
            Chưa xác định tổng số chờ xếp giường — chưa có điểm cuối đọc yêu cầu giường.
          </p>
          <p data-testid="waiting-empty" className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            Chưa có dữ liệu — không có điểm cuối yêu cầu giường. Danh sách chờ xếp giường sẽ hiện ở đây
            khi có điểm cuối đọc yêu cầu giường.
          </p>
        </div>
      )}

      {/* Quan hệ khoa–khu */}
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Khu theo khoa</h2>
      <p className="mt-1 text-sm text-slate-600">
        Quan hệ khoa — khu bệnh —{' '}
        {/* dot-2913 (review161 X-36): đếm quan hệ có testid + Tổng
            riêng, không conflated với nhãn giường cùng trang. */}
        <span data-testid="ward-bed-relations-count" aria-live="polite">
          Tổng {relationRows.length} dòng quan hệ khoa–khu
        </span>{' '}
        (BaseAPI{' '}
        API gốc). API gốc chỉ nhận mã tổ chức nên bảng liệt kê toàn bộ quan hệ của
        tổ chức hiện tại — không lọc được theo khoa (lệch của nhà cung cấp gốc đã xác nhận từ mã nguồn).
      </p>
      {relationRows.length === 0 ? (
        <p data-testid="relations-empty" className="mt-4 text-sm text-slate-600">
          Chưa có quan hệ khoa–khu nào.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng danh sách quan hệ khu theo khoa (cuộn ngang)">
          <table data-testid="relations-table" aria-label="Danh sách quan hệ khu theo khoa" className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th scope="col" className="px-4 py-3 font-semibold">Mã khoa</th>
                <th scope="col" className="px-4 py-3 font-semibold">Tên khoa</th>
                <th scope="col" className="px-4 py-3 font-semibold">Mã khu</th>
                <th scope="col" className="px-4 py-3 font-semibold">Tên khu bệnh</th>
              </tr>
            </thead>
            <tbody>
              {relationRows.map((r) => (
                <tr key={JSON.stringify([r.ks, r.bq])} className="border-t border-slate-200">
                  <td className="px-4 py-3 font-mono">{r.ks ?? '—'}</td>
                  <td className="px-4 py-3">{r.ksmc ?? '—'}</td>
                  <td className="px-4 py-3 font-mono">{r.bq ?? '—'}</td>
                  <td className="px-4 py-3">{r.bqmc ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Panel chặn ghi */}
      <div data-testid="blocked-write-panel" className="mt-8 rounded-md border border-amber-200 bg-amber-50 p-4">
        <h3 className="text-sm font-semibold text-amber-900">Chuyển / đặt / khóa giường — chưa mở</h3>
        <p className="mt-1 text-sm text-amber-800">
          Chuyển giường, đặt giường và khóa / bảo trì giường là thao tác <strong>ghi</strong> — cần quyết mở khóa
          ghi riêng và điểm cuối ghi API gốc hệ thống gốc. Trang này vòng 1 chỉ
          đọc, không có nút thực hiện các thao tác trên.
        </p>
      </div>
        </>
      )}
    </div>
  );
}
