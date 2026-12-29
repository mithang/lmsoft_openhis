'use client';

import { useEffect, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import {
  buildRoleSubmitPayload,
  permissionTreeFromRows,
  roleFormFromData,
  roleRowsFromData,
  type PermissionNode,
  type RoleFormValues,
  type RoleRow,
} from '@/lib/role-permission';
import { PermissionTree } from '../vai-tro/PermissionTree';
import { ToChucState } from '../ToChucPremium';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2753 X-36

/**
 * dot-2414 (review16, P0): trang Phân quyền vai trò thật thay bảng
 * generic gõ tay roleId. Gốc không có view riêng cho RoleAuthorize —
 * cây quyền nằm ở bước 2 form vai trò (GetPermissionTree {roleId},
 * checkstate = quyền đã gán) và lưu qua Role/SubmitForm kèm
 * permissionIds; trang này cùng contract: chọn vai trò -> cây quyền
 * hiện tại -> lưu gửi entity vai trò hiện tại (Role_GetFormJson, giữ
 * nguyên Name/Code/px/zt/Description) + permissionIds đã tích.
 * Backend xóa SysRoleAuthorize cũ rồi insert lại theo permissionIds
 * nên cây/form chưa tải thành công thì chặn lưu (fail-closed).
 */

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

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; nodes: PermissionNode[]; values: RoleFormValues };

export function PermissionTreeClient() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  // dot-2660 X-36: null = chưa xác định tổng (đầu/lỗi chưa từng
  // tải được), khác tổng 0 thật.
  const [rolesTotal, setRolesTotal] = useState<number | null>(null);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [roleId, setRoleId] = useState('');
  const [loadState, setLoadState] = useState<LoadState>({ status: 'idle' });
  const [checked, setChecked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  // dot-2623 (review108 X-21): nút lưu không khóa vì chưa chọn vai
  // trò/chưa tải cây nữa (GOV.UK/NHS) — bấm lưu thì lỗi inline cạnh
  // select + aria-invalid/describedby + focus select, banner giữ
  // nguyên; fail-closed cây chưa loaded vẫn chặn POST như cũ.
  const [roleError, setRoleError] = useState(false);
  // dot-2805 (review145 X-21): lỗi lưu khi cây chưa nạp trước chỉ
  // banner đầu trang, nút lưu dưới panel không describedby và
  // focus ở nút xa banner — nay lỗi inline gắn region cây +
  // focus region + nút describedby (banner cũ giữ, inline không
  // role=alert để không announce trùng; GOV.UK/APG, dot-2799).
  const [treeSaveError, setTreeSaveError] = useState(false);
  // dot-2823 (review148 X-21): nút Lưu disabled={saving} (thành
  // công còn chu kỳ nạp lại cây) và nút Tải lại cây unmount cùng
  // nhánh lỗi làm focus rơi BODY suốt chu kỳ, xong không ai trả
  // — pending {gốc, kề, region} + armed gate theo chu kỳ busy
  // thật, chỉ trả khi focus đã rơi BODY (mẫu dot-2752/2811).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    const busy = saving || loadState.status === 'loading';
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
  }, [saving, loadState.status]);

  function failRole(message: string) {
    setError(message);
    setRoleError(true);
    requestAnimationFrame(() => document.getElementById('permission-role-select')?.focus());
  }

  useEffect(() => {
    let cancelled = false;
    setLoadingRoles(true);
    fetch('/api/base?action=Role_GetGridJson&page=1&rows=500', {
      headers: { accept: 'application/json' },
    })
      .then(bffJson)
      .then((data) => {
        if (cancelled) return;
        const parsed = roleRowsFromData(data);
        setRoles(parsed.rows);
        setRolesTotal(parsed.total);
      })
      .catch((e) => {
        if (!cancelled)
          setError(friendlyErrorMessage(e, 'Không tải được danh sách vai trò. Vui lòng thử lại.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRoles(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!roleId) {
      setLoadState({ status: 'idle' });
      setChecked([]);
      return;
    }
    let cancelled = false;
    setLoadState({ status: 'loading' });
    setChecked([]);
    const treeQs = new URLSearchParams({
      action: 'RoleAuthorize_GetPermissionTree',
      roleId,
    });
    const formQs = new URLSearchParams({ action: 'Role_GetFormJson', keyValue: roleId });
    Promise.all([
      fetch(`/api/base?${treeQs.toString()}`, { headers: { accept: 'application/json' } }).then(
        bffJson,
      ),
      fetch(`/api/base?${formQs.toString()}`, { headers: { accept: 'application/json' } }).then(
        bffJson,
      ),
    ])
      .then(([treeData, formData]) => {
        if (cancelled) return;
        const tree = permissionTreeFromRows(treeData);
        const form = roleFormFromData(formData);
        if (form.id !== roleId) throw new Error('Dữ liệu vai trò không khớp vai trò đã chọn');
        setChecked(tree.checked);
        setLoadState({
          status: 'loaded',
          nodes: tree.nodes,
          values: {
            Name: form.Name,
            Code: form.Code,
            px: form.px,
            zt: form.zt,
            Description: form.Description,
          },
        });
      })
      .catch((e) => {
        if (cancelled) return;
        setChecked([]);
        setLoadState({
          status: 'error',
          message: friendlyErrorMessage(
            e,
            'Không tải được cây quyền của vai trò. Chưa lưu được để tránh xóa quyền hiện tại.',
          ),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [roleId, reloadTick]);

  // dot-2805: cây nạp xong sau lỗi chặn lưu thì xóa lỗi inline/
  // banner chặn cũ, không để thông điệp stale cạnh cây đã sẵn sàng.
  useEffect(() => {
    if (treeSaveError && loadState.status === 'loaded') {
      setTreeSaveError(false);
      setError((prev) =>
        prev === 'Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.'
          ? ''
          : prev,
      );
    }
  }, [treeSaveError, loadState.status]);

  async function submit() {
    if (saving || loadingRoles) return;
    if (!roleId) {
      failRole('Vui lòng chọn vai trò trước khi lưu phân quyền.');
      return;
    }
    setRoleError(false);
    // Fail-closed như form vai trò: chưa tải xong cây + entity thì
    // không gửi Role_SubmitForm (permissionIds rỗng giả = xóa quyền).
    if (loadState.status !== 'loaded') {
      setError('Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.');
      setTreeSaveError(true);
      requestAnimationFrame(() =>
        document.getElementById('permission-tree-region')?.focus(),
      );
      return;
    }
    setTreeSaveError(false);
    // dot-2593 review98: bỏ tích hết rồi lưu = xóa hết quyền
    // của vai trò (backend thay toàn bộ SysRoleAuthorize) —
    // hỏi xác nhận như trang quan hệ ủy quyền thuốc, tránh
    // xóa lặng do thao tác nhầm trên cây.
    if (
      checked.length === 0 &&
      !window.confirm(
        'Chưa tích quyền nào — lưu sẽ xóa hết quyền của vai trò này. Tiếp tục?',
      )
    ) {
      return;
    }
    pendingFocusRef.current = { id: 'permission-save-btn', fallbackId: 'permission-reload-btn', panelId: 'permission-tree-region' };
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = buildRoleSubmitPayload(loadState.values, loadState.nodes, checked, roleId);
      const data = await bffJson(
        await fetch('/api/base', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'Role_SubmitForm', ...payload }),
        }),
      );
      const message =
        data && typeof data === 'object'
          ? (data as Record<string, unknown>).message
          : undefined;
      setNotice(
        typeof message === 'string' && message.trim() ? message.trim() : 'Thao tác thành công.',
      );
      setReloadTick((t) => t + 1);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Lưu phân quyền thất bại. Vui lòng thử lại.'));
    } finally {
      setSaving(false);
    }
  }

  // dot-2698 (review128 X-21): select vai trò điều khiển panel
  // cây quyền bên dưới — aria-controls chỉ khi cây đã nạp
  // (IDREF không treo) + announcer thường trực, focus giữ tại
  // select (APG/GOV.UK status).
  const selectedRole = roles.find((r) => r.Id === roleId);
  const treeAnnouncer =
    loadState.status === 'loaded'
      ? `Đã nạp cây quyền cho vai trò ${selectedRole?.Name ?? roleId} bên dưới.`
      : '';

  return (
    <div>
      <p className="mt-1 text-sm text-slate-600">
        Cây quyền hệ thống (menu hiệu lực) theo vai trò: chọn vai trò, tích các quyền được gán rồi
        lưu. Lưu sẽ thay toàn bộ quyền của vai trò bằng danh sách đã tích, như biểu mẫu vai trò
        gốc.
      </p>

      <label
        className="mt-4 block text-sm font-medium text-slate-800"
        htmlFor="permission-role-select"
      >
        Vai trò
      </label>
      <select
        id="permission-role-select"
        required
        aria-required="true"
        aria-invalid={roleError}
        aria-describedby={roleError ? 'permission-role-error' : undefined}
        aria-controls={loadState.status === 'loaded' ? 'permission-tree-panel' : undefined}
        value={roleId}
        disabled={loadingRoles || saving}
        onChange={(e) => {
          setRoleId(e.target.value);
          setNotice('');
          setError('');
          setRoleError(false);
          setTreeSaveError(false);
        }}
        className="mt-1 min-h-[44px] w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-teal-700 focus:bg-white focus:ring-2 focus:ring-teal-600/40 text-slate-900"
      >
        <option value="">==Vui lòng chọn==</option>
        {roles.map((role) => (
          <option key={role.Id} value={role.Id}>
            {role.Name}
            {role.Code ? ` (${role.Code})` : ''}
          </option>
        ))}
      </select>
      <p className="sr-only" role="status">
        {treeAnnouncer}
      </p>
      {roleError ? (
        <span id="permission-role-error" className="mt-1 block text-sm text-red-700">
          Vui lòng chọn vai trò trước khi lưu phân quyền.
        </span>
      ) : null}
      {rolesTotal !== null && rolesTotal > roles.length ? (
        <p className="mt-2 text-sm text-amber-800" aria-live="polite">
          Danh sách vai trò đang hiện {roles.length}/{rolesTotal} mục đầu; vai trò ngoài danh sách
          này phân quyền tại trang Vai trò.
        </p>
      ) : null}

      {/* dot-2753 (review137 X-36): nhãn đếm bền vững danh sách
          vai trò theo rolesTotal (tổng thật, option chỉ trang
          đầu) — lỗi tải suy từ total null chưa từng tải được để
          lỗi lưu không lật nhãn, rỗng thật Tổng 0; amber cắt
          trang trên giữ nguyên. Không aria-live. */}
      <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="permission-roles-count">
        {pagedCountStateLabel({
          loading: loadingRoles,
          error: !loadingRoles && rolesTotal === null ? 'Không tải được danh sách vai trò' : '',
          total: rolesTotal,
          unit: 'vai trò',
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
        <div role="status" className="mt-3 rounded-md border border-teal-200 bg-teal-50 p-3 rounded-2xl border-l-4 border-l-teal-600 bg-gradient-to-b from-teal-50 to-white shadow-sm text-sm text-teal-900">
          {notice}
        </div>
      ) : null}

      {/* dot-2753 (review137 X-36): nhãn đếm bền vững cây quyền
          — idle chưa chọn vai trò ghi rõ chưa xác định (không
          rỗng giả), loading/lỗi chưa xác định, rỗng thật Tổng 0
          cạnh câu rỗng nguyên văn trong PermissionTree, legend
          "Đã chọn" giữ nguyên. */}
      <p className="his-table-count mt-4 text-sm text-slate-600" data-testid="permission-tree-count">
        {!roleId
          ? 'Chưa chọn vai trò — chưa xác định tổng số quyền'
          : pagedCountStateLabel({
              loading: loadState.status === 'loading' || (loadState.status === 'idle' && !!roleId),
              error: loadState.status === 'error' ? loadState.message : '',
              total: loadState.status === 'loaded' ? loadState.nodes.length : null,
              unit: 'quyền',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
      </p>

      <div
        id="permission-tree-region"
        tabIndex={-1}
        aria-busy={saving || loadState.status === 'loading'}
        aria-describedby={treeSaveError ? 'permission-tree-save-error' : undefined}
        className="mt-4"
      >
        {treeSaveError ? (
          <p id="permission-tree-save-error" className="mb-3 text-sm font-medium text-red-700">
            Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.
          </p>
        ) : null}
        {loadingRoles ? (
          <ToChucState kind="loading" role="status">Đang tải danh sách vai trò…</ToChucState>
        ) : !roleId ? (
          // dot-2660 X-36: prompt chọn chỉ khi thật có vai trò để
          // chọn; chưa tải được/rỗng thật ghi đúng trạng thái.
          <p className="text-sm text-slate-600">
            {rolesTotal === null
              ? 'Chưa xác định được danh sách vai trò có rỗng hay không.'
              : roles.length === 0
                ? 'Chưa có vai trò nào.'
                : 'Vui lòng chọn một bản ghi'}
          </p>
        ) : loadState.status === 'loading' ? (
          <ToChucState kind="loading" role="status">Đang tải cây quyền…</ToChucState>
        ) : loadState.status === 'error' ? (
          <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
            <p>{loadState.message}</p>
            <button
              type="button"
              id="permission-reload-btn"
              aria-controls="permission-tree-region"
              onClick={() => {
                pendingFocusRef.current = { id: 'permission-reload-btn', fallbackId: 'permission-save-btn', panelId: 'permission-tree-region' };
                setTreeSaveError(false);
                setReloadTick((t) => t + 1);
              }}
              className="mt-2 inline-flex min-h-[44px] items-center rounded-md border border-red-300 px-4 py-2 font-medium hover:bg-red-100 rounded-xl bg-white shadow-sm focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              Tải lại cây quyền
            </button>
          </div>
        ) : loadState.status === 'loaded' ? (
          <section
            id="permission-tree-panel"
            aria-label={`Cây quyền của vai trò ${selectedRole?.Name ?? roleId}`}
          >
            <PermissionTree
              nodes={loadState.nodes}
              checked={checked}
              disabled={saving}
              onChange={setChecked}
            />
          </section>
        ) : null}
      </div>

      <button
        type="button"
        id="permission-save-btn"
        aria-controls="permission-tree-region"
        onClick={() => void submit()}
        disabled={saving || loadingRoles}
        aria-describedby={treeSaveError ? 'permission-tree-save-error' : undefined}
        className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 rounded-xl bg-gradient-to-br from-teal-700 to-teal-900 font-semibold shadow-md ring-1 ring-teal-950/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:opacity-60"
      >
        {saving ? 'Đang lưu…' : 'Lưu phân quyền'}
      </button>
      {roleId && loadState.status !== 'loaded' ? (
        <p className="mt-2 text-sm text-amber-800">
          Chưa lưu được cho tới khi cây quyền tải thành công, để không xóa quyền hiện tại của vai trò.
        </p>
      ) : null}
    </div>
  );
}
