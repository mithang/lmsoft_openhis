'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import {
  fetchRoleUsers,
  needsClearRoleUsersConfirm,
  roleUsersBlockReason,
  saveRoleUsersFromCheckedUsers,
  type RoleUserOption,
  type RoleUsersFetch,
} from '@/lib/role-users';
import { UserSelectorDialog } from '../nguoi-dung/UserSelectorDialog';
import type { CheckedUser } from '../nguoi-dung/UserSelectorTree';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2753 X-36

/**
 * dot-2419 (review vòng 19, A203/X-27): panel "Người dùng vai trò"
 * đúng btn_users gốc — cây cơ sở > khoa > người dùng của cơ sở hiện
 * tại (User_GetSysUserSelectorTree from=rolerelatioinuser), người
 * đang gán vai trò tích sẵn, lưu mới ghi Role_SubmitRoleUser
 * {userList:[{First:UserId, Second:OrganizeId}]}; bỏ tích hết =
 * xóa hết người dùng của vai trò như gốc (có hỏi xác nhận). Chưa
 * nạp thành công / nạp lỗi / không có người dùng nào / vai trò hệ
 * thống '*' thì khóa chọn/lưu, không lưu mù (domain xóa hết rồi
 * chèn lại).
 * dot-2528 (review77 slice1): bỏ cây checkbox inline trùng lặp,
 * nối UserSelectorDialog dùng chung (dot-2522, A348) đúng gốc
 * Role/Index btn_users mở User/Selector?from=rolerelatioinuser&
 * callbackType=json&keyValue=roleId&isShowEmpty=true&
 * isContansChildOrg=false, không single (chọn nhiều);
 * userStaffTreeCallback ghi ngay submitRoleUser và chỉ đóng
 * modal khi lưu thành công — ở đây onConfirm validate
 * fail-closed (saveRoleUsersFromCheckedUsers) rồi mới POST,
 * lỗi lưu hiện trong dialog để chọn/lưu lại, thành công mới
 * đóng dialog + nạp lại danh sách đang gán. Panel hiện tóm tắt
 * người đang gán (tên/mã/cơ sở > khoa) như các màn quản trị
 * vai trò HIS (OpenMRS/Bahmni: danh sách hiện tại + hộp chọn
 * có tìm kiếm/đếm số đã chọn), không nút giả.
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
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  // dot-2805 (review145 X-21): Chọn người dùng trước khóa
  // disabled khi blocked/chưa nạp/rỗng — không tới được để biết
  // vì sao. Nay chỉ khóa khi đang lưu; bấm khi bị chặn thì lỗi
  // inline gắn panel + focus panel + nút describedby
  // (GOV.UK/NHS, dot-2623/2799), dialog vẫn không mở khi chưa
  // nạp thành công (fail-closed giữ nguyên).
  const [blockedError, setBlockedError] = useState(false);
  const requestRef = useRef(0);
  // dot-2823 (review148 X-21): xác nhận dialog saving -> thành
  // công dialog đóng trả focus về nút Chọn người dùng đang
  // disabled={saving} suốt nạp lại nên focus trượt về BODY; nút
  // Tải lại unmount cùng nhánh lỗi cũng rơi BODY — pending
  // {gốc, kề, panel} + armed gate theo chu kỳ busy thật, không
  // tiêu khi dialog còn mở (lỗi lưu dialog ở lại), chỉ trả khi
  // focus đã rơi BODY (mẫu dot-2752/2811).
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
    if (dialogOpen) return;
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
  }, [saving, state.kind, dialogOpen]);

  const load = useCallback(async () => {
    const token = ++requestRef.current;
    setState({ kind: 'loading' });
    setSaveError('');
    setBlockedError(false);
    try {
      const data = await fetchRoleUsers(browserFetch, roleId);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', options: data.options, initial: data.selected });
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

  // dot-2805: cây nạp xong sau lỗi chặn mở chọn thì xóa lỗi cũ.
  useEffect(() => {
    if (
      blockedError &&
      !blockReason &&
      state.kind === 'loaded' &&
      state.options.length > 0
    ) {
      setBlockedError(false);
      setSaveError((prev) =>
        prev.startsWith('Chưa thể chọn người dùng:') ? '' : prev,
      );
    }
  }, [blockedError, blockReason, state]);

  const canOpenSelector =
    !blockReason && state.kind === 'loaded' && state.options.length > 0 && !saving;

  /** userStaffTreeCallback gốc: nhận callbackType=json, ghi ngay. */
  const onSelectorConfirm = async (value: string | CheckedUser[]) => {
    if (state.kind !== 'loaded' || saving) return;
    const checkedKeys = Array.isArray(value)
      ? value.map((u) => `${u.orgId}\u0000${u.userId}`)
      : [];
    if (
      Array.isArray(value) &&
      needsClearRoleUsersConfirm(state.initial, checkedKeys) &&
      !window.confirm(
        'Bỏ chọn hết sẽ xóa toàn bộ người dùng của vai trò này. Tiếp tục lưu?',
      )
    ) {
      // Hủy xóa hết: dialog ở lại để tích lại, chưa ghi gì.
      return;
    }
    pendingFocusRef.current = { id: 'role-users-open-selector-btn', fallbackId: 'role-users-reload-btn', panelId: 'role-users-panel' };
    const token = ++requestRef.current;
    setSaving(true);
    setSaveError('');
    try {
      await saveRoleUsersFromCheckedUsers(
        browserFetch,
        roleId,
        roleOrganizeId,
        state.options,
        value,
      );
    } catch (e) {
      if (requestRef.current === token) {
        // Dialog ở lại (closeOnConfirm=false), lỗi hiện trong dialog.
        setSaveError(friendlyErrorMessage(e, 'Gán người dùng thất bại. Vui lòng thử lại.'));
      }
      setSaving(false);
      return;
    }
    // Lưu thành công mới đóng dialog như modalClose gốc, rồi nạp
    // lại để hiện đúng trạng thái đã ghi.
    setDialogOpen(false);
    try {
      const fresh = await fetchRoleUsers(browserFetch, roleId);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', options: fresh.options, initial: fresh.selected });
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

  const assigned =
    state.kind === 'loaded'
      ? state.options.filter((o) => state.initial.includes(o.key))
      : [];

  return (
    <section
      id="role-users-panel"
      tabIndex={-1}
      aria-busy={saving || state.kind === 'loading'}
      aria-label="Gán người dùng cho vai trò"
      aria-describedby={blockedError ? 'role-users-blocked-error' : undefined}
      className="mt-4 rounded-md border border-slate-200 p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60"
    >
      <h2 className="text-base font-semibold text-slate-900 text-lg font-extrabold tracking-tight">
        Người dùng vai trò: {roleName}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Bấm “Chọn người dùng” để mở hộp chọn cơ sở → khoa → người dùng như hệ thống gốc;
        người đang gán vai trò này được tích sẵn. Xác nhận trong hộp chọn sẽ lưu ngay —
        bỏ tích hết và xác nhận sẽ xóa toàn bộ người dùng của vai trò.
      </p>

      {/* dot-2753 (review137 X-36): nhãn đếm bền vững cây người
          dùng — blocked vai trò hệ thống ghi rõ chưa xác định
          (không rỗng giả), loading/lỗi chưa xác định, rỗng thật
          Tổng 0 cạnh câu rỗng nguyên văn, "Đang gán N/M" giữ
          nguyên. Không aria-live (status/alert đã announce). */}
      <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="role-users-count">
        {blockReason
          ? 'Chưa xác định tổng số người dùng trong cây chọn'
          : pagedCountStateLabel({
              loading: state.kind === 'loading',
              error: state.kind === 'error' ? state.message : '',
              total: state.kind === 'loaded' ? state.options.length : null,
              unit: 'người dùng trong cây chọn',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
      </p>

      {blockReason ? (
        <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 rounded-2xl border-l-4 border-l-amber-500 shadow-sm text-sm text-amber-900">
          {blockReason}
        </p>
      ) : null}

      {!blockReason && state.kind === 'loading' ? (
        <p role="status" className="mt-3 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải cây người dùng…</p>
      ) : null}

      {!blockReason && state.kind === 'error' ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm">
          <p className="text-sm text-red-700">Không tải được cây người dùng: {state.message}</p>
          <button
            type="button"
            id="role-users-reload-btn"
            aria-controls="role-users-panel"
            disabled={saving}
            onClick={() => {
              pendingFocusRef.current = { id: 'role-users-reload-btn', fallbackId: 'role-users-open-selector-btn', panelId: 'role-users-panel' };
              void load();
            }}
            className="mt-2 inline-flex min-h-[44px] items-center rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 rounded-xl bg-gradient-to-br from-red-700 to-red-900 font-semibold shadow-md hover:shadow-lg focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      {!blockReason && state.kind === 'loaded' ? (
        state.options.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Không có người dùng nào trong cây chọn của cơ sở hiện tại (hệ thống gốc trả
            danh sách rỗng). Chưa thể chọn/lưu từ trạng thái này.
          </p>
        ) : (
          <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-sm font-medium text-slate-800" role="status">
              Đang gán {assigned.length}/{state.options.length} người dùng
            </p>
            {assigned.length > 0 ? (
              <ul tabIndex={0} role="region" aria-label="Danh sách người dùng đang gán vai trò (cuộn dọc)" className="mt-1 max-h-64 space-y-1 overflow-y-auto text-sm text-slate-800">
                {assigned.map((o) => (
                  <li key={o.key}>
                    {o.name}
                    {o.code ? (
                      <span className="font-mono text-xs text-slate-500"> {o.code}</span>
                    ) : null}
                    <span className="text-slate-500"> — {o.group}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-slate-600">
                Chưa có người dùng nào được gán vai trò này.
              </p>
            )}
          </div>
        )
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {/* dot-2930 (review164 dialog a11y): nút mở hộp khai
            aria-haspopup/expanded như UserSelectorTree (dot-2912). */}
        <button
          type="button"
          id="role-users-open-selector-btn"
          aria-haspopup="dialog"
          aria-expanded={dialogOpen}
          aria-controls="role-users-panel"
          data-testid="role-users-open-selector"
          disabled={saving}
          aria-describedby={blockedError ? 'role-users-blocked-error' : undefined}
          onClick={() => {
            if (!canOpenSelector) {
              setSaveError(
                blockReason
                  ? `Chưa thể chọn người dùng: ${blockReason}`
                  : state.kind === 'loaded'
                    ? 'Chưa thể chọn người dùng: cây chọn không có người dùng nào.'
                    : 'Chưa thể chọn người dùng: cây người dùng chưa tải thành công.',
              );
              setBlockedError(true);
              requestAnimationFrame(() =>
                document.getElementById('role-users-panel')?.focus(),
              );
              return;
            }
            setSaveError('');
            setBlockedError(false);
            setDialogOpen(true);
          }}
          className="inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:bg-slate-400"
        >
          Chọn người dùng
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onClose}
          className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          Hủy
        </button>
        {saveError && !dialogOpen ? (
          <span
            id="role-users-blocked-error"
            role="alert"
            className="text-sm text-red-700"
          >
            {saveError}
          </span>
        ) : null}
      </div>

      <UserSelectorDialog
        open={dialogOpen}
        single={false}
        callbackType="json"
        from="rolerelatioinuser"
        keyValue={roleId}
        isShowEmpty
        isContansChildOrg={false}
        title={`Người dùng vai trò: ${roleName}`}
        closeOnConfirm={false}
        confirming={saving}
        externalError={saveError}
        onConfirm={(value) => void onSelectorConfirm(value)}
        onClose={() => {
          if (!saving) setDialogOpen(false);
        }}
      />
    </section>
  );
}
