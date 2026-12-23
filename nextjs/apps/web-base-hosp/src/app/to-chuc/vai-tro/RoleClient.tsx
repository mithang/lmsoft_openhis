'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
import { PermissionTree } from './PermissionTree';

/**
 * dot-2414 (review16, P0): trang Vai trò thật thay generic
 * BaseCrudClient. Gốc Views/Role/Index.cshtml: lưới keyword Tên/Mã,
 * Tạo mới/Sửa/Xóa/Người dùng vai trò, cột Tên/Mã/Ghi chú/Hiệu lực/
 * Người tạo/Thời gian tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự, 10
 * dòng/trang. Views/Role/Form.cshtml: wizard bước 1 Thông tin vai trò
 * (Tên bắt buộc, Mã, Thứ tự hiển thị px, Hiệu lực zt mặc định tích,
 * Ghi chú; sửa nạp GetFormJson, OrganizeId='*' khóa Name/Code) ->
 * bước 2 Quyền chức năng (#permissionTree GetPermissionTree
 * {roleId}) -> Hoàn thành gửi entity + permissionIds csv.
 * Backend xóa SysRoleAuthorize cũ rồi insert lại theo permissionIds
 * nên: cây chưa tải thành công thì KHÔNG cho lưu (tránh xóa quyền cũ
 * vì lỗi tải), sửa giữ nguyên checkstate cũ nếu người dùng không đổi
 * cây. Dropdown Tổ chức của form gốc không còn: HOSP.API
 * Role_SubmitForm ép OrganizeId = tổ chức session (contract dot-147,
 * BFF strip organizeid) — chọn tổ chức khác tại đây sẽ là nút giả.
 */

const PAGE_SIZE = 10;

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

function ackMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object') {
    const message = (data as Record<string, unknown>).message;
    if (typeof message === 'string' && message.trim()) return message.trim();
  }
  return fallback;
}

function formatDate(v: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
}

type TreeState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; nodes: PermissionNode[] };

interface RoleFormState {
  /** '' = tạo mới, khác rỗng = Id vai trò đang sửa. */
  keyValue: string;
  step: 1 | 2;
  values: RoleFormValues;
  /** OrganizeId của vai trò đang sửa ('*' khóa Name/Code như gốc). */
  organizeId: string;
  formLoading: boolean;
  formError: string;
  tree: TreeState;
  checked: string[];
}

const emptyValues = (): RoleFormValues => ({
  Name: '',
  Code: '',
  px: '',
  zt: true,
  Description: '',
});

export function RoleClient() {
  const [rows, setRows] = useState<RoleRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<RoleFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [assignRole, setAssignRole] = useState<RoleRow | null>(null);
  const [assignUserIds, setAssignUserIds] = useState('');
  const [assigning, setAssigning] = useState(false);
  const loadSeq = useRef(0);

  const load = useCallback(async (nextPage: number, kw: string) => {
    const seq = ++loadSeq.current;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        action: 'Role_GetGridJson',
        page: String(nextPage),
        rows: String(PAGE_SIZE),
      });
      if (kw.trim()) qs.set('keyword', kw.trim());
      const data = await bffJson(
        await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } }),
      );
      if (seq !== loadSeq.current) return;
      const parsed = roleRowsFromData(data);
      setRows(parsed.rows);
      setTotal(parsed.total);
      setPage(nextPage);
      setError('');
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setRows([]);
      setTotal(0);
      setError(friendlyErrorMessage(e, 'Không tải được danh sách vai trò. Vui lòng thử lại.'));
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(1, '');
  }, [load]);

  const loadTree = useCallback(async (keyValue: string) => {
    try {
      const qs = new URLSearchParams({ action: 'RoleAuthorize_GetPermissionTree' });
      if (keyValue) qs.set('roleId', keyValue);
      const data = await bffJson(
        await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } }),
      );
      const tree = permissionTreeFromRows(data);
      setForm((prev) =>
        prev && prev.keyValue === keyValue
          ? { ...prev, tree: { status: 'loaded', nodes: tree.nodes }, checked: tree.checked }
          : prev,
      );
    } catch (e) {
      setForm((prev) =>
        prev && prev.keyValue === keyValue
          ? {
              ...prev,
              tree: {
                status: 'error',
                message: friendlyErrorMessage(
                  e,
                  'Không tải được cây quyền. Chưa lưu được để tránh xóa quyền hiện tại.',
                ),
              },
            }
          : prev,
      );
    }
  }, []);

  function openCreate() {
    setError('');
    setNotice('');
    setForm({
      keyValue: '',
      step: 1,
      values: emptyValues(),
      organizeId: '',
      formLoading: false,
      formError: '',
      tree: { status: 'loading' },
      checked: [],
    });
    void loadTree('');
  }

  async function openEdit(row: RoleRow) {
    setError('');
    setNotice('');
    setForm({
      keyValue: row.Id,
      step: 1,
      values: emptyValues(),
      organizeId: '',
      formLoading: true,
      formError: '',
      tree: { status: 'loading' },
      checked: [],
    });
    void loadTree(row.Id);
    try {
      const qs = new URLSearchParams({ action: 'Role_GetFormJson', keyValue: row.Id });
      const data = await bffJson(
        await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } }),
      );
      const parsed = roleFormFromData(data);
      setForm((prev) =>
        prev && prev.keyValue === row.Id
          ? {
              ...prev,
              formLoading: false,
              organizeId: parsed.organizeId,
              values: {
                Name: parsed.Name,
                Code: parsed.Code,
                px: parsed.px,
                zt: parsed.zt,
                Description: parsed.Description,
              },
            }
          : prev,
      );
    } catch (e) {
      setForm((prev) =>
        prev && prev.keyValue === row.Id
          ? {
              ...prev,
              formLoading: false,
              formError: friendlyErrorMessage(
                e,
                'Không tải được thông tin vai trò. Chưa lưu được để tránh ghi đè dữ liệu cũ.',
              ),
            }
          : prev,
      );
    }
  }

  function validateStep1(values: RoleFormValues): string {
    if (!values.Name.trim()) return 'Vui lòng nhập Tên';
    const px = values.px.trim();
    if (px && !/^-?\d+$/.test(px)) return 'Trường Thứ tự phải là số nguyên';
    return '';
  }

  async function submit() {
    if (!form || saving) return;
    const invalid = validateStep1(form.values);
    if (invalid) {
      setForm({ ...form, step: 1 });
      setError(invalid);
      return;
    }
    // Fail-closed: cây quyền chưa tải xong/lỗi thì không gửi
    // Role_SubmitForm — backend sẽ xóa SysRoleAuthorize cũ và insert
    // lại theo permissionIds, gửi rỗng lúc này là xóa sạch quyền.
    if (form.formLoading || form.formError || form.tree.status !== 'loaded') {
      setError('Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = buildRoleSubmitPayload(
        form.values,
        form.tree.nodes,
        form.checked,
        form.keyValue || undefined,
      );
      const data = await bffJson(
        await fetch('/api/base', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'Role_SubmitForm', ...payload }),
        }),
      );
      setNotice(ackMessage(data, 'Thao tác thành công.'));
      setForm(null);
      await load(form.keyValue ? page : 1, appliedKeyword);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Lưu vai trò thất bại. Vui lòng thử lại.'));
    } finally {
      setSaving(false);
    }
  }

  async function deleteRole(row: RoleRow) {
    if (deletingId) return;
    setDeletingId(row.Id);
    setError('');
    setNotice('');
    try {
      const data = await bffJson(
        await fetch('/api/base', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'Role_DeleteForm', keyValue: row.Id }),
        }),
      );
      setNotice(ackMessage(data, 'Xóa thành công.'));
      setConfirmDeleteId('');
      await load(page, appliedKeyword);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Xóa vai trò thất bại. Vui lòng thử lại.'));
    } finally {
      setDeletingId('');
    }
  }

  async function submitAssignUsers() {
    if (!assignRole || assigning) return;
    if (!assignUserIds.trim()) {
      setError('Vui lòng nhập mã người dùng cần gán');
      return;
    }
    setAssigning(true);
    setError('');
    setNotice('');
    try {
      const data = await bffJson(
        await fetch('/api/base', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({
            action: 'Role_SubmitRoleUser',
            roleId: assignRole.Id,
            userIds: assignUserIds.trim(),
          }),
        }),
      );
      setNotice(ackMessage(data, 'Thao tác thành công'));
      setAssignRole(null);
      setAssignUserIds('');
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Gán người dùng thất bại. Vui lòng thử lại.'));
    } finally {
      setAssigning(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const isSystemRole = form?.organizeId === '*';
  const canSave =
    !!form && !form.formLoading && !form.formError && form.tree.status === 'loaded' && !saving;

  return (
    <div>
      <p className="mt-1 text-sm text-slate-600">
        Vui lòng duy trì cho cơ sở y tế một{' '}
        <span className="font-medium text-red-700">Quản trị viên bệnh viện</span> vai trò, Mã{' '}
        <span className="font-medium text-red-700">HospAdministrator</span>, khi cần, căn cứ vào mã
        vai trò đặc biệt này để xác định có phải quản trị viên bệnh viện không.
      </p>

      {error ? (
        <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="mt-3 rounded-md border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
          {notice}
        </div>
      ) : null}

      {form ? (
        <section
          aria-label={form.keyValue ? 'Sửa vai trò' : 'Tạo mới vai trò'}
          className="mt-4 rounded-md border border-slate-200 p-4"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            {form.keyValue ? 'Sửa vai trò' : 'Tạo mới vai trò'}
          </h2>
          <ol className="mt-3 flex flex-wrap gap-2 text-sm">
            <li
              aria-current={form.step === 1 ? 'step' : undefined}
              className={`rounded-md px-3 py-1.5 ${form.step === 1 ? 'bg-teal-700 font-medium text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              1. Thông tin vai trò
            </li>
            <li
              aria-current={form.step === 2 ? 'step' : undefined}
              className={`rounded-md px-3 py-1.5 ${form.step === 2 ? 'bg-teal-700 font-medium text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              2. Quyền chức năng
            </li>
          </ol>

          {form.formLoading ? (
            <p className="mt-4 text-sm text-slate-600">Đang tải thông tin vai trò…</p>
          ) : form.formError ? (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {form.formError}
            </div>
          ) : form.step === 1 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <p className="text-sm text-red-800 sm:col-span-2">
                Vui lòng nhập thông tin vai trò, dùng để tạo hoặc sửa thông tin vai trò!
              </p>
              <label className="block text-sm font-medium text-slate-800">
                <span className="text-red-700">*</span> Tên
                <input
                  value={form.values.Name}
                  disabled={isSystemRole}
                  onChange={(e) =>
                    setForm({ ...form, values: { ...form.values, Name: e.target.value } })
                  }
                  placeholder="Vui lòng nhập tên"
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                />
              </label>
              <label className="block text-sm font-medium text-slate-800">
                Mã
                <input
                  value={form.values.Code}
                  disabled={isSystemRole}
                  onChange={(e) =>
                    setForm({ ...form, values: { ...form.values, Code: e.target.value } })
                  }
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                />
              </label>
              <label className="block text-sm font-medium text-slate-800">
                Thứ tự hiển thị
                <input
                  value={form.values.px}
                  inputMode="numeric"
                  onChange={(e) =>
                    setForm({ ...form, values: { ...form.values, px: e.target.value } })
                  }
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={form.values.zt}
                  onChange={(e) =>
                    setForm({ ...form, values: { ...form.values, zt: e.target.checked } })
                  }
                  className="h-4 w-4"
                />
                Hiệu lực
              </label>
              <label className="block text-sm font-medium text-slate-800 sm:col-span-2">
                Ghi chú
                <textarea
                  value={form.values.Description}
                  onChange={(e) =>
                    setForm({ ...form, values: { ...form.values, Description: e.target.value } })
                  }
                  rows={3}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              {isSystemRole ? (
                <p className="text-sm text-slate-600 sm:col-span-2">
                  Vai trò hệ thống (tổ chức *): Tên và Mã bị khóa như trang gốc.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="mt-4">
              {form.tree.status === 'loading' ? (
                <p className="text-sm text-slate-600">Đang tải cây quyền…</p>
              ) : form.tree.status === 'error' ? (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  <p>{form.tree.message}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...form, tree: { status: 'loading' } });
                      void loadTree(form.keyValue);
                    }}
                    className="mt-2 inline-flex min-h-[40px] items-center rounded-md border border-red-300 px-4 py-2 font-medium hover:bg-red-100"
                  >
                    Tải lại cây quyền
                  </button>
                </div>
              ) : (
                <PermissionTree
                  nodes={form.tree.nodes}
                  checked={form.checked}
                  disabled={saving}
                  onChange={(checked) => setForm({ ...form, checked })}
                />
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {form.step === 2 ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => setForm({ ...form, step: 1 })}
                className="inline-flex min-h-[40px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-60"
              >
                Bước trước
              </button>
            ) : null}
            {form.step === 1 ? (
              <button
                type="button"
                disabled={form.formLoading || !!form.formError}
                onClick={() => {
                  const invalid = validateStep1(form.values);
                  if (invalid) {
                    setError(invalid);
                    return;
                  }
                  setError('');
                  setForm({ ...form, step: 2 });
                }}
                className="inline-flex min-h-[40px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              >
                Bước tiếp theo
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSave}
                onClick={() => void submit()}
                className="inline-flex min-h-[40px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? 'Đang lưu…' : 'Hoàn thành'}
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => setForm(null)}
              className="inline-flex min-h-[40px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-60"
            >
              Hủy
            </button>
          </div>
          {form.step === 2 && form.tree.status !== 'loaded' ? (
            <p className="mt-2 text-sm text-amber-800">
              Nút Hoàn thành chỉ mở khi cây quyền tải thành công, để không xóa quyền hiện tại của
              vai trò.
            </p>
          ) : null}
        </section>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <label className="block text-sm font-medium text-slate-800">
              Tên/Mã
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setAppliedKeyword(keyword);
                    void load(1, keyword);
                  }
                }}
                placeholder="Tên/Mã"
                className="mt-1 min-h-[40px] w-56 rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setAppliedKeyword(keyword);
                void load(1, keyword);
              }}
              className="inline-flex min-h-[40px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              Tìm kiếm
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex min-h-[40px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Tạo mới
            </button>
          </div>

          {loading ? (
            <p className="mt-4 text-sm text-slate-600">Đang tải danh sách vai trò…</p>
          ) : rows.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">Chưa có vai trò nào.</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3 py-2 font-medium">Tên</th>
                    <th className="px-3 py-2 font-medium">Mã</th>
                    <th className="px-3 py-2 font-medium">Ghi chú</th>
                    <th className="px-3 py-2 font-medium">Hiệu lực</th>
                    <th className="px-3 py-2 font-medium">Người tạo</th>
                    <th className="px-3 py-2 font-medium">Thời gian tạo</th>
                    <th className="px-3 py-2 font-medium">Sửa cuối</th>
                    <th className="px-3 py-2 font-medium">Thời gian sửa cuối</th>
                    <th className="px-3 py-2 font-medium">Thứ tự</th>
                    <th className="px-3 py-2 font-medium">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.Id} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium text-slate-900">{row.Name}</td>
                      <td className="px-3 py-2">{row.Code}</td>
                      <td className="px-3 py-2">{row.Description}</td>
                      <td className="px-3 py-2">{row.zt === '1' ? 'Hiệu lực' : 'Ngừng'}</td>
                      <td className="px-3 py-2">{row.CreatorCode}</td>
                      <td className="px-3 py-2">{formatDate(row.CreateTime)}</td>
                      <td className="px-3 py-2">{row.LastModifierCode}</td>
                      <td className="px-3 py-2">{formatDate(row.LastModifyTime)}</td>
                      <td className="px-3 py-2">{row.px}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => void openEdit(row)}
                            className="inline-flex min-h-[36px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAssignRole(row);
                              setAssignUserIds('');
                            }}
                            className="inline-flex min-h-[36px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100"
                          >
                            Gán người dùng
                          </button>
                          {confirmDeleteId === row.Id ? (
                            <>
                              <button
                                type="button"
                                disabled={deletingId === row.Id}
                                onClick={() => void deleteRole(row)}
                                className="inline-flex min-h-[36px] items-center rounded-md bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800 disabled:opacity-60"
                              >
                                {deletingId === row.Id ? 'Đang xóa…' : 'Xác nhận xóa'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId('')}
                                className="inline-flex min-h-[36px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100"
                              >
                                Hủy xóa
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(row.Id)}
                              className="inline-flex min-h-[36px] items-center rounded-md border border-red-300 px-3 py-1.5 font-medium text-red-800 hover:bg-red-50"
                            >
                              Xóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-700">
            <span>
              Tổng {total} vai trò, trang {page}/{totalPages}
            </span>
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => void load(page - 1, appliedKeyword)}
              className="inline-flex min-h-[36px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-60"
            >
              Trang trước
            </button>
            <button
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => void load(page + 1, appliedKeyword)}
              className="inline-flex min-h-[36px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-60"
            >
              Trang sau
            </button>
          </div>

          {assignRole ? (
            <section
              aria-label="Gán người dùng cho vai trò"
              className="mt-4 rounded-md border border-slate-200 p-4"
            >
              <h2 className="text-base font-semibold text-slate-900">
                Người dùng vai trò: {assignRole.Name}
              </h2>
              <label className="mt-3 block text-sm font-medium text-slate-800">
                Mã người dùng (phân tách dấu phẩy)
                <input
                  value={assignUserIds}
                  onChange={(e) => setAssignUserIds(e.target.value)}
                  className="mt-1 min-h-[40px] w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={assigning}
                  onClick={() => void submitAssignUsers()}
                  className="inline-flex min-h-[40px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {assigning ? 'Đang lưu…' : 'Lưu gán người dùng'}
                </button>
                <button
                  type="button"
                  disabled={assigning}
                  onClick={() => setAssignRole(null)}
                  className="inline-flex min-h-[40px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                >
                  Hủy
                </button>
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
