'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import {
  fetchRoleUsers,
  needsClearRoleUsersConfirm,
  roleUsersBlockReason,
  saveRoleUsers,
  type RoleUserOption,
  type RoleUsersFetch,
} from '@/lib/role-users';

/**
 * dot-2419 (review vòng 19, A203/X-27): panel "Người dùng vai trò"
 * đúng btn_users gốc — cây cơ sở > khoa > người dùng của cơ sở hiện
 * tại (User_GetSysUserSelectorTree from=rolerelatioinuser), người
 * đang gán vai trò tích sẵn, bấm lưu mới ghi Role_SubmitRoleUser
 * {userList:[{First:UserId, Second:OrganizeId}]}; bỏ tích hết =
 * xóa hết người dùng của vai trò như gốc (có hỏi xác nhận). Chưa
 * nạp thành công / nạp lỗi / không có người dùng nào / vai trò hệ
 * thống '*' thì khóa nút lưu, không lưu mù (domain xóa hết rồi
 * chèn lại). Thay ô nhập tay mã người dùng csv trước đây.
 */

const browserFetch: RoleUsersFetch = (input, init) => fetch(input, init);

type PanelState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; options: RoleUserOption[]; initial: string[] };

export function RoleUsersPanel({
  roleId,
  roleName,
  roleOrganizeId,
  onClose,
  onSaved,
}: {
  roleId: string;
  roleName: string;
  roleOrganizeId: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const blockReason = roleUsersBlockReason(roleOrganizeId);
  const [state, setState] = useState<PanelState>({ kind: 'loading' });
  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const token = ++requestRef.current;
    setState({ kind: 'loading' });
    setSelected([]);
    setSaveError('');
    try {
      const data = await fetchRoleUsers(browserFetch, roleId);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', options: data.options, initial: data.selected });
      setSelected(data.selected);
    } catch (e) {
      if (requestRef.current !== token) return;
      setState({
        kind: 'error',
        message: friendlyErrorMessage(
          e,
          'Không tải được cây người dùng. Chưa lưu được để tránh xóa gán hiện tại.',
        ),
      });
    }
  }, [roleId]);

  useEffect(() => {
    if (!blockReason) void load();
  }, [load, blockReason]);

  const toggle = (key: string, checked: boolean) => {
    setSelected((prev) =>
      checked ? [...prev.filter((k) => k !== key), key] : prev.filter((k) => k !== key),
    );
    setSaveError('');
  };

  const canSave =
    !blockReason && state.kind === 'loaded' && state.options.length > 0 && !saving;

  const onSave = async () => {
    if (state.kind !== 'loaded' || !canSave) return;
    if (
      needsClearRoleUsersConfirm(state.initial, selected) &&
      !window.confirm(
        'Bỏ chọn hết sẽ xóa toàn bộ người dùng của vai trò này. Tiếp tục lưu?',
      )
    ) {
      return;
    }
    const token = ++requestRef.current;
    setSaving(true);
    setSaveError('');
    try {
      await saveRoleUsers(browserFetch, roleId, state.options, selected);
    } catch (e) {
      if (requestRef.current === token) {
        setSaveError(friendlyErrorMessage(e, 'Gán người dùng thất bại. Vui lòng thử lại.'));
      }
      setSaving(false);
      return;
    }
    // Lưu xong nạp lại để hiện đúng trạng thái đã ghi.
    try {
      const fresh = await fetchRoleUsers(browserFetch, roleId);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', options: fresh.options, initial: fresh.selected });
      setSelected(fresh.selected);
      onSaved('Thao tác thành công');
    } catch (e) {
      if (requestRef.current !== token) return;
      setState({
        kind: 'error',
        message: `Đã lưu nhưng tải lại trạng thái thất bại: ${friendlyErrorMessage(e, 'Không gọi được API gốc')}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const kw = filter.trim().toLowerCase();
  const groups: { group: string; options: RoleUserOption[] }[] = [];
  if (state.kind === 'loaded') {
    for (const o of state.options) {
      if (
        kw &&
        !o.name.toLowerCase().includes(kw) &&
        !o.code.toLowerCase().includes(kw)
      ) {
        continue;
      }
      const last = groups[groups.length - 1];
      if (last && last.group === o.group) last.options.push(o);
      else groups.push({ group: o.group, options: [o] });
    }
  }

  return (
    <section
      aria-label="Gán người dùng cho vai trò"
      className="mt-4 rounded-md border border-slate-200 p-4"
    >
      <h2 className="text-base font-semibold text-slate-900">
        Người dùng vai trò: {roleName}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Người dùng theo cơ sở/khoa như cây chọn gốc; người đang gán vai trò này được tích
        sẵn. Tích/bỏ tích rồi lưu — bỏ tích hết và lưu sẽ xóa toàn bộ người dùng của vai
        trò.
      </p>

      {blockReason ? (
        <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {blockReason}
        </p>
      ) : null}

      {!blockReason && state.kind === 'loading' ? (
        <p className="mt-3 text-sm text-slate-600">Đang tải cây người dùng…</p>
      ) : null}

      {!blockReason && state.kind === 'error' ? (
        <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-700">Không tải được cây người dùng: {state.message}</p>
          <button
            type="button"
            disabled={saving}
            onClick={() => void load()}
            className="mt-2 inline-flex min-h-[40px] items-center rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      {!blockReason && state.kind === 'loaded' ? (
        state.options.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Không có người dùng nào trong cây chọn của cơ sở hiện tại (hệ thống gốc trả
            danh sách rỗng). Chưa thể lưu từ trạng thái này.
          </p>
        ) : (
          <>
            <label className="mt-3 block max-w-md text-sm font-medium text-slate-800">
              Tìm người dùng
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Họ tên/Mã nhân viên"
                className="mt-1 min-h-[40px] w-full max-w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <fieldset className="mt-3">
              <legend className="text-sm font-medium text-slate-700">
                Người dùng ({selected.length}/{state.options.length} đã chọn)
              </legend>
              <div className="mt-2 max-h-96 overflow-y-auto rounded-md border border-slate-200 p-3">
                {groups.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    Không có người dùng nào khớp từ khóa tìm kiếm.
                  </p>
                ) : (
                  groups.map((g, gi) => (
                    <div key={`${g.group}-${gi}`} className={gi > 0 ? 'mt-3' : ''}>
                      <p className="text-xs font-semibold tracking-wide text-slate-500">
                        {g.group}
                      </p>
                      <ul className="mt-1 space-y-2">
                        {g.options.map((o) => (
                          <li key={o.key}>
                            <label className="flex items-center gap-2 text-sm text-slate-900">
                              <input
                                type="checkbox"
                                checked={selected.includes(o.key)}
                                disabled={saving}
                                onChange={(e) => toggle(o.key, e.target.checked)}
                                className="h-4 w-4"
                              />
                              <span>{o.name}</span>
                              {o.code ? (
                                <span className="font-mono text-xs text-slate-500">
                                  {o.code}
                                </span>
                              ) : null}
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            </fieldset>
          </>
        )
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="role-users-save"
          disabled={!canSave}
          onClick={() => void onSave()}
          className="inline-flex min-h-[40px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:bg-slate-400"
        >
          {saving ? 'Đang lưu…' : 'Lưu gán người dùng'}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onClose}
          className="inline-flex min-h-[40px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-60"
        >
          Hủy
        </button>
        {saveError ? (
          <span aria-live="polite" className="text-sm text-red-700">
            {saveError}
          </span>
        ) : null}
      </div>
    </section>
  );
}
