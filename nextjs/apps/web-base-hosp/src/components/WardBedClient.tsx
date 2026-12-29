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
 * dot-3323 (PREMIUM contrast): khóa màu chữ tường minh đậm/AA
 * (số giường slate-950, badge Đang có BN nền đậm chữ trắng,
 * header bảng nền đậm chữ trắng, thẻ khu nền sáng chữ đậm) để
 * không còn chữ trắng-trên-trắng khi lớp premium toàn cục chồng
 * lên; chỉ trình bày, giữ nguyên dữ liệu/API/testid/aria.
 * dot-3339 (OCEAN giường bệnh): thay teal bằng xanh biển đậm
 * #073B5C/#0A4D73 + trắng sạch/xanh biển nhạt, điềm đạm nghiêm
 * túc; chữ trắng chỉ trên nền xanh biển đậm đạt AA, chữ đậm
 * trên nền trắng/nhạt. Màu đỏ/hổ phách giữ nguyên vì là tín
 * hiệu lỗi/cảnh báo. Chỉ trình bày, giữ dữ liệu/chức năng.
 * - Bấm 1 ô giường → panel tóm tắt inline từ dữ liệu InHosPatientQuery đã
 *   có (trang tóm tắt đợt nằm viện #7 `/tom-tat-nam-vien?zyh=` thuộc portal
 *   Sett, khác cổng staging — không link chéo portal).
 */

interface BffList<T> {
  ok: boolean;
  data: T[];
  total?: number | null;
  found?: boolean;
  error?: string;
  // dot-3090: BFF degrade khi Sett.API tắt/shed (rỗng + ghi chú).
  degraded?: boolean;
  kind?: string;
  notice?: string;
  note?: string;
}

// dot-2917 (review162 X-36): 3 nguồn tải độc lập (allSettled) —
// trước đây Promise.all all-or-nothing: Sett.API shed làm mất
// cả khu bệnh + quan hệ khoa–khu BaseAPI vẫn khả dụng, tab chờ
// xếp + nhãn theo khu/relations không mount, driver ghi timeout
// locator thay vì residual rõ. Nay nguồn nào lỗi ghi chưa xác
// định đúng scope nguồn đó, nguồn còn lại hiện số thật.
interface WardBedSources {
  areas: PatiArea[];
  relations: WardDeptRelation[];
  patients: InHosPatientRow[];
  areaError: string | null;
  relationsError: string | null;
  settError: string | null;
  // dot-3090: ghi chú degrade Sett.API tắt/shed (BFF 200 rỗng +
  // notice) — khác settError (lỗi thật 502): hiện ghi chú thân
  // thiện nhưng nhãn đếm vẫn "Chưa xác định", không Tổng 0 giả.
  settNotice: string | null;
}

interface FetchSourceResult<T> {
  data: T[];
  notice: string | null;
}

async function fetchSource<T>(
  url: string,
  fallback: string,
): Promise<FetchSourceResult<T>> {
  const res = await fetch(url);
  const json = (await res.json()) as BffList<T>;
  if (!res.ok || json.ok !== true) {
    throw new Error(
      typeof json.error === 'string' && json.error.trim() ? json.error.trim() : fallback,
    );
  }
  const notice =
    json.degraded === true && json.kind === 'SETT_API_UNAVAILABLE'
      ? (typeof json.notice === 'string' && json.notice.trim()
          ? json.notice.trim()
          : typeof json.note === 'string' && json.note.trim()
            ? json.note.trim()
            : 'Dịch vụ Sett.API hiện không khả dụng nên chưa xác định được bệnh nhân nội trú.')
      : null;
  return { data: json.data ?? [], notice };
}

async function fetchAll(): Promise<WardBedSources> {
  const [a, r, p] = await Promise.allSettled([
    fetchSource<PatiArea>('/api/danh-muc/khu-benh', 'Không tải được danh sách khu bệnh'),
    fetchSource<WardDeptRelation>('/api/danh-muc/khu-theo-khoa', 'Không tải được quan hệ khu theo khoa'),
    fetchSource<InHosPatientRow>('/api/noi-tru/benh-nhan', 'Không tải được danh sách bệnh nhân nội trú'),
  ]);
  const err = (x: PromiseSettledResult<unknown>) =>
    x.status === 'rejected'
      ? friendlyErrorMessage(x.reason, 'Lỗi máy chủ')
      : null;
  return {
    areas: a.status === 'fulfilled' ? a.value.data : [],
    relations: r.status === 'fulfilled' ? r.value.data : [],
    patients: p.status === 'fulfilled' ? p.value.data : [],
    areaError: err(a),
    relationsError: err(r),
    settError: err(p),
    settNotice: p.status === 'fulfilled' ? p.value.notice : null,
  };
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
  // dot-2917: lỗi từng nguồn. dot-2933 (review164 slice5b):
  // bỏ loadError gộp Sett+BaseAPI — nhãn đếm phải đúng scope
  // từng nguồn (lỗi khu không được xóa số BN đã biết và
  // ngược lại Sett shed không được xóa số khu đã biết).
  const [settError, setSettError] = useState<string | null>(null);
  // dot-3090: ghi chú degrade Sett.API tắt/shed, tách khỏi lỗi thật.
  const [settNotice, setSettNotice] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);
  const [relationsError, setRelationsError] = useState<string | null>(null);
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
      setSettError(null);
      setSettNotice(null);
      setAreaError(null);
      setRelationsError(null);
      const data = await fetchAll();
      if (cancelled) return;
      setAreas(data.areas);
      setRelations(data.relations);
      setPatients(data.patients);
      setSettError(data.settError);
      setSettNotice(data.settNotice);
      setAreaError(data.areaError);
      setRelationsError(data.relationsError);
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const areaCounts = useMemo(() => countPatientsByArea(patients, areas), [patients, areas]);
  // dot-1934: bảng quan hệ theo dong đã trim/dedupe/bo mã trang.
  const relationRows = useMemo(() => dedupeWardDeptRelations(relations), [relations]);
  // dot-2933: khu đã chọn có thể biến mất sau Thử lại hoặc
  // BaseAPI lỗi (areas=[]) — scope lưới/tiêu đề/select phải
  // quay về Tất cả thay vì giữ mã khu treo không còn option,
  // nếu không nhãn Tổng theo khu ghi scope không kiểm chứng
  // được. Sett shed vẫn fail-closed riêng ở settError.
  const effectiveSelectedArea =
    selectedArea === ALL_AREAS ||
    areas.some((a) => (a.bqCode ?? '').trim() === selectedArea.trim())
      ? selectedArea
      : ALL_AREAS;
  const bedCells: BedCell[] = useMemo(
    () =>
      bedCellsForArea(
        patients,
        areas,
        effectiveSelectedArea === ALL_AREAS ? null : effectiveSelectedArea,
      ),
    [patients, areas, effectiveSelectedArea],
  );
  const selectedPatient = useMemo(
    // dot-1962: zyh BN đệm trắng khớp selectedZyh đã trim từ o giuong.
    () => patients.find((p) => (p.zyh ?? '').trim() === (selectedZyh ?? '').trim() && (selectedZyh ?? '').trim() !== '') ?? null,
    [patients, selectedZyh],
  );
  const selectedAreaName =
    effectiveSelectedArea === ALL_AREAS
      ? 'Tất cả các khu'
      : (areas.find((a) => (a.bqCode ?? '').trim() === effectiveSelectedArea.trim())?.bqmc?.trim() ||
        effectiveSelectedArea.trim());

  function retry(originId = 'ward-bed-retry-btn') {
    pendingFocusRef.current = { id: originId, fallbackId: 'ward-bed-area', panelId: 'ward-bed-panel' };
    setSelectedZyh(null);
    setLoading(true);
    setSettError(null);
    setSettNotice(null);
    setAreaError(null);
    setRelationsError(null);
    void (async () => {
      const data = await fetchAll();
      setAreas(data.areas);
      setRelations(data.relations);
      setPatients(data.patients);
      setSettError(data.settError);
      setSettNotice(data.settNotice);
      setAreaError(data.areaError);
      setRelationsError(data.relationsError);
      setLoading(false);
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
  // dot-3090: degrade (settNotice) cũng là chưa đo được như lỗi
  // thật — nhãn đếm/widget/lưới giữ Chưa xác định, không Tổng 0 giả.
  const settUnknown = settError !== null || settNotice !== null;
  const countLabel = loading
    ? 'Đang tải — chưa xác định tổng số khu bệnh · chưa xác định tổng số bệnh nhân nội trú'
    : `${
        areaError
          ? 'Chưa xác định tổng số khu bệnh'
          : `${areaCounts.length} khu bệnh`
      } · ${
        settUnknown
          ? 'Chưa xác định tổng số bệnh nhân nội trú'
          : `${patients.length} bệnh nhân nội trú`
      }`;

  return (
    <div id="ward-bed-panel" tabIndex={-1} aria-busy={loading} className="text-slate-900">
      <p id="ward-bed-count" data-testid="ward-bed-count" aria-live="polite" className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[#073B5C] px-4 py-2 text-sm font-semibold text-white shadow-sm ring-1 ring-[#052A42]/30">
        {countLabel}
      </p>
      {loading ? (
        <p data-testid="ward-bed-loading" role="status" className="mt-4 text-sm font-medium text-slate-700">
          Đang tải sơ đồ giường…
        </p>
      ) : (
        <>
      {/* dot-2917 (review162 X-36): residual từng nguồn ghi rõ —
          Sett.API shed/tắt thì bệnh nhân/giường chưa xác định
          (không Tổng 0/rỗng giả), khu + quan hệ BaseAPI vẫn
          hiện phía dưới; tab chờ xếp vẫn exercised được. */}
      {settError || areaError || relationsError ? (
        <div data-testid="ward-bed-error" role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">Một phần dữ liệu sơ đồ giường chưa tải được</p>
          {settError ? (
            <p data-testid="ward-bed-sett-error" className="mt-1 text-sm text-red-700">
              Chưa xác định tổng số bệnh nhân nội trú / giường đang có bệnh nhân — Sett.API không khả dụng
              (có thể đang tắt/shed): {settError}
            </p>
          ) : null}
          {areaError ? (
            <p data-testid="ward-bed-area-error" className="mt-1 text-sm text-red-700">
              Chưa xác định danh sách khu bệnh — BaseAPI không khả dụng: {areaError}
            </p>
          ) : null}
          {relationsError ? (
            <p data-testid="ward-bed-relations-error" className="mt-1 text-sm text-red-700">
              Chưa xác định tổng số dòng quan hệ khoa–khu — BaseAPI không khả dụng: {relationsError}
            </p>
          ) : null}
          <button
            type="button"
            id="ward-bed-retry-btn"
            aria-controls="ward-bed-panel"
            onClick={() => retry()}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
          >
            Thử lại
          </button>
        </div>
      ) : null}
      {/* dot-3090 (pilot vòng 61/100): Sett.API tắt/shed -> BFF
          degrade 200 rỗng + notice; hiện ghi chú thân thiện
          (không alert đỏ 502), nhãn đếm vẫn Chưa xác định phía
          trên/dưới, khu + quan hệ BaseAPI vẫn hiện thật. */}
      {settNotice && !settError ? (
        <div
          data-testid="ward-bed-sett-notice"
          role="note"
          className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4"
        >
          <p className="text-sm font-semibold text-amber-900">
            Chưa xác định bệnh nhân nội trú — Sett.API đang không khả dụng
          </p>
          <p className="mt-1 text-sm text-amber-800">{settNotice}</p>
          <button
            type="button"
            id="ward-bed-sett-retry-btn"
            aria-controls="ward-bed-panel"
            onClick={() => retry('ward-bed-sett-retry-btn')}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-amber-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-800"
          >
            Thử lại
          </button>
        </div>
      ) : null}
      {/* Chọn khu */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label htmlFor="ward-bed-area" className="text-sm font-semibold text-slate-900">
          Khu bệnh
        </label>
        <select
          id="ward-bed-area"
          data-testid="area-select"
          value={effectiveSelectedArea}
          disabled={areaError !== null || areaCounts.length === 0}
          aria-describedby={areaError ? 'ward-bed-area-error' : 'ward-bed-count'}
          onChange={(e) => {
            setSelectedArea(e.target.value);
            setSelectedZyh(null);
          }}
          className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-sm"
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
        {areaError ? (
          <p data-testid="area-widgets-unavailable" className="text-sm font-medium text-slate-700">
            Chưa xác định khu bệnh — chưa tải được từ BaseAPI (không phải rỗng thật).
          </p>
        ) : areaCounts.length === 0 ? (
          <p data-testid="area-widgets-empty" className="text-sm font-medium text-slate-700">
            Chưa có khu bệnh nào.
          </p>
        ) : (
          areaCounts.map(({ area, count }) => (
            <div
              key={area.bqCode}
              data-testid={`area-widget-${area.bqCode ?? ''}`}
              className="rounded-2xl border border-[#BFE0F0] bg-gradient-to-br from-white to-[#EAF4FA] p-4 text-slate-900 shadow-sm ring-1 ring-[#073B5C]/10"
            >
              <p className="text-base font-bold text-slate-950">
                {displayText(area.bqmc)}
              </p>
              <p className="mt-1 text-sm text-slate-700">
                Mã khu:{' '}
                <span className="inline-block rounded-md bg-[#073B5C] px-2 py-0.5 font-mono text-xs font-bold text-white">{displayText(area.bqCode)}</span>
              </p>
              <p className="mt-2 text-sm text-slate-800">
                Giường đang có BN:{' '}
                <strong className="text-base font-extrabold text-[#073B5C]">{settUnknown ? 'Chưa xác định (Sett.API không khả dụng)' : count}</strong>
              </p>
              <p className="mt-1 text-sm text-slate-700">
                Tổng số giường: <strong className="font-semibold text-slate-900">Chưa có dữ liệu (không có API đọc)</strong>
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
          className={`inline-flex min-h-[44px] items-center rounded-md px-3 py-2 text-sm font-medium ${
            tab === 'giuong' ? 'bg-[#073B5C] text-white shadow-md ring-1 ring-[#052A42]/30' : 'border border-[#7FB3D1] bg-white text-[#073B5C] shadow-sm hover:bg-[#EAF4FA]'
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
          className={`inline-flex min-h-[44px] items-center rounded-md px-3 py-2 text-sm font-medium ${
            tab === 'cho-xep' ? 'bg-[#073B5C] text-white shadow-md ring-1 ring-[#052A42]/30' : 'border border-[#7FB3D1] bg-white text-[#073B5C] shadow-sm hover:bg-[#EAF4FA]'
          }`}
        >
          Chờ xếp giường
        </button>
      </div>

      {tab === 'giuong' ? (
        <div id="ward-bed-panel-giuong" role="tabpanel" aria-labelledby="ward-bed-tab-giuong" className="mt-4">
          <h2 className="border-l-4 border-[#0A4D73] pl-3 text-lg font-bold tracking-tight text-slate-950">Giường đang có bệnh nhân — {selectedAreaName}</h2>
          {/* dot-2904 (review160 X-36): nhãn đếm đúng scope khu
              đang chọn — nhãn toàn trang ward-bed-count không đổi
              khi đổi khu nên sweep không phân biệt được scope;
              rỗng thật của khu hiện Tổng 0 tại đây. */}
          <p data-testid="ward-bed-area-count" className="mt-1 text-sm text-slate-700">
            {settUnknown ? (
              <>Chưa xác định tổng số giường đang có bệnh nhân — Sett.API không khả dụng, chưa đo được — {selectedAreaName}</>
            ) : (
              <>Tổng {bedCells.length} giường đang có bệnh nhân — {selectedAreaName}</>
            )}
          </p>
          <p className="mt-1 text-sm text-slate-700">
            Chỉ hiện giường đang có bệnh nhân (đếm từ Sett.API API gốc). Các trạng thái
            khác chưa có dữ liệu — xem chú thích trạng thái bên dưới, không tạo ô giường trống giả.
          </p>
          {settUnknown ? (
            <p data-testid="bed-grid-unavailable" className="mt-4 rounded-2xl border border-slate-300 bg-slate-50 p-4 text-sm font-medium text-slate-800">
              Chưa xác định giường đang có bệnh nhân — Sett.API không khả dụng, chưa đo được (không phải khu rỗng thật).
            </p>
          ) : bedCells.length === 0 ? (
            <p data-testid="bed-grid-empty" className="mt-4 rounded-2xl border border-slate-300 bg-slate-50 p-4 text-sm font-medium text-slate-800">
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
                  className={`min-h-[44px] rounded-2xl border p-4 text-left text-slate-900 shadow-sm transition hover:shadow-md ${
                    selectedZyh === cell.zyh
                      ? 'border-[#0A4D73] bg-[#DCEFF7] ring-2 ring-[#0A4D73]'
                      : 'border-[#BFE0F0] bg-gradient-to-br from-white to-[#F4F9FC] hover:border-[#0A4D73]'
                  }`}
                >
                  <span className="block text-xl font-extrabold tracking-tight text-slate-950">Giường {cell.cw}</span>
                  {/* dot-2040: tên BN truncate trong ô giường — title hiện đủ tên, không cắt im lặng. */}
                  <span className="mt-1 block truncate text-sm text-slate-700" title={displayText(cell.xm)}>{displayText(cell.xm)}</span>
                  <span data-bed-status="occupied" className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#0A4D73] px-2.5 py-1 text-xs font-bold text-white shadow-sm ring-1 ring-[#073B5C]/30">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-white" />
                    Đang có BN
                  </span>
                  <span className="mt-2 block text-xs font-medium text-slate-700">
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
              className="mt-4 rounded-2xl border border-[#9CCBE4] bg-[#EAF4FA] p-4 text-slate-900 shadow-sm"
            >
              <h3 id="ward-bed-patient-summary-heading" className="text-base font-bold text-slate-950">
                Tóm tắt đợt nằm viện — {displayText(selectedPatient.xm)}
              </h3>
              <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-slate-700">Số nội trú</dt>
                  <dd className="font-mono font-bold text-slate-950">{displayText(selectedPatient.zyh)}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Số thẻ</dt>
                  <dd className="font-mono font-bold text-slate-950">{displayText(selectedPatient.kh)}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Khu bệnh</dt>
                  <dd className="font-bold text-slate-950">{displayText(selectedPatient.bqmc)}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Giường</dt>
                  <dd className="font-mono font-bold text-slate-950">{displayText(selectedPatient.cw)}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Ngày vào viện</dt>
                  <dd className="font-medium text-slate-900">{formatCellValue(selectedPatient.ryrq, 'ryrq')}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Ngày xuất viện (nếu có)</dt>
                  <dd className="font-medium text-slate-900">{formatCellValue(selectedPatient.cyrq, 'cyrq')}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Số ngày nằm viện</dt>
                  <dd className="font-bold text-slate-950">{displayText(selectedPatient.zyts)}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Loại bệnh nhân</dt>
                  <dd className="font-bold text-slate-950">{displayText(selectedPatient.brxzmc)}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Tuổi</dt>
                  <dd className="font-bold text-slate-950">{displayText(selectedPatient.nl)}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Giới tính</dt>
                  <dd className="font-bold text-slate-950">{displayText(selectedPatient.xb)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-slate-700">
                Nguồn: Sett.API API gốc. Tên bệnh nhân giữ nguyên giá trị gốc chưa dịch.
                Trang tóm tắt đầy đủ nằm ở cổng Sett — cổng này chỉ hiện tóm tắt tại chỗ từ dữ liệu đã có.
              </p>
            </section>
          ) : null}

          {/* Chú thích trạng thái giường */}
          <div className="mt-6 rounded-2xl border border-[#BFE0F0] bg-gradient-to-br from-white to-[#F4F9FC] p-4 text-slate-900 shadow-sm">
            <h3 className="text-sm font-bold text-slate-950">Trạng thái giường — 5 trạng thái chuẩn</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-slate-800">
              {BED_STATUSES.map((s) => (
                <li key={s.key}>
                  <strong className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${s.hasData ? 'bg-[#0A4D73] text-white ring-[#073B5C]/30' : 'bg-slate-200 text-slate-900 ring-slate-400/60'}`}>{s.label}</strong>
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
          <h2 className="border-l-4 border-[#0A4D73] pl-3 text-lg font-bold tracking-tight text-slate-950">Chờ xếp giường</h2>
          {/* dot-2904 (review160 X-36): chưa có endpoint đọc yêu
              cầu giường -> nhãn đếm ghi chưa xác định, không
              Tổng 0/rỗng giả như đã đo được danh sách chờ. */}
          <p data-testid="ward-bed-waiting-count" className="mt-1 text-sm text-slate-700">
            Chưa xác định tổng số chờ xếp giường — chưa có điểm cuối đọc yêu cầu giường.
          </p>
          <p data-testid="waiting-empty" className="mt-4 rounded-2xl border border-slate-300 bg-slate-50 p-4 text-sm font-medium text-slate-800">
            Chưa có dữ liệu — không có điểm cuối yêu cầu giường. Danh sách chờ xếp giường sẽ hiện ở đây
            khi có điểm cuối đọc yêu cầu giường.
          </p>
        </div>
      )}

      {/* Quan hệ khoa–khu */}
      <h2 className="mt-8 border-l-4 border-[#0A4D73] pl-3 text-lg font-bold tracking-tight text-slate-950">Khu theo khoa</h2>
      <p className="mt-1 text-sm text-slate-700">
        Quan hệ khoa — khu bệnh —{' '}
        {/* dot-2913 (review161 X-36): đếm quan hệ có testid + Tổng
            riêng, không conflated với nhãn giường cùng trang. */}
        <span data-testid="ward-bed-relations-count" aria-live="polite">
          {relationsError ? (
            <>Chưa xác định tổng số dòng quan hệ khoa–khu — chưa tải được từ BaseAPI</>
          ) : (
            <>Tổng {relationRows.length} dòng quan hệ khoa–khu</>
          )}
        </span>{' '}
        (BaseAPI{' '}
        API gốc). API gốc chỉ nhận mã tổ chức nên bảng liệt kê toàn bộ quan hệ của
        tổ chức hiện tại — không lọc được theo khoa (lệch của nhà cung cấp gốc đã xác nhận từ mã nguồn).
      </p>
      {relationsError ? (
        <p data-testid="relations-unavailable" className="mt-4 text-sm text-slate-700">
          Chưa xác định quan hệ khoa–khu — chưa tải được từ BaseAPI (không phải rỗng thật).
        </p>
      ) : relationRows.length === 0 ? (
        <p data-testid="relations-empty" className="mt-4 text-sm text-slate-700">
          Chưa có quan hệ khoa–khu nào.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#BFE0F0] bg-white shadow-sm" tabIndex={0} role="region" aria-label="Bảng danh sách quan hệ khu theo khoa (cuộn ngang)">
          <table data-testid="relations-table" aria-label="Danh sách quan hệ khu theo khoa" className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#073B5C] text-left text-white">
                <th scope="col" className="bg-[#073B5C] px-4 py-3 font-bold text-white">Mã khoa</th>
                <th scope="col" className="bg-[#073B5C] px-4 py-3 font-bold text-white">Tên khoa</th>
                <th scope="col" className="bg-[#073B5C] px-4 py-3 font-bold text-white">Mã khu</th>
                <th scope="col" className="bg-[#073B5C] px-4 py-3 font-bold text-white">Tên khu bệnh</th>
              </tr>
            </thead>
            <tbody>
              {relationRows.map((r) => (
                <tr key={JSON.stringify([r.ks, r.bq])} className="border-t border-[#DCEFF7] bg-white text-slate-900 odd:bg-[#EAF4FA]/70">
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">{r.ks ?? '—'}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.ksmc ?? '—'}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">{r.bq ?? '—'}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.bqmc ?? '—'}</td>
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
