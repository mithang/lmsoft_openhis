'use client';

import { useEffect, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2753 X-36

/**
 * dot-2394 (A012/A014 verify386): "Ủy quyền cơ sở" cho ứng dụng.
 * Gốc Areas/Sys Application/Index: btn_authorg lấy Id dòng chọn (chưa
 * chọn -> "Vui lòng chọn một bản ghi") mở modal Organizes?keyValue=Id;
 * Organizes.cshtml treeview showcheck /Sys/Organize/GetAuthOrganizeList
 * {appid:keyValue}, submit POST /Sys/Application/UpdateAuthOrganizeList
 * ?keyValue=Id {orgList:String(checkedNodes)}.
 * Contract HOSP.API: Organize_GetAuthOrganizeList {appid} trả Node phẳng
 * {id=Organize.Id, text=Name, value=Code, parentId=null, showcheck=true,
 * checkstate=Count(đã ủy quyền cho app), hasChildren=false} cho mọi tổ
 * chức zt=1 (Areas OrganizeController.GetAuthOrganizeList);
 * Application_UpdateAuthOrganizeList {keyValue, orgList[]} ghi thật,
 * API chặn keyValue/orgList rỗng thay success giả của controller gốc
 * (guard IsNullOrWhiteSpace rồi vẫn Success) — UI chặn trước cùng
 * message, không gửi payload rỗng.
 * dot-2426 (review vòng 26, A008/A009): "Ủy quyền tất cả"/"Hủy tất
 * cả" đưa về đúng khối này như modal Organizes gốc, qua confirm
 * nguyên văn $.modalConfirm gốc trước POST; trước đây chúng là
 * rowAction ở bảng CRUD phía dưới không confirm (một click nhầm
 * AuthCancelAllOrganize xóa sạch Sys_OrganizeApplication) và
 * checkbox tại đây không nạp lại sau cấp/thu tất cả ở bảng dưới nên
 * lưu danh sách tích cũ revert lặng lẽ trạng thái mới. Nay ghi xong
 * nạp lại checkbox từ GetAuthOrganizeList.
 */

export interface AuthOrganizeNode {
  id: string;
  text: string;
  /** Code tổ chức (Node.value gốc) — chỉ hiển thị, orgList gửi id. */
  code: string;
  checked: boolean;
}

export interface ApplicationOption {
  id: string;
  name: string;
}

const MALFORMED_ORGS =
  'Dữ liệu cơ sở ủy quyền trả về không đúng định dạng, chưa thể hiển thị/lưu';

/** checkstate backend là int Count >= 0 — sai kiểu/dạng là dữ liệu
 * hỏng (null), không lặng lẽ thành unchecked (dot-2512). */
function checkstateCount(v: unknown): number | null {
  if (typeof v === 'number') {
    return Number.isSafeInteger(v) && v >= 0 ? v : null;
  }
  if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
    const n = Number(v.trim());
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

/** Id tổ chức/ứng dụng gửi keyValue/orgList: không '*'/phẩy/trắng. */
function authIdText(v: unknown): string {
  if (typeof v !== 'string') return '';
  const id = v.trim();
  // dot-2597: cap 200 đồng bộ validator BFF dot-2590 — id dài hơn
  // chọn được ở UI rồi lưu mới bị BFF chặn là trạng thái giả.
  return id && id !== '*' && id.length <= 200 && !/[\s,]/.test(id) ? id : '';
}

/**
 * dot-2512 (review71 A117): Node phẳng GetAuthOrganizeList typed
 * fail-closed như orgSelectionFromRows A111 — non-array, dòng
 * non-object, thiếu id/text, value sai kiểu, parentId/showcheck/
 * hasChildren lệch spec Node gốc (null/true/false) hay checkstate
 * không phải int Count >= 0 đều ném lỗi; caller bắt lỗi, hiện
 * thông báo + loadedAppId rỗng khóa lưu, không lưu danh sách
 * thiếu/sai thu hồi ủy quyền thật. [] thật giữ nguyên; trùng id
 * gộp một nút, checked OR để không mất ủy quyền ở dòng trùng.
 */
export function authOrganizeNodesFromData(data: unknown): AuthOrganizeNode[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED_ORGS);
  const byId = new Map<string, AuthOrganizeNode>();
  for (const r of data) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) {
      throw new Error(MALFORMED_ORGS);
    }
    const row = r as Record<string, unknown>;
    // dot-2590 (A014): identityText ép id số/'*'/phẩy thành Id
    // chọn được rồi BFF chặn lúc lưu; text số thành tên giả.
    const id = authIdText(row.id);
    const text = typeof row.text === 'string' ? row.text.trim() : '';
    const count = checkstateCount(row.checkstate);
    if (
      !id ||
      !text ||
      count === null ||
      (row.value !== null &&
        row.value !== undefined &&
        typeof row.value !== 'string') ||
      (row.parentId !== undefined && row.parentId !== null) ||
      (row.showcheck !== undefined && row.showcheck !== true) ||
      (row.hasChildren !== undefined && row.hasChildren !== false) ||
      (row.isexpand !== undefined && row.isexpand !== true) ||
      (row.complete !== undefined && row.complete !== true)
    ) {
      throw new Error(MALFORMED_ORGS);
    }
    const code = typeof row.value === 'string' ? row.value.trim() : '';
    const existing = byId.get(id);
    if (existing) {
      existing.checked = existing.checked || count > 0;
    } else {
      byId.set(id, {
        id,
        text,
        code,
        checked: count > 0,
      });
    }
  }
  return [...byId.values()];
}

/** Application_GetGridJson kind 'paged': {rows:[{Id,Name,...}], total trang, records}. */
export function applicationOptionsFromData(data: unknown): {
  options: ApplicationOption[];
  total: number;
} {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { options: [], total: 0 };
  const rows = Array.isArray((data as Record<string, unknown>).rows)
    ? ((data as Record<string, unknown>).rows as unknown[])
    : [];
  // dot-2843: total của BFF 'paged' là số trang, đếm bản ghi ở
  // records (mảng trần records = độ dài) — đọc records trước như
  // BaseCrudClient normalizeRows, total chỉ dự phòng shape cũ.
  const rawTotal =
    (data as Record<string, unknown>).records ??
    (data as Record<string, unknown>).total;
  const total =
    typeof rawTotal === 'number' && Number.isSafeInteger(rawTotal) && rawTotal >= 0
      ? rawTotal
      : rows.length;
  const seen = new Set<string>();
  const options: ApplicationOption[] = [];
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const row = r as Record<string, unknown>;
    // dot-2597 (A014): options chào đúng Id gửi được keyValue —
    // '*'/phẩy/số ép chuỗi trước đây chọn được rồi AuthAll/Update
    // mới vỡ (hoặc wildcard lọt builder cũ); tên số không thành
    // tên giả, lùi về id như tên trống.
    const id = authIdText(row.Id);
    const name = typeof row.Name === 'string' ? row.Name.trim() : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    options.push({ id, name: name || id });
  }
  return { options, total };
}

/**
 * Payload A014; thiếu ứng dụng hoặc không tổ chức nào -> null
 * (không gửi). dot-2590: '*'/phẩy/khoảng trắng trong khóa/Id tổ
 * chức cũng null thay vì gửi để BFF/domain tách thành Id khác;
 * trùng khác hoa thường dedupe như domain Distinct
 * OrdinalIgnoreCase + validator BFF.
 */
export function buildUpdateAuthOrganizePayload(
  appId: string,
  checkedOrgIds: string[],
): { keyValue: string; orgList: string[] } | null {
  const keyValue = authIdText(appId);
  const orgList: string[] = [];
  const seen = new Set<string>();
  for (const raw of checkedOrgIds) {
    if (!raw.trim()) continue;
    const id = authIdText(raw);
    if (!id) return null;
    const lower = id.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      orgList.push(id);
    }
  }
  if (!keyValue || orgList.length === 0) return null;
  return { keyValue, orgList };
}

export const AUTH_ALL_CONFIRM = 'Ủy quyền cho tất cả cơ sở';
export const AUTH_CANCEL_ALL_CONFIRM = 'Hủy tất cả ủy quyền';

/** Payload A008/A009; thiếu ứng dụng -> null (không POST). */
export function buildAuthAllPayload(
  appId: string,
  all: boolean,
): { action: string; keyValue: string } | null {
  // dot-2597: cùng chuẩn Id với buildUpdateAuthOrganizePayload —
  // trước đây chỉ trim nên '*'/phẩy/khoảng trắng gửi thẳng POST
  // AuthAll/AuthCancelAll (xóa sạch ủy quyền) chờ BFF/domain chặn.
  const keyValue = authIdText(appId);
  if (!keyValue) return null;
  return {
    action: all ? 'Application_AuthAllOrganize' : 'Application_AuthCancelAllOrganize',
    keyValue,
  };
}

/** dot-2426: chỉ lưu A014 khi danh sách cơ sở đã nạp thành công cho
 * đúng ứng dụng đang chọn (không lưu stale sau lỗi/đổi ứng dụng). */
export function canSaveAuthOrganize(state: {
  appId: string;
  loadedAppId: string;
  loadingOrgs: boolean;
  saving: boolean;
  checkedCount: number;
}): boolean {
  return (
    state.appId.trim() !== '' &&
    state.loadedAppId === state.appId &&
    !state.loadingOrgs &&
    !state.saving &&
    state.checkedCount > 0
  );
}

async function bffJson(res: Response): Promise<unknown> {
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: string;
  } | null;
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data;
}

export function ApplicationOrganizeAuth() {
  const [apps, setApps] = useState<ApplicationOption[]>([]);
  // dot-2660 X-36: null = chưa xác định tổng (đầu/lỗi chưa từng
  // tải được), khác tổng 0 thật; lỗi tải lại sau khi đã có dữ
  // liệu giữ total cũ khớp danh sách đang hiện.
  const [appsTotal, setAppsTotal] = useState<number | null>(null);
  const [appId, setAppId] = useState('');
  const [orgs, setOrgs] = useState<AuthOrganizeNode[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // dot-2620 (review107 X-21): lỗi chưa chọn ứng dụng/tổ chức gắn
  // select/nhóm cơ sở (aria-invalid/describedby + inline + focus).
  const [appError, setAppError] = useState(false);
  const [orgError, setOrgError] = useState(false);
  // dot-2805 (review145 X-21): Lưu/ủy quyền tất cả trước khóa
  // disabled vì chưa chọn ứng dụng/chưa nạp cơ sở/chưa tích —
  // failApp/failOrgs không tới được. Nay nút chỉ khóa khi đang
  // lưu/tải danh sách ứng dụng; bấm khi chưa nạp thì lỗi inline
  // gắn region cơ sở + focus region + nút describedby
  // (GOV.UK/NHS, dot-2623/2799), POST vẫn fail-closed.
  const [orgBlockedError, setOrgBlockedError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedAppId, setLoadedAppId] = useState('');
  // dot-2840 (review151 X-21): nút Lưu/tất cả/Tải lại
  // disabled={saving/loading} làm focus rơi BODY suốt chu kỳ,
  // xong không ai trả (thành công còn reloadTick khóa nút tiếp)
  // — pending {gốc, kề, panel} + armed gate theo chu kỳ thật,
  // chỉ trả khi focus đã rơi BODY (mẫu dot-2752/2811/2823/2828);
  // rAF thấy gốc còn disabled (reload vừa bắt đầu) thì giữ
  // pending chờ chu kỳ tải xong, không tiêu sớm.
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (saving || loadingApps || loadingOrgs) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    requestAnimationFrame(() => {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      if (origin?.disabled) return;
      if (pendingFocusRef.current !== target) return;
      pendingFocusRef.current = null;
      pendingFocusArmedRef.current = false;
      if (document.activeElement === document.body) {
        const fallback = document.getElementById(target.fallbackId) as
          | HTMLButtonElement
          | HTMLInputElement
          | HTMLSelectElement
          | null;
        if (origin && !origin.disabled) origin.focus();
        else if (fallback && !fallback.disabled) fallback.focus();
        else document.getElementById(target.panelId)?.focus();
      }
    });
  }, [saving, loadingApps, loadingOrgs]);

  useEffect(() => {
    let cancelled = false;
    setLoadingApps(true);
    fetch('/api/base?action=Application_GetGridJson&page=1&rows=500', {
      headers: { accept: 'application/json' },
    })
      .then(bffJson)
      .then((data) => {
        if (cancelled) return;
        const parsed = applicationOptionsFromData(data);
        setApps(parsed.options);
        setAppsTotal(parsed.total);
      })
      .catch((e) => {
        if (!cancelled)
          setError(friendlyErrorMessage(e, 'Không tải được danh sách ứng dụng. Vui lòng thử lại.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingApps(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  useEffect(() => {
    if (!appId) {
      setOrgs([]);
      setChecked(new Set());
      setLoadedAppId('');
      return;
    }
    let cancelled = false;
    setLoadingOrgs(true);
    setError('');
    // Không xóa notice tại đây: reload sau lưu (reloadTick) phải giữ
    // "Thao tác thành công."; đổi ứng dụng mới xóa ở onChange.
    const qs = new URLSearchParams({ action: 'Organize_GetAuthOrganizeList', appid: appId });
    fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } })
      .then(bffJson)
      .then((data) => {
        if (cancelled) return;
        const nodes = authOrganizeNodesFromData(data);
        setLoadedAppId(appId);
        setOrgs(nodes);
        setChecked(new Set(nodes.filter((n) => n.checked).map((n) => n.id)));
      })
      .catch((e) => {
        if (!cancelled) {
          setLoadedAppId('');
          setOrgs([]);
          setChecked(new Set());
          setError(
            friendlyErrorMessage(e, 'Không tải được danh sách cơ sở ủy quyền. Vui lòng thử lại.'),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingOrgs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appId, reloadTick]);

  function failApp(message: string) {
    setError(message);
    setAppError(true);
    requestAnimationFrame(() => document.getElementById('auth-app-select')?.focus());
  }

  function failOrgs(message: string) {
    setError(message);
    setOrgError(true);
    requestAnimationFrame(() => document.getElementById('auth-org-list')?.focus());
  }

  function failOrgBlocked() {
    setError('Danh sách cơ sở chưa nạp xong. Vui lòng tải lại rồi thử lại.');
    setOrgBlockedError(true);
    requestAnimationFrame(() =>
      document.getElementById('auth-org-region')?.focus(),
    );
  }

  // dot-2805: cơ sở nạp xong sau lỗi chặn lưu thì xóa lỗi cũ.
  useEffect(() => {
    if (orgBlockedError && appId && loadedAppId === appId && !loadingOrgs) {
      setOrgBlockedError(false);
      setError((prev) =>
        prev === 'Danh sách cơ sở chưa nạp xong. Vui lòng tải lại rồi thử lại.'
          ? ''
          : prev,
      );
    }
  }, [orgBlockedError, appId, loadedAppId, loadingOrgs]);

  async function submit() {
    if (saving) return;
    if (!appId) {
      failApp('Vui lòng chọn một bản ghi');
      return;
    }
    if (loadedAppId !== appId || loadingOrgs) {
      failOrgBlocked();
      return;
    }
    setOrgBlockedError(false);
    const payload = buildUpdateAuthOrganizePayload(appId, [...checked]);
    if (!payload) {
      failOrgs('Vui lòng chọn tổ chức được ủy quyền.');
      return;
    }
    pendingFocusRef.current = { id: 'auth-org-save-btn', fallbackId: 'auth-org-reload-btn', panelId: 'auth-org-region' };
    setSaving(true);
    setError('');
    setNotice('');
    setAppError(false);
    setOrgError(false);
    try {
      const res = await fetch('/api/base', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ action: 'Application_UpdateAuthOrganizeList', ...payload }),
      });
      await bffJson(res);
      setNotice('Thao tác thành công.');
      setReloadTick((t) => t + 1);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không lưu được ủy quyền cơ sở. Vui lòng thử lại.'));
    } finally {
      setSaving(false);
    }
  }

  async function authAll(all: boolean) {
    if (saving) return;
    if (!appId) {
      failApp('Vui lòng chọn một bản ghi');
      return;
    }
    // dot-2805: ủy quyền/hủy tất cả không cần danh sách cơ sở
    // đã nạp (payload chỉ keyValue như gốc) — không chặn thêm.
    setOrgBlockedError(false);
    if (all && !window.confirm(AUTH_ALL_CONFIRM)) return;
    if (!all && !window.confirm(AUTH_CANCEL_ALL_CONFIRM)) return;
    const payload = buildAuthAllPayload(appId, all);
    if (!payload) return;
    pendingFocusRef.current = {
      id: all ? 'auth-org-auth-all-btn' : 'auth-org-cancel-all-btn', fallbackId: 'auth-org-reload-btn', panelId: 'auth-org-region',
    };
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/base', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      await bffJson(res);
      setNotice('Thao tác thành công.');
      setReloadTick((t) => t + 1);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không thực hiện được ủy quyền. Vui lòng thử lại.'));
    } finally {
      setSaving(false);
    }
  }

  // dot-2698 (review128 X-21): select ứng dụng điều khiển panel
  // danh sách cơ sở bên dưới — aria-controls chỉ khi panel mounted
  // (IDREF không treo) + announcer thường trực báo đã nạp cho ứng
  // dụng nào, focus giữ tại select (APG/GOV.UK status).
  const selectedApp = apps.find((a) => a.id === appId);
  const orgPanelReady =
    !!appId && loadedAppId === appId && !loadingOrgs && orgs.length > 0;
  const orgAnnouncer =
    !!appId && loadedAppId === appId && !loadingOrgs
      ? orgs.length > 0
        ? `Đã nạp danh sách ${orgs.length} cơ sở cho ứng dụng ${selectedApp?.name ?? appId} bên dưới.`
        : `Ứng dụng ${selectedApp?.name ?? appId} chưa có cơ sở nào đang hoạt động.`
      : '';

  return (
    <section aria-labelledby="auth-org-heading" className="mt-6">
      <h2 id="auth-org-heading" className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">Ủy quyền cơ sở</h2>
      <p className="mt-1 text-sm text-slate-600">
        Chọn ứng dụng rồi tích các cơ sở được ủy quyền, như chức năng gốc. Lưu sẽ ghi danh sách đã
        tích cho ứng dụng đó.
      </p>
      <label className="mt-3 block text-sm font-medium text-slate-800" htmlFor="auth-app-select">
        Ứng dụng
      </label>
      <select
        id="auth-app-select"
        value={appId}
        required
        aria-required="true"
        aria-invalid={appError}
        aria-describedby={appError ? 'auth-app-error' : undefined}
        aria-controls={orgPanelReady ? 'auth-org-list' : undefined}
        onChange={(e) => { setAppId(e.target.value); setNotice(''); setAppError(false); setOrgError(false); setOrgBlockedError(false); }}
        disabled={loadingApps || saving}
        className="mt-1 min-h-[44px] w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40 text-slate-900"
      >
        <option value="">==Vui lòng chọn==</option>
        {apps.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
      <p className="sr-only" role="status">
        {orgAnnouncer}
      </p>
      {appError ? (
        <p id="auth-app-error" className="mt-1 text-sm text-red-700">
          Vui lòng chọn một bản ghi
        </p>
      ) : null}
      {appsTotal !== null && appsTotal > apps.length ? (
        <p className="mt-2 text-sm text-amber-800" aria-live="polite">
          Danh sách ứng dụng đang hiện {apps.length}/{appsTotal} mục đầu; ứng dụng ngoài danh sách
          này chưa chọn được tại đây.
        </p>
      ) : null}
      {/* dot-2753 (review137 X-36): nhãn đếm bền vững danh sách
          ứng dụng theo appsTotal (tổng thật, option chỉ trang
          đầu) — lỗi tải suy từ total null chưa từng tải được để
          lỗi lưu không lật nhãn, tải lại loading thắng total cũ,
          rỗng thật Tổng 0; amber cắt trang trên giữ nguyên. */}
      <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="auth-apps-count">
        {pagedCountStateLabel({
          loading: loadingApps,
          error: !loadingApps && appsTotal === null ? 'Không tải được danh sách ứng dụng' : '',
          total: appsTotal,
          unit: 'ứng dụng',
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>
      {error ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="mt-3 rounded-md border border-[#C7DFEE] bg-[#F4F9FC] p-3 rounded-2xl border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white shadow-sm text-sm text-[#062F49]">
          {notice}
        </div>
      ) : null}
      {/* dot-2753 (review137 X-36): nhãn đếm bền vững cơ sở ủy
          quyền — idle chưa chọn ứng dụng ghi rõ chưa xác định
          (không rỗng giả), loading (kể cả khoảnh khắc vừa chọn,
          loadedAppId còn lệch và chưa có lỗi) / lỗi tải cơ sở
          (loadedAppId lệch kèm error) chưa xác định thắng danh
          sách cũ, rỗng thật Tổng 0 cạnh câu rỗng nguyên văn. */}
      <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="auth-orgs-count">
        {!appId
          ? 'Chưa chọn ứng dụng — chưa xác định tổng số cơ sở'
          : pagedCountStateLabel({
              loading: loadingOrgs || (!!appId && loadedAppId !== appId && !error),
              error: !!appId && !loadingOrgs && loadedAppId !== appId ? error : '',
              total: loadedAppId === appId && appId ? orgs.length : null,
              unit: 'cơ sở',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
      </p>
      <div
        id="auth-org-region"
        tabIndex={-1}
        aria-busy={saving || loadingApps || loadingOrgs}
        aria-describedby={orgBlockedError ? 'auth-org-blocked-error' : undefined}
      >
        {orgBlockedError ? (
          <p id="auth-org-blocked-error" className="mt-3 text-sm font-medium text-red-700">
            Danh sách cơ sở chưa nạp xong. Vui lòng tải lại rồi thử lại.
          </p>
        ) : null}
      {loadingApps ? (
        <p role="status" className="mt-3 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải danh sách ứng dụng…</p>
      ) : !appId ? (
        // dot-2660 X-36: prompt chọn chỉ khi thật có ứng dụng để
        // chọn; chưa tải được/rỗng thật ghi đúng trạng thái.
        <p className="mt-3 text-sm text-slate-600">
          {appsTotal === null
            ? 'Chưa xác định được danh sách ứng dụng có rỗng hay không.'
            : apps.length === 0
              ? 'Chưa có ứng dụng nào.'
              : 'Vui lòng chọn một bản ghi'}
        </p>
      ) : loadingOrgs ? (
        <p role="status" className="mt-3 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải danh sách cơ sở…</p>
      ) : orgs.length === 0 ? (
        // dot-2660 X-36: rỗng chỉ khẳng định khi đã tải thành
        // công cho ứng dụng đang chọn; lỗi tải orgs=[] không
        // phải "chưa có cơ sở" đã xác nhận.
        <p className="mt-3 text-sm text-slate-600">
          {loadedAppId === appId
            ? 'Chưa có cơ sở nào đang hoạt động.'
            : 'Chưa xác định được danh sách cơ sở có rỗng hay không.'}
        </p>
      ) : (
        <>
        {orgError ? (
          <p id="auth-org-error" className="mt-3 text-sm text-red-700">
            Vui lòng chọn tổ chức được ủy quyền.
          </p>
        ) : null}
        <div id="auth-org-list" tabIndex={0} role="region" aria-label="Danh sách cơ sở được ủy quyền (cuộn dọc)" aria-describedby={orgError ? 'auth-org-error' : undefined} className="mt-3 max-h-80 overflow-y-auto rounded-md border border-slate-200 p-2 rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-inner">
          {orgs.map((org) => (
            <label
              key={org.id}
              className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-slate-800 hover:bg-slate-100"
            >
              <input
                type="checkbox"
                disabled={saving}
                checked={checked.has(org.id)}
                onChange={(e) => {
                  setChecked((prev) => {
                    const next = new Set(prev);
                    if (e.target.checked) next.add(org.id);
                    else next.delete(org.id);
                    return next;
                  });
                  if (e.target.checked) setOrgError(false);
                }}
                className="h-11 w-11 shrink-0 p-2.5"
              />
              <span>
                {org.text}
                {org.code ? <span className="text-slate-500"> ({org.code})</span> : null}
              </span>
            </label>
          ))}
        </div>
        </>
      )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          id="auth-org-save-btn"
          aria-controls="auth-org-region"
          onClick={() => void submit()}
          disabled={saving || loadingApps}
          aria-describedby={orgBlockedError ? 'auth-org-blocked-error' : undefined}
          className="inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {saving ? 'Đang lưu…' : 'Lưu ủy quyền cơ sở'}
        </button>
        <button
          type="button"
          id="auth-org-auth-all-btn"
          aria-controls="auth-org-region"
          onClick={() => void authAll(true)}
          disabled={saving || loadingApps}
          aria-describedby={orgBlockedError ? 'auth-org-blocked-error' : undefined}
          className="inline-flex min-h-[44px] items-center rounded-md border border-[#0A4D73] px-4 py-2 text-sm font-medium text-[#073B5C] hover:bg-[#F4F9FC] disabled:opacity-60"
        >
          Ủy quyền tất cả
        </button>
        <button
          type="button"
          id="auth-org-cancel-all-btn"
          aria-controls="auth-org-region"
          onClick={() => void authAll(false)}
          disabled={saving || loadingApps}
          aria-describedby={orgBlockedError ? 'auth-org-blocked-error' : undefined}
          className="inline-flex min-h-[44px] items-center rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          Hủy tất cả
        </button>
        <button
          type="button"
          id="auth-org-reload-btn"
          aria-controls="auth-org-region"
          onClick={() => {
            pendingFocusRef.current = { id: 'auth-org-reload-btn', fallbackId: 'auth-org-save-btn', panelId: 'auth-org-region' };
            setReloadTick((t) => t + 1);
          }}
          disabled={saving || loadingApps || loadingOrgs}
          className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          Tải lại
        </button>
      </div>
    </section>
  );
}
