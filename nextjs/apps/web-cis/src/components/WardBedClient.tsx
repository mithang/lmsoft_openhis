'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  areaCodeValue,
  areaOptionsFromAreas,
  filterRelationsByArea,
  filterRelationsByKeyword,
  groupRelationsByArea,
  orphanRelations,
  type PatiArea,
  type WardDeptRelation,
} from '@/lib/ward-bed';
import { displayText, errorText, foundFlagConsistent, objectRows } from '@/lib/text-normalize';
// dot-1892: ô tên/mã thô (bqmc/ksmc/ks/bq) cùng họ
// normalizeYplxCode; boolean/mảng sai kiểu hiện '—' thay 'Có'/'k, n',
// tên/mã thật kể cả mã số 0 giữ nguyên (không ô boolean thật).
import { normalizeYplxCode } from '@/lib/drug-usage-dict';

/**
 * Khu bệnh / quan hệ khoa–khu — client CHỈ ĐỌC (dot-117 #130, CIS).
 * Dữ liệu thật qua BFF `GET /api/quan-ly-giuong` (BaseAPI
 * GetsysPatiAreaList + GetsysWardDeptRelation, app-token).
 * KHÔNG hiện tổng số giường / giường trống / giường đã dùng: API không
 * trả các số đó, không suy diễn. Không nút chuyển/thêm/sửa giường
 * (thao tác ghi chờ quyết #1).
 */

interface BffResponse {
  ok: boolean;
  found?: boolean;
  data?: { areas: PatiArea[]; relations: WardDeptRelation[] };
  error?: string;
}

async function fetchWardBed(): Promise<{ areas: PatiArea[]; relations: WardDeptRelation[] }> {
  const res = await fetch('/api/quan-ly-giuong');
  const json = (await res.json().catch(() => null)) as BffResponse | null;
  if (
    !res.ok ||
    json?.ok !== true ||
    !json.data ||
    !Array.isArray(json.data.areas) ||
    !Array.isArray(json.data.relations)
  ) {
    throw new Error(errorText('Không tải được khu bệnh / quan hệ khoa–khu', json?.error));
  }
  // dot-1881: route trả found = có khu hoặc có quan hệ, nhưng client
  // từng bỏ qua cờ (họ dot-1811/1816) — found:false/'false'/thiếu kèm
  // dòng vẫn hiện như tìm thấy, found:true rỗng lại báo chưa có khu
  // thay vì sai shape. Xét theo dòng object thật như dot-1816:
  // areas [null] + found:true là sai shape, fail-closed.
  const areas = objectRows<PatiArea>(json.data.areas);
  const relations = objectRows<WardDeptRelation>(json.data.relations);
  if (!foundFlagConsistent(json.found, areas.length > 0 || relations.length > 0)) {
    throw new Error(errorText('Không tải được khu bệnh / quan hệ khoa–khu', json?.error));
  }
  return { areas, relations };
}

// dot-1662: mã khu thật có thể là 'all' — dùng '' cho tất cả
// như các selector khác, không va chạm sentinel.
const ALL_AREAS = '';

export function WardBedClient() {
  const [areas, setAreas] = useState<PatiArea[]>([]);
  const [relations, setRelations] = useState<WardDeptRelation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedArea, setSelectedArea] = useState<string>(ALL_AREAS);
  const [keyword, setKeyword] = useState('');

  // dot-1631: tải đầu + nút thử lại dùng chung seq — response cũ về
  // muộn không ghi đè, và load() sau unmount không setState nữa.
  const seqRef = useRef(0);
  async function load() {
    const seq = ++seqRef.current;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchWardBed();
      if (seq !== seqRef.current) return;
      setAreas(objectRows<PatiArea>(data.areas));
      setRelations(objectRows<WardDeptRelation>(data.relations));
    } catch (e) {
      if (seq === seqRef.current) {
        setLoadError(friendlyErrorMessage(e, 'Lỗi máy chủ'));
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    return () => {
      seqRef.current += 1;
    };
    // dot-2005: bỏ comment disable exhaustive-deps — repo không có
    // plugin react-hooks nên disable rule không tồn tại làm build
    // lint đỏ. Dep cố ý []: chỉ tải lần mount, load tạo lại mỗi
    // render nên thêm vào dep sẽ tải lặp.
  }, []);

  // dot-1640: khu đã chọn không còn sau thử lại tải từng lọc rỗng
  // trong khi select hiện 'Tất cả các khu'.
  useEffect(() => {
    if (
      selectedArea !== ALL_AREAS &&
      areas.length > 0 &&
      !areas.some((a) => areaCodeValue(a.bqCode) === selectedArea)
    ) {
      setSelectedArea(ALL_AREAS);
    }
  }, [areas, selectedArea]);
  const grouped = useMemo(() => groupRelationsByArea(areas, relations), [areas, relations]);
  const orphans = useMemo(() => orphanRelations(areas, relations), [areas, relations]);
  const visibleRelations = useMemo(
    () =>
      filterRelationsByKeyword(
        filterRelationsByArea(relations, selectedArea === ALL_AREAS ? null : selectedArea),
        keyword,
      ),
    [relations, selectedArea, keyword],
  );

  if (loading) {
    return (
      <p data-testid="ward-bed-loading" className="mt-4 text-sm text-slate-600">
        Đang tải khu bệnh…
      </p>
    );
  }

  if (loadError) {
    return (
      <div data-testid="ward-bed-error" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4">
        <p className="text-sm font-semibold text-red-800">Không tải được khu bệnh</p>
        <p className="mt-1 text-sm text-red-700">{loadError}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-3 rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
        >
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label htmlFor="ward-bed-area" className="text-sm font-medium text-slate-700">
          Khu bệnh
        </label>
        <select
          name="area"
          aria-label="Khu bệnh"
          id="ward-bed-area"
          data-testid="area-select"
          value={selectedArea}
          onChange={(e) => setSelectedArea(e.target.value)}
          className="max-w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value={ALL_AREAS}>Tất cả các khu</option>
          {/* dot-1958: dedupe option trùng mã đệm/không mã (thẻ khu dưới vẫn mọi dòng). */}
          {areaOptionsFromAreas(areas).map((o, oi) => (
            <option key={`${o.code}-${oi}`} value={o.code} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <label htmlFor="ward-bed-keyword" className="text-sm font-medium text-slate-700">
          Tìm khoa / khu
        </label>
        <input
          name="keyword"
          aria-label="Tìm khoa / khu"
          id="ward-bed-keyword"
          data-testid="keyword-input"
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Mã hoặc tên khoa, khu…"
          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 sm:max-w-xs"
        />
        <span className="text-sm text-slate-600">
          {areas.length} khu bệnh · {relations.length} quan hệ khoa–khu
        </span>
      </div>

      {/* Thẻ từng khu + khoa thuộc khu */}
      <div data-testid="area-widgets" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {areas.length === 0 ? (
          <p data-testid="area-widgets-empty" className="text-sm text-slate-600">
            Chưa có khu bệnh nào (dữ liệu thật từ hệ thống gốc, không phải lỗi tải).
          </p>
        ) : (
          grouped.map(({ area, relations: depts }, areaIndex) => (
            <div
              key={`${area.bqId ?? areaCodeValue(area.bqCode) ?? ''}-${areaIndex}`}
              data-testid={`area-widget-${areaCodeValue(area.bqCode)}`}
              className="rounded-md border border-slate-200 bg-white p-4"
            >
              <p className="text-base font-semibold text-slate-900">{displayText(normalizeYplxCode(area.bqmc))}</p>
              <p className="mt-1 text-sm text-slate-600">
                Mã khu: <span className="font-mono">{areaCodeValue(area.bqCode) || '—'}</span>
              </p>
              <p className="mt-2 text-sm text-slate-900">
                Khoa thuộc khu: <strong>{depts.length}</strong>
              </p>
              {depts.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600">Chưa có khoa nào gắn với khu này.</p>
              ) : (
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {depts.map((r, i) => (
                    <li key={`${r.ks ?? ''}-${i}`}>
                      {displayText(normalizeYplxCode(r.ksmc))} (<span className="font-mono">{displayText(normalizeYplxCode(r.ks))}</span>)
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-sm text-slate-600">
                Tổng số giường / giường trống: <strong>chưa có dữ liệu (API không trả)</strong>
              </p>
            </div>
          ))
        )}
      </div>

      {orphans.length > 0 ? (
        <p data-testid="orphan-note" className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Có {orphans.length} quan hệ khoa–khu thuộc mã khu không nằm trong danh sách khu bệnh ở trên — hiện
          nguyên trong bảng dưới, không tự ghép vào khu khác.
        </p>
      ) : null}

      {/* Bảng quan hệ khoa–khu */}
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Quan hệ khoa – khu bệnh</h2>
      <p className="mt-1 text-sm text-slate-600">
        {visibleRelations.length}/{relations.length} dòng (dữ liệu thật từ hệ thống gốc).
        Hệ thống gốc chỉ nhận mã tổ chức nên bảng liệt kê toàn bộ quan hệ của
        tổ chức hiện tại; lọc theo khu/từ khóa thực hiện tại trang này.
      </p>
      {visibleRelations.length === 0 ? (
        <p data-testid="relations-empty" className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Không có quan hệ khoa–khu nào khớp bộ lọc hiện tại.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table
            data-testid="relations-table"
            aria-label="Danh sách quan hệ khoa theo khu bệnh"
            className="w-full border-collapse text-sm"
          >
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th className="px-4 py-3 font-semibold">Mã khoa</th>
                <th className="px-4 py-3 font-semibold">Tên khoa</th>
                <th className="px-4 py-3 font-semibold">Mã khu</th>
                <th className="px-4 py-3 font-semibold">Tên khu bệnh</th>
              </tr>
            </thead>
            <tbody>
              {visibleRelations.map((r, i) => (
                <tr key={`${r.ks ?? ''}-${r.bq ?? ''}-${i}`} className="border-t border-slate-200">
                  <td className="px-4 py-3 font-mono">{displayText(normalizeYplxCode(r.ks))}</td>
                  <td className="px-4 py-3">{displayText(normalizeYplxCode(r.ksmc))}</td>
                  <td className="px-4 py-3 font-mono">{displayText(normalizeYplxCode(r.bq))}</td>
                  <td className="px-4 py-3">{displayText(normalizeYplxCode(r.bqmc))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div data-testid="blocked-write-panel" className="mt-8 rounded-md border border-amber-200 bg-amber-50 p-4">
        <h3 className="text-sm font-semibold text-amber-900">
          Chuyển giường / thêm sửa giường / mức phí giường — chưa mở
        </h3>
        <p className="mt-1 text-sm text-amber-800">
          Đây là thao tác <strong>ghi</strong> (bảo trì giường / mức phí giường ở hệ thống nội trú gốc) — cần quyết mở
          khóa ghi riêng; cột số giường còn thiếu cũng là quyết chờ người dùng. Trang này chỉ đọc khu bệnh và quan hệ
          khoa–khu từ hệ thống gốc, không có nút thực hiện các thao tác trên. Tên khu/khoa giữ nguyên giá trị hệ thống gốc trả
          về, không tự dịch.
        </p>
      </div>
    </div>
  );
}
