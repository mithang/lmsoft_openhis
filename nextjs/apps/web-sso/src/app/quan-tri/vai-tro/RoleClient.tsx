'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { CheckTree } from '@/components/CheckTree';
import { ztLabel } from '@/lib/menu-admin';
import { btnCls, btnGhostCls, inputCls, labelCls, ssoAdmin } from '@/lib/sso-admin-client';
import {
  buildTree, checkedIds, clampRolePage, normalizeRole, normalizeTreeNode,
  rolePageCount, ssoAdminGridState, ROLE_PAGE_SIZE,
  type RoleRow, type TreeNode,
} from '@/lib/sso-admin-shared';

/**
 * Vai trò hệ thống (SysManage/SysRole) — dot-142: lưới GetGridJson, form
 * thêm/sửa SubmitForm kèm cây quyền GetPermissionTree (permissionIds),
 * xóa DeleteForm, gán người dùng submitRoleUser qua cây chọn người dùng
 * GetSysUserSelectorTree (from=rolerelatioinuser).
 */
export function RoleClient() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  // dot-2037: tổng/trang thật từ records gốc (trước đây cố định
  // page 1/rows 100, vai trò 101+ cắt im lặng + tổng hiện sai).
  // appliedKeyword = từ khóa của lần tải gần nhất để chuyển trang/
  // tải lại sau lưu-xóa không nhảy theo ô nhập đang gõ dở.
  const [roleTotalCount, setRoleTotalCount] = useState(0);
  const [rolePage, setRolePage] = useState(1);
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState<RoleRow | null>(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', px: '', zt: true, organizeId: '' });
  const [permFlat, setPermFlat] = useState<Array<Omit<TreeNode, 'children'>>>([]);
  const [permChecked, setPermChecked] = useState<Set<string>>(new Set());
  const [userFlat, setUserFlat] = useState<Array<Omit<TreeNode, 'children'>>>([]);
  const [userChecked, setUserChecked] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadRoles = useCallback(async (kw: string, pageNo = 1): Promise<void> => {
    const wanted = Math.max(1, Math.trunc(pageNo) || 1);
    const raw = await ssoAdmin<unknown>('GetRoleGridJson', {
      keyword: kw, page: wanted, rows: ROLE_PAGE_SIZE,
    });
    // dot-2165: BFF GetRoleGridJson đã normalizeRoleGrid fail-closed
    // (dot-2164); client chốt lại cùng spec — trước đây raw?.rows ??
    // [] + roleTotal fallback nuốt BFF lạ thành rỗng/tổng giả.
    const gridState = ssoAdminGridState<RoleRow>(raw, wanted);
    if (!gridState) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
    const rows = gridState.rows.map(normalizeRole);
    const total = gridState.records;
    // Xóa vai trò cuối của trang cuối: trang yêu cầu vượt tổng mới
    // thì tải lại trang cuối thật thay vì lưới rỗng + tổng > 0.
    if (total > 0 && wanted > rolePageCount(total)) {
      return loadRoles(kw, rolePageCount(total));
    }
    setRoles(rows);
    setRoleTotalCount(total);
    setRolePage(clampRolePage(wanted, total));
    setAppliedKeyword(kw);
  }, []);

  useEffect(() => {
    loadRoles('').catch((e) => setError(friendlyErrorMessage(e, 'Không tải được vai trò')));
  }, [loadRoles]);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(null); setMsg(null);
    try { await fn(); } catch (e) { setError(friendlyErrorMessage(e, 'Lỗi')); }
    finally { setBusy(false); }
  }

  const openRole = (role: RoleRow | null) => run(async () => {
    setSelected(role);
    setForm({
      name: role?.name ?? '', code: role?.code ?? '', description: role?.description ?? '',
      px: role?.px != null ? String(role.px) : '', zt: role ? role.zt === '1' : true,
      // dot-1459: KHÔNG lấy dòng đầu lưới làm tổ chức đích. Gốc
      // SysRole/SubmitForm + backend sso-admin đều gọi
      // NewEntity/ModifiedEntity(OrganizeId phiên) ghi đè OrganizeId của
      // form — vai trò luôn lưu vào tổ chức của phiên đăng nhập, select
      // tổ chức ở form gốc không quyết định nơi lưu. Prefill dòng đầu
      // lưới (đã lọc theo từ khóa) gây hiểu nhầm chọn được tổ chức đích,
      // và lưới rỗng thì chặn lưu bắt nhập GUID bịa.
      organizeId: role?.organizeId ?? '',
    });
    const perm = await ssoAdmin<unknown[]>('GetPermissionTree', { roleId: role?.id ?? '' });
    const flat = (perm ?? []).map(normalizeTreeNode);
    setPermFlat(flat);
    setPermChecked(new Set(checkedIds(flat)));
    if (role) {
      const users = await ssoAdmin<unknown[]>('GetSysUserSelectorTree', {
        from: 'rolerelatioinuser', keyValue: role.id,
      });
      const uflat = (users ?? []).map(normalizeTreeNode);
      setUserFlat(uflat);
      setUserChecked(new Set(uflat.filter((n) => n.showcheck && n.checkstate === 1).map((n) => n.id)));
    } else {
      setUserFlat([]); setUserChecked(new Set());
    }
  });

  const save = () => {
    // dot-321: trống/âm chặn tiếng Việt, không gọi API.
    if (!form.name.trim()) { setError('Vui lòng nhập Tên vai trò'); return; }
    // dot-2094: px int? gốc (SysModuleEntity/RoleInput) — finite>=0
    // cho 1.5/1e30 qua rồi binder int từ chối; chặn lẻ/vượt int32.
    // 1e2=100/5.0=5 gõ trong type=number là giá trị bằng thật, giữ.
    // dot-2098: echo px "0x10"->16 (prefill chuỗi gốc/state sửa)
    // qua safe-integer trần thành thứ tự giả; chỉ thập phân thuần.
    if (form.px.trim() !== '' && (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(form.px.trim()) || !Number.isSafeInteger(Number(form.px)) || Number(form.px) < 0 || Number(form.px) > 2147483647)) { setError('Trường Thứ tự phải là số nguyên không âm'); return; }
    void run(async () => {
    const id = await ssoAdmin<string>('SubmitRoleForm', {
      keyValue: selected?.id ?? '',
      permissionIds: [...permChecked].join(','),
      role: {
        Name: form.name, Code: form.code || null, Description: form.description || null,
        // dot-2121 (partial-fix76): px int? (RoleInput.cs) — echo
        // khoảng trắng qua validate trim rồi Number(' ')=0 ghi
        // thứ tự 0 giả thay null.
        px: form.px.trim() ? Number(form.px.trim()) : null, zt: form.zt ? 'true' : 'false',
        // dot-1459: gửi org hiện tại của vai trò khi sửa, null khi tạo
        // mới; backend ghi đè bằng tổ chức phiên (NewEntity/ModifiedEntity)
        // như gốc — không gửi giá trị người dùng tự nhập.
        OrganizeId: selected?.organizeId ?? null,
      },
    });
    setMsg(`Đã lưu vai trò ${form.name}`);
    await loadRoles(appliedKeyword, rolePage);
    const fresh = roles.find((r) => r.id === id);
    if (fresh) await openRole({ ...fresh, name: form.name });
    });
  };

  const remove = (role: RoleRow) => run(async () => {
    if (!window.confirm(`Xóa vai trò “${role.name}”?`)) return;
    await ssoAdmin('DeleteRoleForm', { keyValue: role.id });
    setMsg(`Đã xóa vai trò ${role.name}`);
    setSelected(null);
    await loadRoles(appliedKeyword, rolePage);
  });

  const saveRoleUsers = () => run(async () => {
    if (!selected) return;
    const userList = userFlat
      .filter((n) => n.showcheck && userChecked.has(n.id))
      .map((n) => ({ First: n.value, Second: n.ex3 }));
    await ssoAdmin('SubmitRoleUser', { roleId: selected.id, userList });
    setMsg(`Đã lưu ${userList.length} người dùng cho vai trò ${selected.name}`);
  });

  const permTree = useMemo(() => buildTree(permFlat), [permFlat]);
  const userTree = useMemo(() => buildTree(userFlat), [userFlat]);

  const toggle = (set: Set<string>, apply: (s: Set<string>) => void) =>
    (node: TreeNode, next: boolean) => {
      const s = new Set(set);
      if (next) s.add(node.id); else s.delete(node.id);
      apply(s);
    };

  return (
    <div className="mt-4 space-y-6">
      {msg ? <p className="rounded-md border border-teal-300 bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="role-msg">{msg}</p> : null}
      {error ? <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900" data-testid="role-error">{error}</p> : null}

      <div className="flex flex-wrap items-end gap-2">
        <label className={`${labelCls} grow`}>Tìm vai trò (tên / mã)
          <input data-testid="role-search" className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Ví dụ: Quản trị" />
        </label>
        <button type="button" className={btnGhostCls} disabled={busy} onClick={() => run(() => loadRoles(keyword, 1))}>Tìm</button>
        <button type="button" className={btnCls} disabled={busy} data-testid="role-new" onClick={() => void openRole(null)}>Thêm vai trò</button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-slate-600" data-testid="role-count">
          Tổng số: {roleTotalCount} vai trò · trang {rolePage}/{rolePageCount(roleTotalCount)}
        </p>
        {rolePageCount(roleTotalCount) > 1 ? (
          <span className="flex gap-2">
            <button type="button" className={btnGhostCls} data-testid="role-prev" disabled={busy || rolePage <= 1} onClick={() => run(() => loadRoles(appliedKeyword, rolePage - 1))}>Trang trước</button>
            <button type="button" className={btnGhostCls} data-testid="role-next" disabled={busy || rolePage >= rolePageCount(roleTotalCount)} onClick={() => run(() => loadRoles(appliedKeyword, rolePage + 1))}>Trang sau</button>
          </span>
        ) : null}
      </div>
      <div data-testid="role-table">
        <AppTable caption="Danh sách vai trò" columns={[
          { key: 'name', header: 'Tên vai trò', render: (r: RoleRow) => r.name },
          { key: 'code', header: 'Mã', render: (r: RoleRow) => r.code ?? '—' },
          { key: 'desc', header: 'Mô tả', render: (r: RoleRow) => r.description ?? '—' },
          { key: 'zt', header: 'Trạng thái', render: (r: RoleRow) => ztLabel(r.zt) },
          {
            key: 'act', header: 'Thao tác',
            render: (r: RoleRow) => (
              <span className="flex flex-wrap gap-2">
                <button type="button" className={btnGhostCls} data-testid={`role-open-${r.id}`} onClick={() => void openRole(r)}>Sửa / quyền / người dùng</button>
                <button type="button" className={btnGhostCls} data-testid={`role-delete-${r.id}`} onClick={() => void remove(r)}>Xóa</button>
              </span>
            ),
          },
        ]} rows={roles} getRowKey={(r: RoleRow) => r.id} />
      </div>

      {(selected || permFlat.length > 0) ? (
        <section aria-label="Biểu mẫu vai trò" className="rounded-md border border-slate-200 bg-slate-50 p-4" data-testid="role-form">
          <h2 className="text-lg font-semibold text-slate-900">
            {selected ? `Vai trò: ${selected.name}` : 'Thêm vai trò mới'}
          </h2>
          <form noValidate className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <label className={labelCls}>Tên vai trò
              <input data-testid="role-name" className={inputCls} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className={labelCls}>Mã vai trò
              <input data-testid="role-code" className={inputCls} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </label>
            <label className={labelCls}>Mô tả
              <textarea rows={3} data-testid="role-desc" className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label className={labelCls}>Tổ chức
              <input data-testid="role-organize" className={inputCls} disabled readOnly value={form.organizeId} placeholder="Tổ chức của phiên đăng nhập" />
              <span className="mt-1 block text-xs font-normal text-slate-600">
                Vai trò luôn thuộc tổ chức của phiên đăng nhập — hệ thống tự gán khi lưu, không chọn tổ chức khác tại đây.
              </span>
            </label>
            <label className={labelCls}>Thứ tự
              <input data-testid="role-px" type="number" min={0} step={1} className={inputCls} value={form.px} onChange={(e) => setForm({ ...form, px: e.target.value })} />
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-800">
              <input type="checkbox" className="h-5 w-5" data-testid="role-zt" checked={form.zt} onChange={(e) => setForm({ ...form, zt: e.target.checked })} />
              {ztLabel('1')}
            </label>
            <div className="sm:col-span-2">
              <h3 className="text-base font-semibold text-slate-900">Cây quyền (menu + nút) — đã chọn {permChecked.size}/{permFlat.length}</h3>
              <div className="mt-2 max-h-[420px] overflow-auto rounded-md border border-slate-200 bg-white p-3">
                <CheckTree nodes={permTree} checked={permChecked} onToggle={toggle(permChecked, setPermChecked)} testId="perm-tree" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" className={btnCls} disabled={busy} data-testid="role-save">Lưu vai trò + quyền</button>
            </div>
          </form>

          {selected ? (
            <div className="mt-6">
              <h3 className="text-base font-semibold text-slate-900">
                Người dùng thuộc vai trò — đã chọn {userChecked.size}
              </h3>
              <div className="mt-2 max-h-[420px] overflow-auto rounded-md border border-slate-200 bg-white p-3">
                {userFlat.length > 0 ? (
                  <CheckTree nodes={userTree} checked={userChecked} onToggle={toggle(userChecked, setUserChecked)} testId="role-user-tree" />
                ) : (
                  <p className="text-sm text-slate-600">Cây người dùng rỗng (dữ liệu tổ chức/khoa hiện tại).</p>
                )}
              </div>
              <button type="button" className={`${btnCls} mt-3`} disabled={busy} data-testid="role-user-save" onClick={() => void saveRoleUsers()}>
                Lưu người dùng của vai trò
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
