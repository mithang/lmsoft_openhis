'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  authAllButtonOrgs,
  deleteButton,
  fetchButtonDetails,
  fetchButtonForm,
  fetchButtonOrgs,
  fetchButtons,
  fetchModules,
  needsClearAuthConfirm,
  saveButtonOrgs,
  submitButton,
  validateButtonForm,
  type ButtonFormValues,
  type ButtonRow,
  type ModuleButtonFetch,
  type ModuleOption,
  type OrgOption,
} from './module-button';
import { auditCodeDisplay, auditDateDisplay } from '@/lib/audit-display'; // dot-2678 X-23
import { FAKE_ROOT_BUTTON_ID } from '@/lib/module-button-isroot-fake'; // dot-2858 A403
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2730 X-36
import { ToChucBadge } from '../ToChucPremium';

/**
 * dot-2400 (A106-A113): bản Next của ModuleButton Index/Form/Organizes
 * gốc. Chọn menu trước (gốc nhận moduleId từ query của trang menu),
 * lưới nút của đúng menu đó; Tạo/Sửa/Xóa/Ủy quyền cơ sở chỉ hiện với
 * IsRoot như toolbar gốc. Ủy quyền cơ sở là panel checkbox tổ chức
 * (authType=modulebutton) + Lưu/Ủy quyền tất cả/Hủy tất cả, thay modal
 * Organizes 350x550 gốc. Chưa nạp thành công thì khóa ghi, không lưu
 * mù từ trạng thái thiếu.
 */

const browserFetch: ModuleButtonFetch = (input, init) => fetch(input, init);

type ButtonsState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; rows: ButtonRow[] };

type OrgState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; options: OrgOption[]; initial: string[] };

const EMPTY_FORM: ButtonFormValues = {
  name: '',
  code: '',
  urlAddress: '',
  px: '',
  zt: true,
  description: '',
};

function errText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'Không gọi được API gốc';
}

/** Thụt cấp option menu theo parentId (chặn chu trình), như cây gốc. */
function moduleDepth(modules: ModuleOption[], m: ModuleOption): number {
  const byId = new Map(modules.map((x) => [x.id, x]));
  let depth = 0;
  let cur: ModuleOption | undefined = m;
  const seen = new Set<string>();
  while (cur?.parentId && byId.has(cur.parentId) && !seen.has(cur.id)) {
    seen.add(cur.id);
    depth += 1;
    cur = byId.get(cur.parentId);
  }
  return Math.min(depth, 6);
}

export function ModuleButtonClient({
  isRoot,
  canAuthOrgs = isRoot,
  isFakeRoot = false,
  fakeRootEnvOff = false,
  initialModuleId = '',
  authorityUnknown = false,
}: {
  isRoot: boolean;
  /** dot-2778: root thật hoặc operator fake ZZFAKE (env demo) mới mở panel ủy quyền. */
  canAuthOrgs?: boolean;
  /** dot-2778/dot-2858: fake demo — ủy quyền cơ sở + Sửa form đúng nút test2, không Tạo/Xóa/sửa nút khác. */
  isFakeRoot?: boolean;
  /** dot-2831: đúng marker seed ZZFAKE_ROOT nhưng env demo chưa bật ở server — banner khóa tường minh, không mở panel. */
  fakeRootEnvOff?: boolean;
  /** dot-2831: ?moduleId= hợp lệ từ page (gốc Index.cshtml tự nạp lưới theo query). */
  initialModuleId?: string;
  /** dot-2590: enrich quyền lỗi — ẩn ghi fail-closed, không khẳng định chỉ xem. */
  authorityUnknown?: boolean;
}) {
  const [modules, setModules] = useState<ModuleOption[] | null>(null);
  const [moduleError, setModuleError] = useState('');
  const [moduleId, setModuleId] = useState(initialModuleId);
  const [buttons, setButtons] = useState<ButtonsState>({ kind: 'idle' });
  const [form, setForm] = useState<{
    keyValue: string | null;
    values: ButtonFormValues;
  } | null>(null);
  const [authButton, setAuthButton] = useState<ButtonRow | null>(null);
  // dot-2852 (review153 A404): chi tiết chi-doc dung
  // Views/ModuleButton/Details.cshtml, nạp GetFormJson riêng.
  const [details, setDetails] = useState<ButtonRow | null>(null);
  const [orgs, setOrgs] = useState<OrgState>({ kind: 'idle' });
  const [selectedOrgs, setSelectedOrgs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  // dot-2617 (review106 X-21): lỗi validate gắn ô sai + focus.
  const [fieldError, setFieldError] = useState<{ name: string; message: string } | null>(null);
  function failField(name: string, message: string) {
    setError(message);
    setFieldError({ name, message });
    requestAnimationFrame(() =>
      document.getElementById(`module-button-${name}`)?.focus(),
    );
  }
  function clearFieldError(name: string) {
    setFieldError((prev) => (prev?.name === name ? null : prev));
  }
  const buttonsRef = useRef(0);
  const orgsRef = useRef(0);
  // dot-2664 (review122 X-21): đóng/hủy/lưu panel form + ủy
  // quyền trả focus về nút đã mở (APG disclosure, tiền lệ Orgs
  // dot-2655) thay vì rơi về BODY; dòng mở đã biến mất sau
  // reload thì fallback nút Tạo mới.
  const formOpenerRef = useRef<string | null>(null);
  const authOpenerRef = useRef<string | null>(null);
  const detailsOpenerRef = useRef<string | null>(null);
  function returnFocus(openerId: string | null) {
    requestAnimationFrame(() => {
      const target =
        (openerId ? document.getElementById(openerId) : null) ??
        document.getElementById('module-button-create-btn');
      target?.focus();
    });
  }
  function closeForm() {
    setForm(null);
    setFieldError(null);
    returnFocus(formOpenerRef.current);
  }
  function closeDetails() {
    setDetails(null);
    returnFocus(detailsOpenerRef.current);
  }
  function closeAuth() {
    setAuthButton(null);
    setOrgs({ kind: 'idle' });
    returnFocus(authOpenerRef.current);
  }
  // dot-2840 (review151 X-21): nút kích hoạt disabled={busy}/
  // unmount cùng panel/nhánh lỗi làm focus rơi BODY suốt chu kỳ
  // bất đồng bộ, xong không ai trả — pending {gốc, kề, panel} +
  // armed gate theo chu kỳ thật, chỉ trả khi focus đã rơi BODY
  // (mẫu dot-2752/2811/2823/2828).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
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
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [busy]);

  const loadModules = useCallback(async () => {
    setModuleError('');
    try {
      setModules(await fetchModules(browserFetch));
    } catch (e) {
      setModules(null);
      setModuleError(errText(e));
    }
  }, []);

  useEffect(() => {
    void loadModules();
  }, [loadModules]);

  const loadButtons = useCallback(async (mid: string) => {
    const token = ++buttonsRef.current;
    setButtons({ kind: 'loading' });
    try {
      const rows = await fetchButtons(browserFetch, mid);
      if (buttonsRef.current !== token) return;
      setButtons({ kind: 'loaded', rows });
    } catch (e) {
      if (buttonsRef.current !== token) return;
      setButtons({ kind: 'error', message: errText(e) });
    }
  }, []);

  // dot-2831: ?moduleId= hợp lệ thì tự nạp lưới ngay như gốc
  // GetGridJson?moduleId= — panel ủy quyền tới được không phụ
  // thuộc thao tác chọn menu tay (r149 chọn tay không ra nút).
  useEffect(() => {
    if (initialModuleId) void loadButtons(initialModuleId);
  }, [initialModuleId, loadButtons]);

  const loadOrgs = useCallback(async (buttonId: string) => {
    const token = ++orgsRef.current;
    setOrgs({ kind: 'loading' });
    setSelectedOrgs([]);
    try {
      const data = await fetchButtonOrgs(browserFetch, buttonId);
      if (orgsRef.current !== token) return;
      setOrgs({ kind: 'loaded', options: data.options, initial: data.selected });
      setSelectedOrgs(data.selected);
    } catch (e) {
      if (orgsRef.current !== token) return;
      setOrgs({ kind: 'error', message: errText(e) });
    }
  }, []);

  const onModuleChange = (mid: string) => {
    // dot-2685 (review126 X-21): đổi menu xóa lỗi chọn-menu cũ.
    clearFieldError('module');
    setModuleId(mid);
    setDetails(null);
    setForm(null);
    setAuthButton(null);
    setOrgs({ kind: 'idle' });
    setMessage('');
    setError('');
    if (!mid) {
      buttonsRef.current += 1;
      setButtons({ kind: 'idle' });
      return;
    }
    void loadButtons(mid);
  };

  const moduleName = useMemo(
    () => modules?.find((m) => m.id === moduleId)?.name ?? '',
    [modules, moduleId],
  );

  const openCreate = () => {
    if (!moduleId) {
      // dot-2685 (review126 X-21): trước đây nút Tạo mới bị
      // disabled khi chưa chọn menu nên lỗi này không tới được
      // người dùng bàn phím/screen reader và select không có
      // required/aria-invalid. Mẫu GOV.UK/NHS + DeptWard
      // dot-2623: không khóa nút vì thiếu lựa chọn, bấm thì lỗi
      // inline cạnh select + aria-invalid/describedby + focus
      // select; submitButton vẫn chặn lớp hai như cũ.
      failField('module', 'Vui lòng chọn một bản ghi');
      return;
    }
    setError('');
    setMessage('');
    setFieldError(null);
    setDetails(null);
    formOpenerRef.current = 'module-button-create-btn';
    setForm({ keyValue: null, values: EMPTY_FORM });
  };

  const openEdit = async (row: ButtonRow, openerId?: string) => {
    if (openerId) formOpenerRef.current = openerId;
    setDetails(null);
    // dot-2840: Sửa disabled={busy} suốt nạp form; thành công
    // focus ô Tên form mới mở, lỗi trả nút Sửa.
    pendingFocusRef.current = { id: 'module-button-name', fallbackId: openerId ?? 'module-button-create-btn', panelId: 'module-button-panel' };
    setBusy(true);
    setError('');
    setFieldError(null);
    setMessage('');
    try {
      const values = await fetchButtonForm(browserFetch, moduleId, row.id);
      setForm({ keyValue: row.id, values });
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const openDetails = async (row: ButtonRow, openerId: string) => {
    detailsOpenerRef.current = openerId;
    setForm(null);
    setAuthButton(null);
    setOrgs({ kind: 'idle' });
    pendingFocusRef.current = { id: 'module-button-details-heading', fallbackId: openerId, panelId: 'module-button-panel' };
    setBusy(true);
    setError('');
    setFieldError(null);
    setMessage('');
    try {
      setDetails(await fetchButtonDetails(browserFetch, moduleId, row.id));
    } catch (e) {
      setDetails(null);
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const submitForm = async () => {
    if (!form) return;
    const invalid = validateButtonForm(form.values);
    if (invalid) {
      const field = !form.values.name.trim()
        ? 'name'
        : !form.values.code.trim()
          ? 'code'
          : 'px';
      failField(field, invalid);
      return;
    }
    pendingFocusRef.current = { id: 'module-button-form-save-btn', fallbackId: formOpenerRef.current ?? 'module-button-create-btn', panelId: 'module-button-panel' };
    setBusy(true);
    setError('');
    setFieldError(null);
    try {
      const msg = await submitButton(browserFetch, moduleId, form.keyValue, form.values);
      setForm(null);
      returnFocus(formOpenerRef.current);
      setMessage(msg || 'Thao tác thành công.');
      await loadButtons(moduleId);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const removeButton = async (row: ButtonRow, openerId: string) => {
    if (!window.confirm(`Xóa nút chức năng "${row.name}"?`)) return;
    pendingFocusRef.current = { id: openerId, fallbackId: 'module-button-create-btn', panelId: 'module-button-panel' };
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const msg = await deleteButton(browserFetch, row.id);
      if (details?.id === row.id) setDetails(null);
      if (authButton?.id === row.id) {
        setAuthButton(null);
        setOrgs({ kind: 'idle' });
      }
      setMessage(msg || 'Xóa thành công.');
      await loadButtons(moduleId);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const openAuth = (row: ButtonRow, openerId?: string) => {
    if (openerId) authOpenerRef.current = openerId;
    setDetails(null);
    setError('');
    setMessage('');
    setAuthButton(row);
    void loadOrgs(row.id);
  };

  const afterAuthWrite = async (msg: string) => {
    setMessage(msg || 'Thao tác thành công.');
    if (authButton) await loadOrgs(authButton.id);
    if (moduleId) await loadButtons(moduleId);
  };

  const saveOrgs = async () => {
    if (!authButton || orgs.kind !== 'loaded') return;
    if (
      needsClearAuthConfirm(orgs.initial, selectedOrgs) &&
      !window.confirm('Bỏ chọn hết sẽ xóa toàn bộ ủy quyền cơ sở của nút này. Tiếp tục?')
    ) {
      return;
    }
    pendingFocusRef.current = { id: 'module-button-auth-save-btn', fallbackId: 'module-button-auth-close-btn', panelId: 'module-button-auth-panel' };
    setBusy(true);
    setError('');
    try {
      const msg = await saveButtonOrgs(
        browserFetch,
        authButton.id,
        orgs.options,
        selectedOrgs,
      );
      await afterAuthWrite(msg);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const authAll = async (all: boolean) => {
    // dot-2814 (review147 A111/A113): Tổng 0 cơ sở cấp trên
    // thì AuthAll/CancelAll cũng khóa như nút Lưu — không ghi
    // wildcard/xóa mù từ trạng thái chưa có danh sách.
    if (!authButton || orgs.kind !== 'loaded' || orgs.options.length === 0) return;
    const label = all ? 'Ủy quyền cho tất cả cơ sở' : 'Hủy tất cả ủy quyền';
    if (!window.confirm(label)) return;
    pendingFocusRef.current = {
      id: all ? 'module-button-auth-all-btn' : 'module-button-auth-cancel-all-btn', fallbackId: 'module-button-auth-close-btn', panelId: 'module-button-auth-panel',
    };
    setBusy(true);
    setError('');
    try {
      const msg = await authAllButtonOrgs(browserFetch, authButton.id, all, orgs.options);
      await afterAuthWrite(msg);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40 text-slate-900';
  const btnClass =
    'inline-flex min-h-[44px] items-center justify-center rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50';
  const btnGhost =
    'inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-white font-medium shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 text-slate-700 disabled:opacity-50';

  return (
    <div id="module-button-panel" tabIndex={-1} aria-busy={busy} className="mt-4 space-y-4">
      <p className="text-sm text-slate-600">
        Nút chức năng gắn với từng menu: chọn menu để xem nút của menu đó, đúng
        trang gốc nhận moduleId. Dữ liệu thật qua API gốc.
        {!isRoot &&
          !isFakeRoot &&
          !fakeRootEnvOff &&
          (authorityUnknown
            ? ' Chưa xác minh được quyền quản trị gốc nên tạm ẩn tạo/sửa/xóa/ủy quyền; vui lòng tải lại trang.'
            : ' Tài khoản hiện tại chỉ xem, tạo/sửa/xóa/ủy quyền dành cho quản trị gốc như trang gốc.')}
      </p>
      {isFakeRoot && (
        <p role="status" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 rounded-2xl border-l-4 border-l-amber-500 shadow-sm text-sm text-amber-900">
          Tài khoản demo ZZFAKE (IsRoot giả, chỉ demo): chỉ ủy quyền cơ sở
          và sửa biểu mẫu nút test2, không tạo/xóa nút hay sửa nút khác.
          Production thật phải
          tắt HIS_DEMO_FAKE_ISROOT và xóa tài khoản ZZFAKE.
        </p>
      )}
      {fakeRootEnvOff && (
        <p role="status" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
          Tài khoản demo ZZFAKE_ROOT đúng marker seed nhưng
          HIS_DEMO_FAKE_ISROOT chưa bật ở máy chủ nên panel ủy quyền
          đang khóa (fail-closed). Bật HIS_DEMO_FAKE_ISROOT=1 ở
          deployment demo rồi tải lại trang; production thật không
          bật env này và phải xóa tài khoản ZZFAKE.
        </p>
      )}

      {/* dot-2759 (review138 X-36): nhãn đếm 3 trạng thái bền
          vững phía trên select menu — modules null chưa lỗi là
          đang tải (kể cả thử lại sau lỗi), lỗi moduleError chưa
          xác định (pagedCountStateLabel showPage:false), loaded
          "Tổng N menu" (rỗng thật Tổng 0 cạnh prompt "Chưa có
          menu nào."). Không aria-live: hộp lỗi role=alert dưới
          đây đã announce, tránh đọc trùng. */}
      <p data-testid="module-button-modules-count" className="text-sm text-slate-600">
        {pagedCountStateLabel({
          loading: modules === null && !moduleError,
          error: moduleError,
          total: modules === null ? null : modules.length,
          unit: 'menu',
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label htmlFor="module-button-module" className="min-w-64 flex-1 text-sm text-slate-700">
          Menu
          <select
            id="module-button-module"
            className={inputClass}
            value={moduleId}
            required
            aria-required="true"
            aria-invalid={fieldError?.name === 'module' ? true : undefined}
            aria-describedby={fieldError?.name === 'module' ? 'module-button-module-error' : undefined}
            disabled={busy || modules === null}
            onChange={(e) => onModuleChange(e.target.value)}
          >
            {/* dot-2663 X-36: prompt chọn chỉ khi có menu để chọn;
                null = chưa xác định (đầu/lỗi), rỗng thật khác prompt. */}
            <option value="">
              {modules === null
                ? 'Chưa xác định được danh sách menu có rỗng hay không.'
                : modules.length === 0
                  ? 'Chưa có menu nào.'
                  : 'Vui lòng chọn một bản ghi'}
            </option>
            {(modules ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {`${'  '.repeat(moduleDepth(modules ?? [], m))}${m.name}`}
              </option>
            ))}
          </select>
          {fieldError?.name === 'module' ? (
            <span id="module-button-module-error" className="mt-1 block text-sm text-red-800">
              {fieldError.message}
            </span>
          ) : null}
        </label>
        {isRoot && (
          <button
            type="button"
            id="module-button-create-btn"
            className={btnClass}
            disabled={busy || modules === null}
            aria-expanded={form !== null && form.keyValue === null}
            aria-controls={form !== null && form.keyValue === null ? 'module-button-form-panel' : undefined}
            onClick={openCreate}
          >
            Tạo mới
          </button>
        )}
        {moduleId && (
          <button
            type="button"
            className={btnGhost}
            disabled={busy}
            onClick={() => void loadButtons(moduleId)}
          >
            Tải lại
          </button>
        )}
      </div>
      {moduleError && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 rounded-2xl border-l-4 border-l-red-600 shadow-sm text-sm text-red-800">
          {moduleError}{' '}
          <button type="button" className="inline-flex min-h-[44px] items-center underline" onClick={() => void loadModules()}>
            Thử lại
          </button>
        </p>
      )}
      <div aria-live="polite">
        {message && (
          <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 rounded-2xl border-l-4 border-l-red-600 shadow-sm text-sm text-red-800">
            {error}
          </p>
        )}
      </div>

      {/* dot-2664 (X-21): announcer thường trực mở panel form/
          ủy quyền dưới bảng — focus vẫn ở nút mở (WCAG 4.1.3). */}
      <p role="status" className="sr-only">
        {details
          ? `Đã mở chi tiết chỉ-đọc nút ${details.name} (${details.code}) bên dưới bảng nút chức năng.`
          : form
          ? `Đã mở biểu mẫu ${form.keyValue ? 'sửa nút' : 'thêm nút mới'} bên dưới bảng nút chức năng.`
          : authButton
            ? `Đã mở panel ủy quyền cơ sở cho nút ${authButton.name} (${authButton.code}) bên dưới bảng nút chức năng.`
            : ''}
      </p>
      {/* dot-2730 (review133 X-36): nhãn đếm 3 trạng thái bền vững
          phía trên branch lưới — idle chưa chọn menu ghi rõ chưa
          xác định, loading/lỗi chưa xác định (pagedCountStateLabel
          showPage:false), loaded "Tổng N nút chức năng" (rỗng thật
          Tổng 0). Không aria-live: loading role=status + lỗi
          role=alert dưới đây đã announce, tránh đọc trùng. */}
      <p data-testid="module-button-count" className="text-sm text-slate-600">
        {buttons.kind === 'idle'
          ? 'Chưa chọn menu — chưa xác định tổng số nút chức năng'
          : pagedCountStateLabel({
              loading: buttons.kind === 'loading',
              error: buttons.kind === 'error' ? buttons.message : '',
              total: buttons.kind === 'loaded' ? buttons.rows.length : null,
              unit: 'nút chức năng',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
      </p>
      {buttons.kind === 'loading' && <p role="status" className="his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải nút chức năng…</p>}
      {buttons.kind === 'error' && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 rounded-2xl border-l-4 border-l-red-600 shadow-sm text-sm text-red-800">
          {buttons.message}
        </p>
      )}
      {buttons.kind === 'loaded' && (
        <div className="overflow-x-auto rounded-md border border-slate-200 rounded-2xl bg-white shadow-md ring-1 ring-slate-200/70" tabIndex={0} role="region" aria-label="Bảng Nút chức năng (cuộn ngang)">
          <table className="tc5-table min-w-full text-left text-sm">
            <caption className="sr-only">Nút chức năng</caption>
            <thead className="bg-slate-50 text-slate-700 bg-gradient-to-r from-[#073B5C] to-[#0A5C8C] text-white [&_th]:py-3 [&_th]:text-xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-white">
              <tr>
                {['Tên', 'Kết nối', 'Mã', 'Mở cho cơ sở', 'Giới thiệu', 'Thứ tự', 'Hiệu lực', 'Người tạo', 'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối', 'Thao tác'].map(
                  (h) => (
                    <th scope="col" key={h} className="whitespace-nowrap px-3 py-2 font-medium">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {buttons.rows.map((row, rowIdx) => (
                <tr key={row.id} className="border-t border-slate-100 odd:bg-white even:bg-slate-50/70 hover:bg-[#F4F9FC] focus-within:bg-[#F4F9FC]">
                  <td className="px-3 py-2">{row.name}</td>
                  <td className="px-3 py-2">{row.urlAddress}</td>
                  <td className="px-3 py-2">{row.code}</td>
                  <td className="px-3 py-2">{row.isOpenToOrg ? 'Có' : 'Không'}</td>
                  <td className="px-3 py-2">{row.description}</td>
                  <td className="px-3 py-2">{row.px ?? ''}</td>
                  <td className="px-3 py-2"><ToChucBadge tone={row.zt === '1' ? 'success' : 'neutral'}>{row.zt === '1' ? 'Hiệu lực' : 'Ngừng'}</ToChucBadge></td>
                  <td className="px-3 py-2">{auditCodeDisplay(row.creatorCode)}</td>
                  <td className="px-3 py-2">{auditDateDisplay(row.createTime)}</td>
                  <td className="px-3 py-2">{auditCodeDisplay(row.lastModifierCode)}</td>
                  <td className="px-3 py-2">{auditDateDisplay(row.lastModifyTime)}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className="flex flex-wrap gap-2">
                      {/* dot-2852 (A404): Chi tiết chi-doc cho mỗi người xem lưới; Sửa/Xóa/uy quyền giữ gate gốc. */}
                      <button type="button" id={`module-button-details-btn-${rowIdx}`} aria-label={`Chi tiết nút ${row.name} (${row.code})`} aria-expanded={details?.id === row.id} aria-controls={details?.id === row.id ? 'module-button-details-panel' : undefined} className="inline-flex min-h-[44px] items-center text-slate-700 underline disabled:opacity-50" disabled={busy} onClick={() => void openDetails(row, `module-button-details-btn-${rowIdx}`)}>
                        Chi tiết
                      </button>
                    {isRoot ? (
                      <>
                        <button type="button" id={`module-button-edit-btn-${rowIdx}`} aria-label={`Sửa nút ${row.name} (${row.code})`} aria-expanded={form?.keyValue === row.id} aria-controls={form?.keyValue === row.id ? 'module-button-form-panel' : undefined} className="inline-flex min-h-[44px] items-center text-slate-700 underline disabled:opacity-50" disabled={busy} onClick={() => void openEdit(row, `module-button-edit-btn-${rowIdx}`)}>
                          Sửa
                        </button>
                        <button type="button" id={`module-button-delete-btn-${rowIdx}`} aria-label={`Xóa nút ${row.name} (${row.code})`} aria-controls="module-button-panel" className="inline-flex min-h-[44px] items-center text-red-700 underline disabled:opacity-50" disabled={busy} onClick={() => void removeButton(row, `module-button-delete-btn-${rowIdx}`)}>
                          Xóa
                        </button>
                        <button type="button" id={`module-button-auth-btn-${rowIdx}`} aria-label={`Ủy quyền cơ sở cho nút ${row.name} (${row.code})`} aria-expanded={authButton?.id === row.id} aria-controls={authButton?.id === row.id ? 'module-button-auth-panel' : undefined} className="inline-flex min-h-[44px] items-center text-slate-700 underline disabled:opacity-50" disabled={busy} onClick={() => openAuth(row, `module-button-auth-btn-${rowIdx}`)}>
                          Ủy quyền cơ sở
                        </button>
                      </>
                    ) : canAuthOrgs ? (
                      <>
                      {/* dot-2858 (A403): fake chỉ Sửa đúng dòng test2, không Xóa. */}
                      {isFakeRoot && row.id === FAKE_ROOT_BUTTON_ID ? (
                        <button type="button" id={`module-button-edit-btn-${rowIdx}`} aria-label={`Sửa nút ${row.name} (${row.code})`} aria-expanded={form?.keyValue === row.id} aria-controls={form?.keyValue === row.id ? 'module-button-form-panel' : undefined} className="inline-flex min-h-[44px] items-center text-slate-700 underline disabled:opacity-50" disabled={busy} onClick={() => void openEdit(row, `module-button-edit-btn-${rowIdx}`)}>
                          Sửa
                        </button>
                      ) : null}
                      <button type="button" id={`module-button-auth-btn-${rowIdx}`} aria-label={`Ủy quyền cơ sở cho nút ${row.name} (${row.code})`} aria-expanded={authButton?.id === row.id} aria-controls={authButton?.id === row.id ? 'module-button-auth-panel' : undefined} className="inline-flex min-h-[44px] items-center text-slate-700 underline disabled:opacity-50" disabled={busy} onClick={() => openAuth(row, `module-button-auth-btn-${rowIdx}`)}>
                        Ủy quyền cơ sở
                      </button>
                      </>
                    ) : null}
                    </span>
                  </td>
                </tr>
              ))}
              {buttons.rows.length === 0 && (
                <tr className="border-t border-slate-100 odd:bg-white even:bg-slate-50/70 hover:bg-[#F4F9FC] focus-within:bg-[#F4F9FC]">
                  <td className="px-3 py-3 text-slate-500" colSpan={12}>
                    Menu này chưa có nút chức năng nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}


      {details && (
        <section id="module-button-details-panel" aria-labelledby="module-button-details-heading" aria-busy={busy} className="rounded-md border border-slate-200 p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60">
          <h2 id="module-button-details-heading" tabIndex={-1} className="text-base font-semibold text-slate-900 text-lg font-extrabold tracking-tight">
            Chi tiết nút {details.name} ({details.code})
            {moduleName ? ` — ${moduleName}` : ''}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {/* dot-2856 (review154 A404): Sửa riêng chỉ IsRoot như
                toolbar gốc — non-root không hứa nút không tồn tại;
                dot-2864 fake sửa được test2 nên hint xét cả isFakeRoot. */}
            {isRoot || (isFakeRoot && details.id === FAKE_ROOT_BUTTON_ID)
              ? 'Chế độ chỉ-đọc — bấm “Sửa” để mở biểu mẫu sửa riêng của nút này.'
              : 'Chế độ chỉ-đọc.'}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {([
              ['Tên', details.name],
              ['Mã', details.code],
              ['Kết nối', details.urlAddress],
              ['Thứ tự', details.px === null ? '' : String(details.px)],
            ] as const).map(([label, value]) => (
              <label key={label} className="text-sm text-slate-700">
                {label}
                <input className={inputClass} value={value} readOnly />
              </label>
            ))}
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-700">
              <span>Tùy chọn:</span>
              <input type="checkbox" className="h-11 w-11 shrink-0 p-2.5" checked={details.zt === '1'} disabled />
              Hiệu lực
            </label>
            <label className="text-sm text-slate-700 sm:col-span-2">
              Mô tả
              <textarea className={inputClass} rows={3} value={details.description} readOnly />
            </label>
            {([
              ['Người tạo', auditCodeDisplay(details.creatorCode)],
              ['Thời gian tạo', auditDateDisplay(details.createTime)],
              ['Người sửa', auditCodeDisplay(details.lastModifierCode)],
              ['Thời gian sửa', auditDateDisplay(details.lastModifyTime)],
            ] as const).map(([label, value]) => (
              <label key={label} className="text-sm text-slate-700">
                {label}
                <input className={inputClass} value={value} readOnly />
              </label>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            {isRoot || (isFakeRoot && details.id === FAKE_ROOT_BUTTON_ID) ? (
              <button type="button" id="module-button-details-edit-btn" aria-label={`Sửa nút ${details.name} (${details.code})`} className={btnClass} disabled={busy} onClick={() => void openEdit(details, detailsOpenerRef.current ?? undefined)}>
                Sửa
              </button>
            ) : null}
            <button type="button" className={btnGhost} disabled={busy} onClick={closeDetails}>
              Đóng
            </button>
          </div>
        </section>
      )}

      {form && (
        <section id="module-button-form-panel" aria-labelledby="module-button-form-heading" aria-busy={busy} className="rounded-md border border-slate-200 p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60">
          <h2 id="module-button-form-heading" className="text-base font-semibold text-slate-900 text-lg font-extrabold tracking-tight">
            {form.keyValue ? 'Sửa nút' : 'Thêm nút mới'}
            {moduleName ? ` — ${moduleName}` : ''}
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-700">
              Tên *
              <input
                id="module-button-name"
                required
                aria-required="true"
                aria-invalid={fieldError?.name === 'name' ? true : undefined}
                aria-describedby={fieldError?.name === 'name' ? 'module-button-name-error' : undefined}
                className={inputClass}
                value={form.values.name}
                placeholder="Vui lòng nhập tên"
                onChange={(e) => { setForm({ ...form, values: { ...form.values, name: e.target.value } }); clearFieldError('name'); }}
              />
              {fieldError?.name === 'name' ? (
                <span id="module-button-name-error" className="mt-1 block text-sm text-red-800">{fieldError.message}</span>
              ) : null}
            </label>
            <label className="text-sm text-slate-700">
              Mã *
              <input
                id="module-button-code"
                required
                aria-required="true"
                aria-invalid={fieldError?.name === 'code' ? true : undefined}
                aria-describedby={fieldError?.name === 'code' ? 'module-button-code-error' : undefined}
                className={inputClass}
                value={form.values.code}
                readOnly={isFakeRoot}
                placeholder="Vui lòng nhập mã"
                onChange={(e) => { setForm({ ...form, values: { ...form.values, code: e.target.value } }); clearFieldError('code'); }}
              />
              {fieldError?.name === 'code' ? (
                <span id="module-button-code-error" className="mt-1 block text-sm text-red-800">{fieldError.message}</span>
              ) : null}
            </label>
            <label className="text-sm text-slate-700">
              Kết nối
              <input
                className={inputClass}
                value={form.values.urlAddress}
                onChange={(e) => setForm({ ...form, values: { ...form.values, urlAddress: e.target.value } })}
              />
            </label>
            <label className="text-sm text-slate-700">
              Thứ tự
              <input
                id="module-button-px"
                aria-invalid={fieldError?.name === 'px' ? true : undefined}
                aria-describedby={fieldError?.name === 'px' ? 'module-button-px-error' : undefined}
                className={inputClass}
                inputMode="numeric"
                value={form.values.px}
                onChange={(e) => { setForm({ ...form, values: { ...form.values, px: e.target.value } }); clearFieldError('px'); }}
              />
              {fieldError?.name === 'px' ? (
                <span id="module-button-px-error" className="mt-1 block text-sm text-red-800">{fieldError.message}</span>
              ) : null}
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-700">
              <span>Tùy chọn:</span>
              <input
                type="checkbox"
                className="h-11 w-11 shrink-0 p-2.5"
                checked={form.values.zt}
                disabled={isFakeRoot}
                onChange={(e) => setForm({ ...form, values: { ...form.values, zt: e.target.checked } })}
              />
              Hiệu lực
            </label>
            <label className="text-sm text-slate-700 sm:col-span-2">
              Mô tả
              <textarea
                className={inputClass}
                rows={3}
                value={form.values.description}
                onChange={(e) => setForm({ ...form, values: { ...form.values, description: e.target.value } })}
              />
            </label>
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" id="module-button-form-save-btn" aria-controls="module-button-panel" className={btnClass} disabled={busy} onClick={() => void submitForm()}>
              Lưu
            </button>
            <button type="button" className={btnGhost} disabled={busy} onClick={closeForm}>
              Hủy
            </button>
          </div>
        </section>
      )}

      {authButton && (
        <section id="module-button-auth-panel" tabIndex={-1} aria-labelledby="module-button-auth-heading" aria-busy={busy} className="rounded-md border border-slate-200 p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60">
          <h2 id="module-button-auth-heading" className="text-base font-semibold text-slate-900 text-lg font-extrabold tracking-tight">
            Ủy quyền cơ sở — {authButton.name} ({authButton.code})
          </h2>
          {/* dot-2759 (review138 X-36): nhãn đếm 3 trạng thái bền
              vững phía trên branch panel ủy quyền — idle ghi rõ
              chưa xác định, loading/lỗi chưa xác định
              (pagedCountStateLabel showPage:false), loaded
              "Tổng N cơ sở" (rỗng thật Tổng 0 cạnh câu rỗng).
              Không aria-live: loading role=status + lỗi
              role=alert + legend đã chọn đã announce. */}
          <p data-testid="module-button-auth-orgs-count" className="mt-2 text-sm text-slate-600">
            {orgs.kind === 'idle'
              ? 'Chưa xác định tổng số cơ sở được ủy quyền'
              : pagedCountStateLabel({
                  loading: orgs.kind === 'loading',
                  error: orgs.kind === 'error' ? orgs.message : '',
                  total: orgs.kind === 'loaded' ? orgs.options.length : null,
                  unit: 'cơ sở',
                  page: 1,
                  totalPages: null,
                  showPage: false,
                })}
          </p>
          {orgs.kind === 'loading' && <p role="status" className="mt-2 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải danh sách cơ sở…</p>}
          {orgs.kind === 'error' && (
            <p role="alert" className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 rounded-2xl border-l-4 border-l-red-600 shadow-sm text-sm text-red-800">
              {orgs.message}{' '}
              <button type="button" className="inline-flex min-h-[44px] items-center underline" onClick={() => void loadOrgs(authButton.id)}>
                Thử lại
              </button>
            </p>
          )}
          {orgs.kind === 'loaded' && (
            <>
              <p className="mt-2 text-sm text-slate-600">
                <span aria-live="polite">
                  Đã chọn {selectedOrgs.length}/{orgs.options.length} cơ sở.
                </span>{' '}
                Bỏ chọn hết rồi lưu sẽ xóa toàn bộ ủy quyền của nút này.
              </p>
              {orgs.options.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  Chưa có cơ sở cấp trên hiệu lực nào để ủy quyền; nút lưu/ủy quyền tất cả/hủy tất cả bị khóa để không ghi hoặc xóa ủy quyền hiện có một cách mù.
                </p>
              ) : (
                <fieldset className="mt-2">
                  <legend className="sr-only">Cơ sở được ủy quyền</legend>
                  <div tabIndex={0} role="region" aria-label="Danh sách cơ sở được ủy quyền (cuộn dọc)" className="max-h-96 space-y-1 overflow-y-auto">
                  {orgs.options.map((o) => (
                    <label key={o.id} className="flex min-h-[44px] items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        className="h-11 w-11 shrink-0 p-2.5"
                        checked={selectedOrgs.includes(o.id)}
                        disabled={busy}
                        onChange={(e) =>
                          setSelectedOrgs((prev) =>
                            e.target.checked
                              ? [...prev, o.id]
                              : prev.filter((x) => x !== o.id),
                          )
                        }
                      />
                      {o.name}
                      {o.code ? <span className="text-slate-600">({o.code})</span> : null}
                    </label>
                  ))}
                  </div>
                </fieldset>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  id="module-button-auth-save-btn"
                  aria-controls="module-button-auth-panel"
                  className={btnClass}
                  disabled={busy || orgs.options.length === 0}
                  onClick={() => void saveOrgs()}
                >
                  Lưu ủy quyền
                </button>
                <button type="button" id="module-button-auth-all-btn" aria-controls="module-button-auth-panel" className={btnGhost} disabled={busy || orgs.options.length === 0} onClick={() => void authAll(true)}>
                  Ủy quyền tất cả
                </button>
                <button
                  type="button"
                  id="module-button-auth-cancel-all-btn"
                  aria-controls="module-button-auth-panel"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-red-300 px-3 py-2 text-sm text-red-700 disabled:opacity-50"
                  disabled={busy || orgs.options.length === 0}
                  onClick={() => void authAll(false)}
                >
                  Hủy tất cả
                </button>
                <button
                  type="button"
                  id="module-button-auth-close-btn"
                  aria-controls="module-button-panel"
                  className={btnGhost}
                  disabled={busy}
                  onClick={closeAuth}
                >
                  Đóng
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
