'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchDepartments,
  fetchDeptWards,
  needsClearConfirm,
  saveDeptWards,
  type DeptOption,
  type DeptWardFetch,
  type WardOption,
} from './dept-ward';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2747 X-36

/**
 * dot-2392 (A058/A060/A062): "Thông tin khu bệnh" của khoa — bản Next của
 * modal WardInfo gốc (Department/Index btn_wards -> WardInfo.cshtml):
 * chọn 1 khoa, checkbox các khu bệnh hiệu lực của tổ chức với trạng thái
 * đang liên kết (GetWardInfo checkstate>0), bấm lưu mới ghi
 * UpdateDeptWard {keyValue, wardList csv} qua BFF /api/base; bỏ chọn hết
 * = xóa hết liên kết như gốc (có hỏi xác nhận). Chưa nạp thành công /
 * nạp lỗi / danh sách khu rỗng (gốc trả [] cả khi khoa sai lẫn khi tổ
 * chức chưa có khu) thì chặn lưu (dot-2623: bấm lưu hiện lỗi), không lưu mù từ trạng thái thiếu.
 */

const browserFetch: DeptWardFetch = (input, init) => fetch(input, init);

type WardState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; options: WardOption[]; initial: string[] };

function errText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'Không gọi được API gốc';
}

export function DeptWardClient() {
  const [depts, setDepts] = useState<DeptOption[] | null>(null);
  const [deptError, setDeptError] = useState('');
  const [deptId, setDeptId] = useState('');
  const [ward, setWard] = useState<WardState>({ kind: 'idle' });
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const requestRef = useRef(0);
  // dot-2623 (review108 X-21): nút lưu không khóa vì chưa chọn khoa
  // nữa (GOV.UK/NHS) — bấm lưu thì lỗi inline cạnh select +
  // aria-invalid/describedby + focus select; fail-closed khu bệnh
  // chưa tải thành công/danh sách rỗng vẫn chặn POST như cũ.
  const [deptFieldError, setDeptFieldError] = useState(false);
  // dot-2805 (review145 X-21): lỗi lưu khi khu bệnh chưa nạp/rỗng
  // trước chỉ inline cạnh nút, không focus panel đích/nút không
  // describedby — nay focus region khu bệnh + describedby hai
  // chiều (GOV.UK/APG, tiền lệ dot-2799); fail-closed giữ nguyên.
  const [wardBlockedError, setWardBlockedError] = useState(false);
  // dot-2840 (review151 X-21): nút kích hoạt disabled={saving}/
  // unmount cùng panel/nhánh lỗi làm focus rơi BODY suốt chu kỳ
  // bất đồng bộ, xong không ai trả — pending {gốc, kề, panel} +
  // armed gate theo chu kỳ thật, chỉ trả khi focus đã rơi BODY
  // (mẫu dot-2752/2811/2823/2828).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (saving || ward.kind === 'loading') {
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
  }, [saving, ward.kind]);

  function failDept(message: string) {
    setSaveError(message);
    setDeptFieldError(true);
    requestAnimationFrame(() => document.getElementById('dept-ward-dept')?.focus());
  }

  const loadDepts = useCallback(async () => {
    setDeptError('');
    try {
      setDepts(await fetchDepartments(browserFetch));
    } catch (e) {
      setDepts(null);
      setDeptError(errText(e));
    }
  }, []);

  useEffect(() => {
    void loadDepts();
  }, [loadDepts]);

  const loadWards = useCallback(async (id: string) => {
    const token = ++requestRef.current;
    setWard({ kind: 'loading' });
    setSelected([]);
    setMessage('');
    setSaveError('');
    setWardBlockedError(false);
    try {
      const data = await fetchDeptWards(browserFetch, id);
      if (requestRef.current !== token) return;
      setWard({ kind: 'loaded', options: data.options, initial: data.selected });
      setSelected(data.selected);
    } catch (e) {
      if (requestRef.current !== token) return;
      setWard({ kind: 'error', message: errText(e) });
    }
  }, []);

  const onDeptChange = (id: string) => {
    setDeptId(id);
    setDeptFieldError(false);
    setWardBlockedError(false);
    if (!id) {
      requestRef.current += 1;
      setWard({ kind: 'idle' });
      setSelected([]);
      setMessage('');
      setSaveError('');
      return;
    }
    void loadWards(id);
  };

  const toggle = (code: string, checked: boolean) => {
    setSelected((prev) =>
      checked ? [...prev.filter((c) => c !== code), code] : prev.filter((c) => c !== code),
    );
    setMessage('');
    setSaveError('');
  };

  const canSave =
    ward.kind === 'loaded' && ward.options.length > 0 && deptId !== '' && !saving;

  // dot-2805: khu bệnh nạp xong sau lỗi chặn lưu thì xóa lỗi cũ.
  useEffect(() => {
    if (wardBlockedError && canSave) {
      setWardBlockedError(false);
      setSaveError((prev) =>
        prev.startsWith('Chưa thể lưu: khu bệnh') ? '' : prev,
      );
    }
  }, [wardBlockedError, canSave]);

  const onSave = async () => {
    if (saving || depts === null) return;
    if (!deptId) {
      failDept('Vui lòng chọn khoa / phòng trước khi lưu liên kết khu bệnh.');
      return;
    }
    setDeptFieldError(false);
    if (ward.kind !== 'loaded' || !canSave) {
      setSaveError(
        'Chưa thể lưu: khu bệnh của khoa chưa tải thành công hoặc danh sách khu bệnh rỗng.',
      );
      setWardBlockedError(true);
      requestAnimationFrame(() =>
        document.getElementById('dept-ward-panel-region')?.focus(),
      );
      return;
    }
    setWardBlockedError(false);
    if (
      needsClearConfirm(ward.initial, selected, ward.options) &&
      !window.confirm(
        'Bỏ chọn hết sẽ xóa toàn bộ liên kết khu bệnh của khoa này. Tiếp tục lưu?',
      )
    ) {
      return;
    }
    pendingFocusRef.current = { id: 'dept-ward-save-btn', fallbackId: 'dept-ward-dept', panelId: 'dept-ward-panel-region' };
    const token = ++requestRef.current;
    setSaving(true);
    setMessage('');
    setSaveError('');
    try {
      await saveDeptWards(browserFetch, deptId, ward.options, selected);
    } catch (e) {
      if (requestRef.current === token) setSaveError(errText(e));
      setSaving(false);
      return;
    }
    // Lưu xong nạp lại GetWardInfo để hiện đúng trạng thái đã ghi.
    try {
      const fresh = await fetchDeptWards(browserFetch, deptId);
      if (requestRef.current !== token) return;
      setWard({ kind: 'loaded', options: fresh.options, initial: fresh.selected });
      setSelected(fresh.selected);
      setMessage('Thao tác thành công.');
    } catch (e) {
      if (requestRef.current !== token) return;
      setWard({
        kind: 'error',
        message: `Đã lưu liên kết nhưng tải lại trạng thái thất bại: ${errText(e)}`,
      });
    } finally {
      setSaving(false);
    }
  };

  // dot-2698 (review128 X-21): select khoa điều khiển panel khu
  // bệnh bên dưới — aria-controls chỉ khi đã nạp (IDREF không
  // treo, cả nhánh rỗng) + announcer thường trực, focus giữ tại
  // select (APG/GOV.UK status).
  const deptName = (depts ?? []).find((d) => d.id === deptId)?.name ?? deptId;
  const wardAnnouncer =
    ward.kind === 'loaded'
      ? ward.options.length > 0
        ? `Đã nạp ${ward.options.length} khu bệnh cho khoa ${deptName} bên dưới.`
        : `Khoa ${deptName} không có khu bệnh hiệu lực nào để liên kết.`
      : '';

  return (
    <section
      aria-labelledby="dept-ward-heading"
      className="mt-6 rounded-md border border-slate-200 bg-white p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60"
    >
      <h2 id="dept-ward-heading" className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">
        Thông tin khu bệnh
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Liên kết khoa với các khu bệnh của tổ chức, đúng thao tác gốc: chọn khoa,
        tích các khu bệnh thuộc khoa rồi lưu. Bỏ tích hết và lưu sẽ xóa toàn bộ
        liên kết của khoa.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label htmlFor="dept-ward-dept" className="text-sm font-medium text-slate-700">
          Khoa / Phòng
        </label>
        <select
          id="dept-ward-dept"
          data-testid="dept-ward-dept"
          required
          aria-required="true"
          aria-invalid={deptFieldError}
          aria-describedby={deptFieldError ? 'dept-ward-dept-error' : undefined}
          aria-controls={ward.kind === 'loaded' ? 'dept-ward-panel' : undefined}
          value={deptId}
          disabled={depts === null || saving}
          onChange={(e) => onDeptChange(e.target.value)}
          className="min-h-[44px] min-w-64 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100"
        >
          {/* dot-2663 X-36: prompt chọn chỉ khi có khoa để chọn;
              null = chưa xác định (đầu/lỗi), rỗng thật khác prompt. */}
          <option value="">
            {depts === null
              ? 'Chưa xác định được danh sách khoa/phòng có rỗng hay không.'
              : depts.length === 0
                ? 'Chưa có khoa/phòng nào.'
                : 'Vui lòng chọn một bản ghi'}
          </option>
          {(depts ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        {deptFieldError ? (
          <span id="dept-ward-dept-error" className="text-sm text-red-700">
            Vui lòng chọn khoa / phòng trước khi lưu liên kết khu bệnh.
          </span>
        ) : null}
        {depts === null && !deptError ? (
          <span role="status" className="his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải danh sách khoa…</span>
        ) : null}
        {depts !== null && depts.length === 0 ? (
          <span data-testid="dept-ward-no-dept" className="text-sm text-slate-600">
            Tổ chức hiện tại chưa có khoa/phòng nào để liên kết khu bệnh.
          </span>
        ) : null}
      </div>

      {/* dot-2747 (review136 X-36): nhãn đếm bền vững danh sách
          khoa — loading/lỗi chưa xác định (thắng total cũ), rỗng
          thật Tổng 0 cạnh câu rỗng nguyên văn. Không aria-live
          (status/alert đã announce). */}
      <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="dept-ward-dept-count">
        {pagedCountStateLabel({
          loading: depts === null && !deptError,
          error: deptError,
          total: depts !== null ? depts.length : null,
          unit: 'khoa/phòng',
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>

      <p className="sr-only" role="status">
        {wardAnnouncer}
      </p>

      {deptError ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm">
          <p className="text-sm text-red-700">
            Không tải được danh sách khoa: {deptError}
          </p>
          <button
            type="button"
            onClick={() => void loadDepts()}
            className="mt-2 inline-flex min-h-[44px] items-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      {/* dot-2747 (review136 X-36): nhãn đếm bền vững panel khu
          bệnh — idle chưa chọn khoa ghi rõ chưa xác định (không
          rỗng giả), loading/lỗi chưa xác định, rỗng thật Tổng 0
          cạnh câu rỗng nguyên văn, legend "đã chọn" giữ nguyên. */}
      <p className="his-table-count mt-4 text-sm text-slate-600" data-testid="dept-ward-count">
        {ward.kind === 'idle'
          ? 'Chưa chọn khoa — chưa xác định tổng số khu bệnh'
          : pagedCountStateLabel({
              loading: ward.kind === 'loading',
              error: ward.kind === 'error' ? ward.message : '',
              total: ward.kind === 'loaded' ? ward.options.length : null,
              unit: 'khu bệnh',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
      </p>

      <div
        id="dept-ward-panel-region"
        tabIndex={-1}
        aria-busy={saving || ward.kind === 'loading'}
        aria-describedby={wardBlockedError ? 'dept-ward-save-error' : undefined}
      >
      {ward.kind === 'loading' ? (
        <p role="status" data-testid="dept-ward-loading" className="mt-4 text-sm text-slate-600">
          Đang tải khu bệnh của khoa…
        </p>
      ) : null}

      {ward.kind === 'error' ? (
        <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm">
          <p className="text-sm text-red-700">
            Không tải được khu bệnh của khoa: {ward.message}
          </p>
          <button
            type="button"
            id="dept-ward-retry-btn"
            aria-controls="dept-ward-panel-region"
            disabled={!deptId || saving}
            onClick={() => {
              pendingFocusRef.current = { id: 'dept-ward-retry-btn', fallbackId: 'dept-ward-save-btn', panelId: 'dept-ward-panel-region' };
              void loadWards(deptId);
            }}
            className="mt-2 inline-flex min-h-[44px] items-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800 disabled:bg-slate-400"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      {ward.kind === 'loaded' ? (
        ward.options.length === 0 ? (
          <p id="dept-ward-panel" data-testid="dept-ward-empty" className="mt-4 text-sm text-slate-600">
            Không có khu bệnh hiệu lực nào để liên kết với khoa này (hệ thống gốc
            trả danh sách rỗng). Chưa thể lưu từ trạng thái này.
          </p>
        ) : (
          <fieldset id="dept-ward-panel" className="mt-4">
            <legend className="text-sm font-medium text-slate-700">
              Khu bệnh liên kết <span aria-live="polite">({selected.length}/{ward.options.length} đã chọn)</span>
            </legend>
            <div tabIndex={0} role="region" aria-label="Danh sách khu bệnh liên kết (cuộn dọc)" className="mt-2 max-h-96 overflow-y-auto rounded-md border border-slate-200 p-3 rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-inner shadow-sm">
              <ul className="space-y-2">
                {ward.options.map((o) => (
                  <li key={o.code}>
                    <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-900">
                      <input
                        type="checkbox"
                        checked={selected.includes(o.code)}
                        disabled={saving}
                        onChange={(e) => toggle(o.code, e.target.checked)}
                        className="h-11 w-11 shrink-0 p-2.5"
                      />
                      <span>{o.name}</span>
                      <span className="font-mono text-xs text-slate-500">{o.code}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </fieldset>
        )
      ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          id="dept-ward-save-btn"
          aria-controls="dept-ward-panel-region"
          data-testid="dept-ward-save"
          disabled={saving || depts === null}
          aria-describedby={saveError ? 'dept-ward-save-error' : undefined}
          onClick={() => void onSave()}
          className="inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] disabled:bg-slate-400"
        >
          {saving ? 'Đang lưu…' : 'Lưu liên kết khu bệnh'}
        </button>
        <span className="text-sm">
          {message ? <span role="status" className="text-green-700">{message}</span> : null}
          {saveError ? (
            <span id="dept-ward-save-error" role="alert" className="text-red-700">
              {saveError}
            </span>
          ) : null}
        </span>
      </div>
    </section>
  );
}
