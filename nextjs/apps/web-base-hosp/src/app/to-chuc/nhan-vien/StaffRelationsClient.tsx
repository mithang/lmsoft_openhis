'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  defaultOrganizeId,
  fetchOrganizeOptions,
  fetchRelation,
  fetchStaffOptions,
  needsClearConfirm,
  RELATION_SPECS,
  saveRelation,
  type OrganizeOption,
  type RelationKind,
  type RelationOption,
  type StaffOption,
  type StaffRelationsFetch,
} from './staff-relations';
import { StaffSignaturePreview } from './StaffSignaturePreview';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2747 X-36

/**
 * dot-2402 (A205/A206/A209/A214/A218/A219/A220/A221): 3 nút gốc
 * Staff/Index — "Vị trí nhân viên" (Duties), "Thông tin khu bệnh"
 * (WardInfo), "Thông tin phòng khám" (ConsultInfo, ksCode =
 * DepartmentCode của nhân viên) — bản Next dạng panel trên trang
 * nhân viên: chọn 1 nhân viên, mỗi mục checkbox dữ liệu hiệu lực
 * với trạng thái đang liên kết (checkstate>0), bấm lưu mới ghi
 * UpdateStaffDuty/UpdateStaffWard/UpdateStaffConsult {keyValue,
 * dutyList/wardList/zsCode csv} qua BFF /api/base; bỏ tích hết =
 * xóa hết liên kết như gốc (có hỏi xác nhận). Chưa nạp thành công /
 * nạp lỗi / danh sách rỗng (gốc trả [] cả khi nhân viên sai lẫn khi
 * chưa có dữ liệu hiệu lực) thì khóa nút lưu, không lưu mù.
 * dot-2412: thêm chọn Cơ sở như DDL gốc Staff/Index
 * (_OrganizeIdDDLToolbarSearchView, cây con của org quyền) vì
 * lưới gốc lọc nhân viên theo OrganizeId đã chọn — thiếu DDL thì
 * select khóa ở org phiên (top) và thiếu nhân viên cơ sở con.
 * Select/input w-full max-w-full min-w-0 trong khung flex
 * min-w-0, không để bề rộng nội tại theo option dài nhất tràn
 * ngang mobile (overflow 26px verify389).
 */

const browserFetch: StaffRelationsFetch = (input, init) => fetch(input, init);

type RelationState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; options: RelationOption[]; initial: string[] };

function errText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'Không gọi được API gốc';
}

const RELATION_HINTS: Record<RelationKind, string> = {
  duty: 'Vị trí hiệu lực của hệ thống; tích các vị trí của nhân viên rồi lưu. Bỏ tích hết và lưu sẽ xóa toàn bộ vị trí.',
  ward: 'Khu bệnh hiệu lực của tổ chức; tích các khu bệnh nhân viên phụ trách rồi lưu. Bỏ tích hết và lưu sẽ xóa toàn bộ liên kết.',
  consult:
    'Phòng khám hiệu lực thuộc khoa của nhân viên (mã khoa lấy từ hồ sơ nhân viên như hệ thống gốc); tích các phòng khám rồi lưu.',
};

function RelationSection({
  kind,
  staff,
}: {
  kind: RelationKind;
  staff: StaffOption;
}) {
  const spec = RELATION_SPECS[kind];
  const [state, setState] = useState<RelationState>({ kind: 'loading' });
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  // dot-2805 (review145 X-21): nút lưu trước khóa disabled khi
  // chưa nạp/rỗng — không tới được để biết vì sao. Nay chỉ khóa
  // khi đang lưu; bấm khi bị chặn thì lỗi inline gắn section
  // mục + focus section + nút describedby (GOV.UK/NHS,
  // dot-2623/2799), POST vẫn fail-closed.
  const [blockedError, setBlockedError] = useState(false);
  const requestRef = useRef(0);
  // dot-2823 (review148 X-21): nút Lưu disabled={saving} (kèm
  // nạp lại sau lưu) và nút Tải lại unmount cùng nhánh lỗi làm
  // focus rơi BODY suốt chu kỳ, xong không ai trả — pending
  // {gốc, kề, panel} + armed gate theo chu kỳ busy thật, chỉ
  // trả khi focus đã rơi BODY (mẫu dot-2752/2811).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    const busy = saving || state.kind === 'loading';
    if (busy) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [saving, state.kind]);

  const load = useCallback(async () => {
    const token = ++requestRef.current;
    setBlockedError(false);
    setState({ kind: 'loading' });
    setSelected([]);
    setMessage('');
    setSaveError('');
    try {
      const data = await fetchRelation(browserFetch, kind, staff);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', options: data.options, initial: data.selected });
      setSelected(data.selected);
    } catch (e) {
      if (requestRef.current !== token) return;
      setState({ kind: 'error', message: errText(e) });
    }
  }, [kind, staff]);

  useEffect(() => {
    void load();
  }, [load]);

  // dot-2805: nạp xong sau lỗi chặn lưu thì xóa lỗi cũ.
  useEffect(() => {
    if (blockedError && state.kind === 'loaded' && state.options.length > 0) {
      setBlockedError(false);
      setSaveError((prev) => (prev.startsWith('Chưa thể lưu:') ? '' : prev));
    }
  }, [blockedError, state]);

  const toggle = (code: string, checked: boolean) => {
    setSelected((prev) =>
      checked ? [...prev.filter((c) => c !== code), code] : prev.filter((c) => c !== code),
    );
    setMessage('');
    setSaveError('');
  };

  const canSave =
    state.kind === 'loaded' && state.options.length > 0 && !saving;

  const onSave = async () => {
    if (saving) return;
    if (state.kind !== 'loaded' || !canSave) {
      setSaveError(
        state.kind === 'loaded'
          ? 'Chưa thể lưu: danh sách liên kết rỗng, chưa có dữ liệu hiệu lực để lưu.'
          : `Chưa thể lưu: ${spec.title.toLowerCase()} chưa tải thành công.`,
      );
      setBlockedError(true);
      requestAnimationFrame(() =>
        document.getElementById(`staff-relation-${kind}-panel`)?.focus(),
      );
      return;
    }
    setBlockedError(false);
    if (needsClearConfirm(state.initial, selected) && !window.confirm(spec.clearText)) {
      return;
    }
    pendingFocusRef.current = { id: `staff-relation-${kind}-save-btn`, fallbackId: `staff-relation-${kind}-reload-btn`, panelId: `staff-relation-${kind}-panel` };
    const token = ++requestRef.current;
    setSaving(true);
    setMessage('');
    setSaveError('');
    try {
      await saveRelation(browserFetch, kind, staff.id, state.options, selected);
    } catch (e) {
      if (requestRef.current === token) setSaveError(errText(e));
      setSaving(false);
      return;
    }
    // Lưu xong nạp lại để hiện đúng trạng thái đã ghi.
    try {
      const fresh = await fetchRelation(browserFetch, kind, staff);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', options: fresh.options, initial: fresh.selected });
      setSelected(fresh.selected);
      setMessage('Thao tác thành công.');
    } catch (e) {
      if (requestRef.current !== token) return;
      setState({
        kind: 'error',
        message: `Đã lưu nhưng tải lại trạng thái thất bại: ${errText(e)}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const headingId = `staff-relation-${kind}-heading`;
  return (
    <section
      id={`staff-relation-${kind}-panel`}
      tabIndex={-1}
      aria-busy={saving || state.kind === 'loading'}
      aria-labelledby={headingId}
      aria-describedby={
        blockedError ? `staff-relation-${kind}-save-error` : undefined
      }
      className="mt-4 rounded-md border border-slate-200 p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60"
    >
      <h3 id={headingId} className="text-base font-semibold text-slate-900 text-lg font-extrabold tracking-tight">
        {spec.title}
      </h3>
      <p className="mt-1 text-sm text-slate-600">{RELATION_HINTS[kind]}</p>
      {kind === 'consult' && !staff.departmentCode ? (
        <p className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 rounded-2xl border-l-4 border-l-amber-500 shadow-sm text-sm text-amber-900">
          Nhân viên chưa có mã khoa trong hồ sơ — danh sách phòng khám theo khoa có
          thể rỗng như hệ thống gốc. Gán khoa cho nhân viên ở mục quản trị phía trên
          rồi chọn lại.
        </p>
      ) : null}

      {/* dot-2747 (review136 X-36): nhãn đếm bền vững từng mục
          liên quan — loading/lỗi chưa xác định, rỗng thật Tổng 0
          cạnh câu rỗng nguyên văn, legend "đã chọn" giữ nguyên.
          Không aria-live (status/alert đã announce). */}
      <p className="mt-3 text-sm text-slate-600" data-testid={`staff-relation-${kind}-count`}>
        {pagedCountStateLabel({
          loading: state.kind === 'loading',
          error: state.kind === 'error' ? state.message : '',
          total: state.kind === 'loaded' ? state.options.length : null,
          unit: spec.title.toLowerCase(),
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>

      {state.kind === 'loading' ? (
        <p role="status" className="mt-3 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải {spec.title.toLowerCase()}…</p>
      ) : null}

      {state.kind === 'error' ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm">
          <p className="text-sm text-red-700">
            Không tải được {spec.title.toLowerCase()}: {state.message}
          </p>
          <button
            type="button"
            id={`staff-relation-${kind}-reload-btn`}
            aria-controls={`staff-relation-${kind}-panel`}
            disabled={saving}
            onClick={() => {
              pendingFocusRef.current = { id: `staff-relation-${kind}-reload-btn`, fallbackId: `staff-relation-${kind}-save-btn`, panelId: `staff-relation-${kind}-panel` };
              void load();
            }}
            className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800 disabled:bg-slate-400"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      {state.kind === 'loaded' ? (
        state.options.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Không có dữ liệu hiệu lực nào để liên kết với nhân viên này (hệ thống gốc
            trả danh sách rỗng). Chưa thể lưu từ trạng thái này.
          </p>
        ) : (
          <fieldset className="mt-3">
            <legend className="text-sm font-medium text-slate-700">
              {spec.title} <span aria-live="polite">({selected.length}/{state.options.length} đã chọn)</span>
            </legend>
            <div tabIndex={0} role="region" aria-label={`${spec.title} (cuộn dọc)`} className="mt-2 max-h-96 overflow-y-auto rounded-md border border-slate-200 p-3 rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-inner shadow-sm">
              <ul className="space-y-2">
                {state.options.map((o) => (
                  <li key={o.code}>
                    <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-900">
                      <input
                        type="checkbox"
                        checked={selected.includes(o.code)}
                        disabled={saving}
                        onChange={(e) => toggle(o.code, e.target.checked)}
                        className="h-11 w-11 shrink-0 p-2.5"
                      />
                      <span>{o.name}</span>
                      <span className="font-mono text-xs text-slate-500">
                        {o.sub || o.code}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </fieldset>
        )
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          id={`staff-relation-${kind}-save-btn`}
          aria-controls={`staff-relation-${kind}-panel`}
          data-testid={`staff-relation-${kind}-save`}
          disabled={saving}
          aria-describedby={saveError ? `staff-relation-${kind}-save-error` : undefined}
          onClick={() => void onSave()}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] disabled:bg-slate-400"
        >
          {saving ? 'Đang lưu…' : `Lưu ${spec.title.toLowerCase()}`}
        </button>
        <span aria-live="polite" className="text-sm text-green-700">
          {message}
        </span>
        {saveError ? (
          <span
            id={`staff-relation-${kind}-save-error`}
            role="alert"
            className="text-sm text-red-700"
          >
            {saveError}
          </span>
        ) : null}
      </div>
    </section>
  );
}

export function StaffRelationsClient() {
  const [staffList, setStaffList] = useState<StaffOption[] | null>(null);
  // dot-2663 X-36: null = chưa xác định tổng (đầu/lỗi), khác 0 thật.
  const [records, setRecords] = useState<number | null>(null);
  const [listError, setListError] = useState('');
  // dot-2651 X-36: đang tìm lọc mới thì ẩn nhãn đếm của lọc cũ
  // (giữ list cũ để không mất lựa chọn/panel quan hệ).
  const [listLoading, setListLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [staffId, setStaffId] = useState('');
  const [orgList, setOrgList] = useState<OrganizeOption[] | null>(null);
  const [organizeId, setOrganizeId] = useState('');
  const [orgError, setOrgError] = useState('');
  const requestRef = useRef(0);

  const loadStaff = useCallback(async (kw: string, orgId: string) => {
    const token = ++requestRef.current;
    setListLoading(true);
    setListError('');
    try {
      const data = await fetchStaffOptions(browserFetch, kw, orgId);
      if (requestRef.current !== token) return;
      setStaffList(data.options);
      setRecords(data.records);
      setStaffId((prev) =>
        data.options.some((s) => s.id === prev) ? prev : '',
      );
    } catch (e) {
      if (requestRef.current !== token) return;
      setStaffList(null);
      setRecords(null); // dot-2663: lỗi tải không giữ tổng của lọc trước
      setListError(errText(e));
    } finally {
      if (requestRef.current === token) setListLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // DDL cơ sở gốc nạp trước, mặc định gốc cây (org quyền);
      // nạp lỗi thì vẫn hiện nhân viên phạm vi phiên kèm lỗi
      // tường minh, không giấu việc chưa chọn được cơ sở con.
      let defaultOrg = '';
      try {
        const orgs = await fetchOrganizeOptions(browserFetch);
        if (cancelled) return;
        setOrgList(orgs);
        defaultOrg = defaultOrganizeId(orgs);
        setOrganizeId(defaultOrg);
      } catch (e) {
        if (cancelled) return;
        setOrgList([]);
        setOrgError(errText(e));
      }
      if (!cancelled) void loadStaff('', defaultOrg);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadStaff]);

  const staff = (staffList ?? []).find((s) => s.id === staffId) ?? null;

  return (
    <section
      aria-labelledby="staff-relations-heading"
      className="mt-6 rounded-md border border-slate-200 bg-white p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60"
    >
      <h2 id="staff-relations-heading" className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">
        Vị trí / Khu bệnh / Phòng khám của nhân viên
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Đúng 3 thao tác gốc trên danh sách nhân viên: chọn một nhân viên rồi tích
        vị trí, khu bệnh và phòng khám liên kết. Phòng khám lấy theo khoa của nhân
        viên.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-64 max-w-full">
          <label
            htmlFor="staff-relations-organize"
            className="text-sm font-medium text-slate-700"
          >
            Cơ sở
          </label>
          <select
            id="staff-relations-organize"
            data-testid="staff-relations-organize"
            value={organizeId}
            disabled={orgList === null || orgList.length === 0}
            onChange={(e) => {
              setOrganizeId(e.target.value);
              setStaffId('');
              void loadStaff(keyword, e.target.value);
            }}
            className="mt-1 block min-h-[44px] w-full max-w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100"
          >
            {orgList === null ? (
              <option value="">Đang tải danh sách cơ sở…</option>
            ) : orgList.length === 0 && orgError ? (
              // dot-2663 X-36: lỗi tải cơ sở khác rỗng thật đã xác nhận.
              <option value="">Chưa xác định được danh sách cơ sở — đang theo cơ sở của phiên đăng nhập</option>
            ) : orgList.length === 0 ? (
              <option value="">Cơ sở của phiên đăng nhập</option>
            ) : (
              orgList.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.parentId ? `— ${o.name}` : o.name}
                </option>
              ))
            )}
          </select>
        </div>
        <div className="min-w-0 flex-1 basis-48 max-w-full sm:max-w-64">
          <label
            htmlFor="staff-relations-keyword"
            className="text-sm font-medium text-slate-700"
          >
            Tìm nhân viên
          </label>
          <input
            id="staff-relations-keyword"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void loadStaff(keyword, organizeId);
            }}
            placeholder="Mã / họ tên"
            className="mt-1 block min-h-[44px] w-full max-w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadStaff(keyword, organizeId)}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-slate-700 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Tìm kiếm
        </button>
        <div className="min-w-0 flex-1 basis-64 max-w-full">
          <label
            htmlFor="staff-relations-staff"
            className="text-sm font-medium text-slate-700"
          >
            Nhân viên
          </label>
          <select
            id="staff-relations-staff"
            data-testid="staff-relations-staff"
            aria-controls={staff ? 'staff-relations-panels' : undefined}
            value={staffId}
            disabled={staffList === null}
            onChange={(e) => setStaffId(e.target.value)}
            className="mt-1 block min-h-[44px] w-full max-w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100"
          >
            {/* dot-2663 X-36: prompt chọn chỉ khi có nhân viên để
                chọn; null = chưa xác định, rỗng thật khác prompt. */}
            <option value="">
              {staffList === null
                ? 'Chưa xác định được danh sách nhân viên có rỗng hay không.'
                : staffList.length === 0
                  ? 'Chưa có nhân viên nào.'
                  : 'Vui lòng chọn một bản ghi'}
            </option>
            {(staffList ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.gh ? `${s.gh} — ` : ''}
                {s.name}
                {s.departmentName ? ` (${s.departmentName})` : ''}
              </option>
            ))}
          </select>
        </div>
        {listLoading && !listError ? (
          <span role="status" className="his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải danh sách nhân viên…</span>
        ) : null}
      </div>

      {/* dot-2747 (review136 X-36): nhãn đếm bền vững danh sách
          cơ sở + nhân viên (records là tổng thật, option chỉ
          trang đầu) — loading/lỗi thắng total cũ, rỗng thật
          Tổng 0; amber cắt trang + lỗi cơ sở dưới đây giữ nguyên. */}
      <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="staff-relations-org-count">
        {pagedCountStateLabel({
          loading: orgList === null,
          error: orgError,
          total: orgList !== null ? orgList.length : null,
          unit: 'cơ sở',
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>
      <p className="his-table-count mt-1 text-sm text-slate-600" data-testid="staff-relations-count">
        {pagedCountStateLabel({
          loading: listLoading,
          error: listError,
          total: records,
          unit: 'nhân viên',
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>

      {!listLoading && staffList !== null && records !== null && records > staffList.length ? (
        <p className="mt-2 text-sm text-amber-800" aria-live="polite">
          Danh sách hiện {staffList.length}/{records} nhân viên — dùng ô tìm kiếm để
          thu hẹp.
        </p>
      ) : null}

      {orgError ? (
        <p className="mt-2 text-sm text-amber-800">
          Không tải được danh sách cơ sở ({orgError}) — danh sách nhân viên
          đang theo cơ sở của phiên đăng nhập.
        </p>
      ) : null}

      {listError ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm">
          <p className="text-sm text-red-700">
            Không tải được danh sách nhân viên: {listError}
          </p>
          <button
            type="button"
            onClick={() => void loadStaff(keyword, organizeId)}
            className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      {/* dot-2698 (review128 X-21): announcer thường trực báo
          panel liên kết của nhân viên đã chọn hiện bên dưới,
          focus giữ tại select (APG/GOV.UK status). */}
      <p className="sr-only" role="status">
        {staff
          ? `Đã chọn nhân viên ${staff.gh ? `${staff.gh} — ` : ''}${staff.name}; chữ ký, vị trí, khu bệnh và phòng khám liên kết hiện bên dưới.`
          : ''}
      </p>

      {staff ? (
        <div id="staff-relations-panels">
          {/* dot-2521 A211: xem trước chữ ký hiện có chỉ-đọc như
              dzqmImage form gốc, orgId = cơ sở DDL đã chọn. */}
          <StaffSignaturePreview
            key={`picture-${staff.id}-${organizeId}`}
            staffId={staff.id}
            organizeId={organizeId}
          />
          <RelationSection key={`duty-${staff.id}`} kind="duty" staff={staff} />
          <RelationSection key={`ward-${staff.id}`} kind="ward" staff={staff} />
          <RelationSection
            key={`consult-${staff.id}-${staff.departmentCode}`}
            kind="consult"
            staff={staff}
          />
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          {staffList === null
            ? 'Chưa xác định được danh sách nhân viên có rỗng hay không.'
            : staffList.length === 0
              ? 'Chưa có nhân viên nào.'
              : 'Vui lòng chọn một bản ghi nhân viên để xem vị trí, khu bệnh và phòng khám liên kết.'}
        </p>
      )}
    </section>
  );
}
