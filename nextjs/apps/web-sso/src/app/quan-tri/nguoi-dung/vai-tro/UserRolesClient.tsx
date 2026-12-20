'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { pickIdentityText } from '@/lib/identity-text';
import { btnCls, btnGhostCls, inputCls, labelCls, ssoAdmin } from '@/lib/sso-admin-client';

interface UserRow { userId: string; name: string; code: string; dept: string; organizeId: string }
interface RoleNode { id: string; text: string; code: string | null; selected: boolean }

// dot-2064: export để test targeted; pick qua identityText —
// userId/organizeId mảng/object/bool/Infinity không thành khóa
// ghi UpdateUserRole giả, rác ở khóa đầu lùi alias thật phía sau.
export function normalizeUser(raw: unknown): UserRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const pick = (...ks: string[]) => pickIdentityText(r, ...ks);
  return {
    userId: pick('userId', 'UserId', 'id', 'Id'),
    name: pick('name', 'Name', 'userName', 'UserName', 'staffName'),
    code: pick('userCode', 'UserCode', 'account', 'Account', 'code', 'Code'),
    dept: pick('departmentName', 'DepartmentName', 'deptName', 'departmentCode', 'DepartmentCode'),
    // dot-1401: OrganizeId của dòng người dùng (SysUserOrgandDmtVO) — gốc
    // truyền orgId=row.OrganizeId cho GetRoleList + organizeId cho
    // UpdateUserRole; thiếu nó backend fallback tổ chức operator nên vai
    // trò của tổ chức khác bị lọc im lặng (success giả).
    organizeId: pick('organizeId', 'OrganizeId'),
  };
}

/**
 * Vai trò người dùng (SysManage/User/UserRoles) — dot-142: lưới người dùng
 * gốc GetPagintionGridJson, cây vai trò GetRoleList (selected theo user),
 * lưu UpdateUserRole.
 */
export function UserRolesClient() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [keyword, setKeyword] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [roles, setRoles] = useState<RoleNode[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function loadUsers(kw: string) {
    const raw = await ssoAdmin<unknown[]>('GetUserGridJson', { keyValue: kw || null });
    setUsers((raw ?? []).map(normalizeUser).filter((u) => u.userId));
  }

  useEffect(() => {
    loadUsers('').catch((e) => setError(friendlyErrorMessage(e, 'Không tải được người dùng')));
  }, []);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(null); setMsg(null);
    try { await fn(); } catch (e) { setError(friendlyErrorMessage(e, 'Lỗi')); }
    finally { setBusy(false); }
  }

  const openUser = (u: UserRow) => {
    // Gốc btn_roles(): chưa liên kết nhân viên (không OrganizeId) thì chặn.
    if (!u.organizeId) { setError('Vui lòng liên kết nhân viên cho người dùng trước'); return; }
    void run(async () => {
    setSelectedUser(u);
    const raw = await ssoAdmin<RoleNode[]>('GetRoleList', { userId: u.userId, orgId: u.organizeId });
    setRoles(raw ?? []);
    setChecked(new Set((raw ?? []).filter((r) => r.selected).map((r) => r.id)));
    });
  };

  const save = () => run(async () => {
    if (!selectedUser) return;
    const res = await ssoAdmin<string>('UpdateUserRole', {
      keyValue: selectedUser.userId,
      organizeId: selectedUser.organizeId,
      roleList: [...checked],
    });
    setMsg(res || 'Đã cập nhật vai trò người dùng');
  });

  return (
    <div className="mt-4 space-y-6">
      {msg ? <p className="rounded-md border border-teal-300 bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="user-roles-msg">{msg}</p> : null}
      {error ? <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900" data-testid="user-roles-error">{error}</p> : null}
      <div className="flex flex-wrap items-end gap-2">
        <label className={`${labelCls} grow`}>Tìm người dùng
          <input data-testid="user-roles-search" className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tên / mã người dùng" />
        </label>
        <button type="button" className={btnGhostCls} disabled={busy} onClick={() => run(() => loadUsers(keyword))}>Tìm</button>
      </div>
      <p className="text-sm text-slate-600" data-testid="user-roles-count">Tổng số: {users.length} người dùng</p>
      <div data-testid="user-roles-table">
        <AppTable caption="Danh sách người dùng" columns={[
          { key: 'name', header: 'Họ tên', render: (r: UserRow) => r.name || '—' },
          { key: 'code', header: 'Mã / tài khoản', render: (r: UserRow) => r.code || '—' },
          { key: 'dept', header: 'Khoa', render: (r: UserRow) => r.dept || '—' },
          {
            key: 'act', header: 'Thao tác',
            render: (r: UserRow) => (
              <button type="button" className={btnGhostCls} data-testid={`user-roles-open-${r.userId}`} onClick={() => void openUser(r)}>
                Xem / gán vai trò
              </button>
            ),
          },
        ]} rows={users} getRowKey={(r: UserRow) => r.userId} />
      </div>

      {selectedUser ? (
        <section aria-label="Vai trò của người dùng" className="rounded-md border border-slate-200 bg-slate-50 p-4" data-testid="user-roles-form">
          <h2 className="text-lg font-semibold text-slate-900">
            Vai trò của {selectedUser.name || selectedUser.code} — đã chọn {checked.size}/{roles.length}
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
            {roles.map((r) => (
              <li key={r.id}>
                <label className="flex min-h-[40px] items-center gap-2 text-sm text-slate-800">
                  <input
                    type="checkbox" className="h-5 w-5"
                    data-testid={`user-role-check-${r.id}`}
                    checked={checked.has(r.id)}
                    onChange={(e) => {
                      const s = new Set(checked);
                      if (e.target.checked) s.add(r.id); else s.delete(r.id);
                      setChecked(s);
                    }}
                  />
                  <span>{r.text}{r.code ? ` (${r.code})` : ''}</span>
                </label>
              </li>
            ))}
          </ul>
          {roles.length === 0 ? <p className="mt-2 text-sm text-slate-600">Chưa có vai trò nào trong tổ chức.</p> : null}
          <button type="button" className={`${btnCls} mt-4`} disabled={busy} data-testid="user-roles-save" onClick={() => void save()}>
            Cập nhật vai trò
          </button>
        </section>
      ) : null}
    </div>
  );
}
