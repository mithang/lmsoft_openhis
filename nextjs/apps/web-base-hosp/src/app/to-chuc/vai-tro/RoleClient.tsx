'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import {
  buildRoleSubmitPayload,
  permissionTreeFromRows,
  roleFormFromData,
  roleRowsFromData,
  type PermissionNode,
  type RoleFormData,
  type RoleFormValues,
  type RoleRow,
} from '@/lib/role-permission';
import { auditCodeDisplay, auditDateDisplay } from '@/lib/audit-display'; // dot-2678 X-23
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2644/2648/2687 X-36
import { PermissionTree } from './PermissionTree';
import { RoleUsersPanel } from './RoleUsersPanel';
import { ToChucBadge, ToChucState } from '../ToChucPremium';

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
 * dot-2419 (review19): "Gán người dùng" mở RoleUsersPanel cây chọn
 * người dùng gốc (btn_users) thay ô nhập tay mã csv.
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

// dot-2678: audit qua lib/audit-display (dd/MM/yyyy ngày thật, mã rỗng -> —).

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

interface RoleDetailsState {
  row: RoleRow;
  step: 1 | 2;
  data: RoleFormData | null;
  loading: boolean;
  error: string;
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
  // dot-2472: total = records (tổng vai trò), totalPages = total
  // gốc (tổng trang) — trước đây lẫn hai số nên nhãn Tổng sai.
  // dot-2644 (X-36): null = chưa biết tổng (đầu/đang tải/lỗi), khác rỗng thật 0.
  const [total, setTotal] = useState<number | null>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // dot-2617 (review106 X-21): lỗi validate gắn ô sai + focus.
  const [fieldError, setFieldError] = useState<{ name: string; message: string } | null>(null);
  // dot-2805 (review145 X-21): Hoàn thành bước 2 trước khóa
  // khóa disabled vì cây chưa nạp — bàn phím/screen
  // reader không tới được nút để biết vì sao, nhánh fail-closed
  // không tới được. Nay nút chỉ khóa khi đang lưu; bấm khi bị
  // chặn thì lỗi inline gắn panel form + focus panel + nút
  // describedby (GOV.UK/NHS, dot-2623/2799), POST vẫn chặn.
  const [treeSaveError, setTreeSaveError] = useState(false);
  function failField(name: string, message: string) {
    setError(message);
    setFieldError({ name, message });
    requestAnimationFrame(() => document.getElementById(`role-${name}`)?.focus());
  }
  function clearFieldError(name: string) {
    setFieldError((prev) => (prev?.name === name ? null : prev));
  }
  function failStep1(values: RoleFormValues, message: string) {
    failField(!values.Name.trim() ? 'name' : 'px', message);
  }
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<RoleFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [assignRole, setAssignRole] = useState<RoleRow | null>(null);
  // dot-2852 (review153 A436): chi tiết chi-doc wizard 2 bước dung
  // Views/Role/Details.cshtml (bước 2 cây quyền disabled).
  const [details, setDetails] = useState<RoleDetailsState | null>(null);
  const detailsSeq = useRef(0);
  const loadSeq = useRef(0);
  // dot-2692 (review127 X-21): disclosure APG — ghi id nút mở
  // form/panel gán, đóng/hủy/lưu trả focus về nút mở (fallback
  // Tạo mới khi dòng biến mất sau reload/trang), thay vì rơi
  // BODY khi panel thay lưới unmount (tiền lệ ModuleButton
  // dot-2664/BaseCrud dot-2667).
  const formOpenerRef = useRef<string | null>(null);
  const assignOpenerRef = useRef<string | null>(null);
  const detailsOpenerRef = useRef<string | null>(null);
  // review136 X-21: nút phân trang disabled={loading} làm focus
  // rơi BODY suốt chu kỳ tải, tải xong không ai trả — ghi nút
  // gốc + nút kề khi bấm, effect dưới trả focus sau chu kỳ tải
  // thật (mẫu Catalog dot-2712/board dot-2740).
  const pageFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const pageFocusArmedRef = useRef(false);
  function returnFocus(openerId: string | null) {
    requestAnimationFrame(() => {
      const target =
        (openerId ? document.getElementById(openerId) : null) ??
        document.getElementById('role-create-btn');
      target?.focus();
    });
  }
  function closeForm() {
    setForm(null);
    setFieldError(null);
    setTreeSaveError(false);
    returnFocus(formOpenerRef.current);
  }
  function closeAssign() {
    setAssignRole(null);
    returnFocus(assignOpenerRef.current);
  }
  function openAssign(row: RoleRow, openerId: string) {
    assignOpenerRef.current = openerId;
    setDetails(null);
    setAssignRole(row);
  }
  function closeDetails() {
    detailsSeq.current += 1;
    setDetails(null);
    returnFocus(detailsOpenerRef.current);
  }
  async function openDetails(row: RoleRow, openerId: string) {
    detailsOpenerRef.current = openerId;
    const seq = ++detailsSeq.current;
    setError('');
    setNotice('');
    setAssignRole(null);
    setDetails({
      row,
      step: 1,
      data: null,
      loading: true,
      error: '',
      tree: { status: 'loading' },
      checked: [],
    });
    requestAnimationFrame(() =>
      document.getElementById('role-details-heading')?.focus(),
    );
    const formQs = new URLSearchParams({ action: 'Role_GetFormJson', keyValue: row.Id });
    const treeQs = new URLSearchParams({
      action: 'RoleAuthorize_GetPermissionTree',
      roleId: row.Id,
    });
    const [formRes, treeRes] = await Promise.allSettled([
      fetch(`/api/base?${formQs.toString()}`, { headers: { accept: 'application/json' } }).then(bffJson),
      fetch(`/api/base?${treeQs.toString()}`, { headers: { accept: 'application/json' } }).then(bffJson),
    ]);
    if (seq !== detailsSeq.current) return;
    setDetails((prev) => {
      if (!prev || prev.row.Id !== row.Id) return prev;
      let data: RoleFormData | null = null;
      let error = '';
      if (formRes.status === 'fulfilled') {
        try {
          data = roleFormFromData(formRes.value);
          if (data.id !== row.Id) throw new Error('Dữ liệu vai trò không hợp lệ');
        } catch (e) {
          error = friendlyErrorMessage(e, 'Không tải được thông tin vai trò.');
        }
      } else {
        error = friendlyErrorMessage(formRes.reason, 'Không tải được thông tin vai trò.');
      }
      let tree: TreeState;
      let checked: string[] = [];
      if (treeRes.status === 'fulfilled') {
        try {
          const parsed = permissionTreeFromRows(treeRes.value);
          tree = { status: 'loaded', nodes: parsed.nodes };
          checked = parsed.checked;
        } catch (e) {
          tree = {
            status: 'error',
            message: friendlyErrorMessage(e, 'Không tải được cây quyền.'),
          };
        }
      } else {
        tree = {
          status: 'error',
          message: friendlyErrorMessage(treeRes.reason, 'Không tải được cây quyền.'),
        };
      }
      return { ...prev, data, loading: false, error, tree, checked };
    });
  }
  function openConfirmDelete(row: RoleRow, rowIdx: number) {
    setConfirmDeleteId(row.Id);
    // Focus Hủy xóa (mặc định an toàn) — nút Xóa unmount khi
    // cặp Xác nhận/Hủy hiện, không focus nút phá hủy.
    requestAnimationFrame(() =>
      document.getElementById(`role-cancel-delete-btn-${rowIdx}`)?.focus(),
    );
  }
  function cancelConfirmDelete(rowIdx: number) {
    setConfirmDeleteId('');
    requestAnimationFrame(() =>
      document.getElementById(`role-delete-btn-${rowIdx}`)?.focus(),
    );
  }

  const load = useCallback(async (nextPage: number, kw: string) => {
    const seq = ++loadSeq.current;
    setLoading(true);
    setTotal(null); // dot-2644: không giữ tổng của lọc/trang trước
    try {
      // dot-2648 (X-36): xóa dòng cuối trang cuối rồi load(page)
      // trang vượt cuối -> kẹp về trang cuối thật + tải lại, không
      // hiện "trang 2/1" + lưới rỗng giả.
      let wanted = nextPage;
      for (;;) {
        const qs = new URLSearchParams({
          action: 'Role_GetGridJson',
          page: String(wanted),
          rows: String(PAGE_SIZE),
        });
        if (kw.trim()) qs.set('keyword', kw.trim());
        const data = await bffJson(
          await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } }),
        );
        if (seq !== loadSeq.current) return;
        const parsed = roleRowsFromData(data);
        const clamped = clampedPagedPage(wanted, parsed.totalPages);
        if (clamped < wanted) {
          wanted = clamped;
          continue;
        }
        setRows(parsed.rows);
        setTotal(parsed.total);
        setTotalPages(Math.max(1, parsed.totalPages));
        setPage(wanted);
        setError('');
        break;
      }
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setRows([]);
      setTotal(null); // dot-2644: lỗi tải không phải Tổng 0
      setTotalPages(1);
      setError(friendlyErrorMessage(e, 'Không tải được danh sách vai trò. Vui lòng thử lại.'));
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(1, '');
  }, [load]);

  // dot-2746 (review136 X-21): tiêu pending phân trang chỉ sau
  // chu kỳ loading thật (armed khi thấy loading, tiêu khi tải
  // xong) — tải đầu/tìm kiếm/reload không cướp focus. Đích: nút
  // gốc enabled → nút kề enabled (trang biên) → panel lưới
  // (lỗi/rỗng cả hai nút disabled); chỉ khi focus đã rơi BODY.
  useEffect(() => {
    if (!pageFocusRef.current) return;
    if (loading) {
      pageFocusArmedRef.current = true;
      return;
    }
    if (!pageFocusArmedRef.current) return;
    const target = pageFocusRef.current;
    pageFocusRef.current = null;
    pageFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const sibling = document.getElementById(target.fallbackId) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else if (sibling && !sibling.disabled) sibling.focus();
      else document.getElementById('role-grid-panel')?.focus();
    }
  }, [loading]);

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
    setDetails(null);
    formOpenerRef.current = 'role-create-btn';
    setError('');
    setFieldError(null);
    setTreeSaveError(false);
    setNotice('');
    requestAnimationFrame(() =>
      document.getElementById('role-name')?.focus(),
    );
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

  async function openEdit(row: RoleRow, openerId?: string) {
    setDetails(null);
    formOpenerRef.current = openerId ?? 'role-create-btn';
    setError('');
    setFieldError(null);
    setTreeSaveError(false);
    setNotice('');
    // Nút Sửa dòng unmount cùng lưới; focus tiêu đề form (đang
    // tải bản ghi) thay vì rơi BODY.
    requestAnimationFrame(() =>
      document.getElementById('role-form-heading')?.focus(),
    );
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

  // dot-2805: cây nạp xong sau lỗi chặn lưu thì xóa lỗi cũ.
  useEffect(() => {
    if (treeSaveError && form?.tree.status === 'loaded' && !form.formLoading && !form.formError) {
      setTreeSaveError(false);
      setError((prev) =>
        prev === 'Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.'
          ? ''
          : prev,
      );
    }
  }, [treeSaveError, form]);

  async function submit() {
    if (!form || saving) return;
    const invalid = validateStep1(form.values);
    if (invalid) {
      setForm({ ...form, step: 1 });
      failStep1(form.values, invalid);
      return;
    }
    // Fail-closed: cây quyền chưa tải xong/lỗi thì không gửi
    // Role_SubmitForm — backend sẽ xóa SysRoleAuthorize cũ và insert
    // lại theo permissionIds, gửi rỗng lúc này là xóa sạch quyền.
    if (form.formLoading || form.formError || form.tree.status !== 'loaded') {
      setError('Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.');
      setTreeSaveError(true);
      requestAnimationFrame(() =>
        document.getElementById('role-form-panel')?.focus(),
      );
      return;
    }
    setTreeSaveError(false);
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
      // dot-2692: chỉ trả focus khi focus đang trong panel sắp
      // unmount, không cướp focus thao tác khác (mẫu dot-2667).
      const focusInPanel =
        !!document.activeElement?.closest('#role-form-panel');
      setForm(null);
      if (focusInPanel) returnFocus(formOpenerRef.current);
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
      // Dòng đã xóa biến mất sau reload: trả focus Tạo mới.
      returnFocus(null);
      await load(page, appliedKeyword);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Xóa vai trò thất bại. Vui lòng thử lại.'));
    } finally {
      setDeletingId('');
    }
  }

  const isSystemRole = form?.organizeId === '*';
  // dot-2863 (review154 A436 typefix): lưới nằm ở nhánh else của
  // `details ? panel : lưới` nên trong JSX lưới TS narrow details
  // thành null -> details?.row là never. Chốt id trước return.
  const detailsRowId = details?.row.Id ?? null;

  // dot-2687 (review126 X-36): nhãn đếm trong aria-live cấp thêm
  // loading/error tải thật của lưới (pagedCountStateLabel 3 trạng
  // thái); giữ nguyên lời gọi JSX/khóa aria-live dot-2644. Error
  // dùng chung cho lỗi ghi (lưu/xóa/validate) nên chỉ cấp cho nhãn
  // khi total chưa biết — lỗi ghi không xóa tổng lưới đã tải thật.
  const pagedCountLabel = (
    labelTotal: number | null,
    unit: string,
    labelPage: number,
    labelTotalPages: number | null,
    separator?: string,
  ): string =>
    pagedCountStateLabel({
      loading,
      error: labelTotal === null ? error : '',
      total: labelTotal,
      unit,
      page: labelPage,
      totalPages: labelTotalPages,
      separator,
    });

  return (
    <div>
      <p className="mt-1 text-sm text-slate-600">
        Vui lòng duy trì cho cơ sở y tế một{' '}
        <span className="font-medium text-red-700">Quản trị viên bệnh viện</span> vai trò, Mã{' '}
        <span className="font-medium text-red-700">HospAdministrator</span>, khi cần, căn cứ vào mã
        vai trò đặc biệt này để xác định có phải quản trị viên bệnh viện không.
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

      {/* dot-2692 (X-21): announcer thường trực mở form/bước
          wizard/panel gán/xác nhận xóa (WCAG 4.1.3). */}
      <p role="status" className="sr-only">
        {details
          ? `Đã mở chi tiết chỉ-đọc vai trò ${details.row.Name} (${details.row.Code}) — bước ${details.step} trong 2: ${details.step === 1 ? 'Thông tin vai trò' : 'Quyền chức năng'}.`
          : form
          ? `Đã mở biểu mẫu ${form.keyValue ? 'sửa' : 'tạo mới'} vai trò — bước ${form.step} trong 2: ${form.step === 1 ? 'Thông tin vai trò' : 'Quyền chức năng'}.`
          : assignRole
            ? `Đã mở panel gán người dùng cho vai trò ${assignRole.Name} (${assignRole.Code}) bên dưới bảng vai trò.`
            : confirmDeleteId
              ? `Đã mở xác nhận xóa vai trò ${rows.find((r) => r.Id === confirmDeleteId)?.Name ?? ''}.`
              : ''}
      </p>

      {form ? (
        <section
          id="role-form-panel"
          tabIndex={-1}
          aria-labelledby="role-form-heading"
          aria-describedby={treeSaveError ? 'role-tree-save-error' : undefined}
          className="mt-4 rounded-md border border-slate-200 p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60"
        >
          <h2
            id="role-form-heading"
            tabIndex={-1}
            className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight"
          >
            {form.keyValue ? 'Sửa vai trò' : 'Tạo mới vai trò'}
          </h2>
          <ol className="mt-3 flex flex-wrap gap-2 text-sm">
            <li
              aria-current={form.step === 1 ? 'step' : undefined}
              className={`rounded-md px-3 py-1.5 rounded-full font-semibold ${form.step === 1 ? 'bg-[#0A4D73] font-medium text-white bg-gradient-to-br from-[#0A4D73] to-[#062F49] shadow-md ring-1 ring-[#04263B]/20' : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'}`}
            >
              1. Thông tin vai trò
            </li>
            <li
              aria-current={form.step === 2 ? 'step' : undefined}
              className={`rounded-md px-3 py-1.5 rounded-full font-semibold ${form.step === 2 ? 'bg-[#0A4D73] font-medium text-white bg-gradient-to-br from-[#0A4D73] to-[#062F49] shadow-md ring-1 ring-[#04263B]/20' : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'}`}
            >
              2. Quyền chức năng
            </li>
          </ol>
          {treeSaveError ? (
            <p id="role-tree-save-error" className="mt-3 text-sm font-medium text-red-700">
              Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.
            </p>
          ) : null}

          {/* dot-2834 (review150 X-21/X-36): nhãn đếm cây quyền
              bền vững suốt form — dot-2759 chỉ mounted ở branch
              bước 2 nên bước 1/đang tải bản ghi/lỗi tải bản ghi
              không có nhãn (web-checker r148/r149 counts={} khi
              dừng ở bước 1), dù loadTree chạy song song từ lúc
              mở form. Nay một dòng duy nhất phía trên chuỗi
              formLoading/formError/step1/step2, cùng biểu thức
              3 trạng thái dot-2759: loading/lỗi chưa xác định
              (pagedCountStateLabel showPage:false), loaded
              "Tổng N quyền" (rỗng thật Tổng 0 cạnh câu rỗng
              PermissionTree). Không aria-live: loading
              role=status + lỗi role=alert + announcer form đã
              announce, tránh đọc trùng. */}
          <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="role-tree-count">
            {pagedCountStateLabel({
              loading: form.tree.status === 'loading',
              error: form.tree.status === 'error' ? form.tree.message : '',
              total: form.tree.status === 'loaded' ? form.tree.nodes.length : null,
              unit: 'quyền',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
          </p>

          {form.formLoading ? (
            <div className="mt-4"><ToChucState kind="loading" role="status">Đang tải thông tin vai trò…</ToChucState></div>
          ) : form.formError ? (
            <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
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
                  id="role-name"
                  required
                  aria-required="true"
                  aria-invalid={fieldError?.name === 'name' ? true : undefined}
                  aria-describedby={fieldError?.name === 'name' ? 'role-name-error' : undefined}
                  value={form.values.Name}
                  disabled={isSystemRole}
                  onChange={(e) => {
                    setForm({ ...form, values: { ...form.values, Name: e.target.value } });
                    clearFieldError('name');
                  }}
                  placeholder="Vui lòng nhập tên"
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40 disabled:bg-slate-100"
                />
                {fieldError?.name === 'name' ? (
                  <span id="role-name-error" className="mt-1 block text-sm font-normal text-red-800">{fieldError.message}</span>
                ) : null}
              </label>
              <label className="block text-sm font-medium text-slate-800">
                Mã
                <input
                  value={form.values.Code}
                  disabled={isSystemRole}
                  onChange={(e) =>
                    setForm({ ...form, values: { ...form.values, Code: e.target.value } })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40 disabled:bg-slate-100"
                />
              </label>
              <label className="block text-sm font-medium text-slate-800">
                Thứ tự hiển thị
                <input
                  id="role-px"
                  aria-invalid={fieldError?.name === 'px' ? true : undefined}
                  aria-describedby={fieldError?.name === 'px' ? 'role-px-error' : undefined}
                  value={form.values.px}
                  inputMode="numeric"
                  onChange={(e) => {
                    setForm({ ...form, values: { ...form.values, px: e.target.value } });
                    clearFieldError('px');
                  }}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40"
                />
                {fieldError?.name === 'px' ? (
                  <span id="role-px-error" className="mt-1 block text-sm font-normal text-red-800">{fieldError.message}</span>
                ) : null}
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={form.values.zt}
                  onChange={(e) =>
                    setForm({ ...form, values: { ...form.values, zt: e.target.checked } })
                  }
                  className="h-11 w-11 shrink-0 p-2.5"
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
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40"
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
              {/* dot-2834: nhãn đếm role-tree-count đã chuyển lên
                  đầu section form (bền vững suốt form), không lặp
                  ở branch bước 2 để tránh trùng data-testid. */}
              {form.tree.status === 'loading' ? (
                <ToChucState kind="loading" role="status">Đang tải cây quyền…</ToChucState>
              ) : form.tree.status === 'error' ? (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
                  <p>{form.tree.message}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...form, tree: { status: 'loading' } });
                      void loadTree(form.keyValue);
                    }}
                    className="mt-2 inline-flex min-h-[44px] items-center rounded-md border border-red-300 px-4 py-2 font-medium hover:bg-red-100 rounded-xl bg-white shadow-sm focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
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
                id="role-step-prev-btn"
                disabled={saving}
                onClick={() => {
                  setForm({ ...form, step: 1 });
                  requestAnimationFrame(() =>
                    document.getElementById('role-step-next-btn')?.focus(),
                  );
                }}
                className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-60"
              >
                Bước trước
              </button>
            ) : null}
            {form.step === 1 ? (
              <button
                type="button"
                id="role-step-next-btn"
                disabled={form.formLoading || !!form.formError}
                onClick={() => {
                  const invalid = validateStep1(form.values);
                  if (invalid) {
                    failStep1(form.values, invalid);
                    return;
                  }
                  setError('');
                  setFieldError(null);
                  setForm({ ...form, step: 2 });
                  requestAnimationFrame(() =>
                    document.getElementById('role-step-prev-btn')?.focus(),
                  );
                }}
                className="inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-60"
              >
                Bước tiếp theo
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                aria-describedby={treeSaveError ? 'role-tree-save-error' : undefined}
                onClick={() => void submit()}
                className="inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {saving ? 'Đang lưu…' : 'Hoàn thành'}
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={closeForm}
              className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-60"
            >
              Hủy
            </button>
          </div>
          {form.step === 2 && form.tree.status !== 'loaded' ? (
            <p className="mt-2 text-sm text-amber-800">
              Chưa lưu được cho tới khi cây quyền tải thành công, để không xóa quyền hiện tại của
              vai trò.
            </p>
          ) : null}
        </section>
      ) : details ? (
        <section
          id="role-details-panel"
          aria-labelledby="role-details-heading"
          className="mt-4 rounded-md border border-slate-200 p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60"
        >
          <h2 id="role-details-heading" tabIndex={-1} className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">
            Chi tiết vai trò {details.row.Name} ({details.row.Code})
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Chế độ chỉ-đọc — bấm “Sửa” để mở biểu mẫu sửa riêng của vai trò này.
          </p>
          <ol className="mt-3 flex flex-wrap gap-2 text-sm">
            <li aria-current={details.step === 1 ? 'step' : undefined} className={`rounded-md px-3 py-1.5 rounded-full font-semibold ${details.step === 1 ? 'bg-[#0A4D73] font-medium text-white bg-gradient-to-br from-[#0A4D73] to-[#062F49] shadow-md ring-1 ring-[#04263B]/20' : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'}`}>
              1. Thông tin vai trò
            </li>
            <li aria-current={details.step === 2 ? 'step' : undefined} className={`rounded-md px-3 py-1.5 rounded-full font-semibold ${details.step === 2 ? 'bg-[#0A4D73] font-medium text-white bg-gradient-to-br from-[#0A4D73] to-[#062F49] shadow-md ring-1 ring-[#04263B]/20' : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'}`}>
              2. Quyền chức năng
            </li>
          </ol>
          <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="role-details-tree-count">
            {pagedCountStateLabel({
              loading: details.tree.status === 'loading',
              error: details.tree.status === 'error' ? details.tree.message : '',
              total: details.tree.status === 'loaded' ? details.tree.nodes.length : null,
              unit: 'quyền',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
          </p>
          {/* dot-2856 (review154 A436): bước 2 cây quyền nạp doc lập
              với GetFormJson — form lỗi/đang tải không chặn xem cây
              như wizard gốc chuyển bước không cho formSerialize. */}
          {details.step === 2 ? (
            <div className="mt-4">
              {details.tree.status === 'loading' ? (
                <ToChucState kind="loading" role="status">Đang tải cây quyền…</ToChucState>
              ) : details.tree.status === 'error' ? (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
                  {details.tree.message}
                </div>
              ) : (
                <PermissionTree
                  nodes={details.tree.nodes}
                  checked={details.checked}
                  disabled={true}
                  readOnly
                  onChange={() => undefined}
                />
              )}
            </div>
          ) : details.loading ? (
            <div className="mt-4"><ToChucState kind="loading" role="status">Đang tải thông tin vai trò…</ToChucState></div>
          ) : details.error ? (
            <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
              {details.error}
            </div>
          ) : details.data ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {([
                ['Tên', details.data.Name],
                ['Mã', details.data.Code],
                ['Thứ tự', details.data.px],
              ] as const).map(([label, value]) => (
                <label key={label} className="block text-sm font-medium text-slate-800">
                  {label}
                  <input value={value} readOnly className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40" />
                </label>
              ))}
              <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-slate-800">
                <span>Tùy chọn:</span>
                <input type="checkbox" checked={details.data.zt} disabled className="h-11 w-11 shrink-0 p-2.5" />
                Hiệu lực
              </label>
              <label className="block text-sm font-medium text-slate-800 sm:col-span-2">
                Ghi chú
                <textarea value={details.data.Description} readOnly rows={3} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40" />
              </label>
              {([
                ['Người tạo', auditCodeDisplay(details.data.CreatorCode)],
                ['Thời gian tạo', auditDateDisplay(details.data.CreateTime)],
                ['Người sửa', auditCodeDisplay(details.data.LastModifierCode)],
                ['Thời gian sửa', auditDateDisplay(details.data.LastModifyTime)],
              ] as const).map(([label, value]) => (
                <label key={label} className="block text-sm font-medium text-slate-800">
                  {label}
                  <input value={value} readOnly className="mt-1 min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40" />
                </label>
              ))}
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {/* dot-2856 (A436): ca hai nút luôn hiện như #btn_last/
                #btn_next gốc, disabled dung đầu/cuối wizard; focus
                chuyển nút kế khi nút vua bấm thanh disabled. */}
            <button type="button" id="role-details-prev-btn" disabled={details.step === 1} onClick={() => { setDetails({ ...details, step: 1 }); requestAnimationFrame(() => document.getElementById('role-details-next-btn')?.focus()); }} className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-60">
              Bước trước
            </button>
            <button type="button" id="role-details-next-btn" disabled={details.step === 2} onClick={() => { setDetails({ ...details, step: 2 }); requestAnimationFrame(() => document.getElementById('role-details-prev-btn')?.focus()); }} className="inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-60">
              Bước tiếp theo
            </button>
            <button type="button" id="role-details-edit-btn" aria-label={`Sửa vai trò ${details.row.Name} (${details.row.Code})`} onClick={() => void openEdit(details.row, detailsOpenerRef.current ?? undefined)} className="inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2">
              Sửa
            </button>
            <button type="button" onClick={closeDetails} className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2">
              Đóng
            </button>
          </div>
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
                className="mt-1 min-h-[44px] w-56 rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setAppliedKeyword(keyword);
                void load(1, keyword);
              }}
              className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2"
            >
              Tìm kiếm
            </button>
            <button
              type="button"
              id="role-create-btn"
              aria-expanded={false}
              aria-controls={undefined}
              onClick={openCreate}
              className="inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2"
            >
              Tạo mới
            </button>
          </div>

          {/* review136 X-21: panel luôn mounted để aria-controls
              của nút phân trang luôn có đích + fallback focus khi
              lưới unmount ở nhánh loading/rỗng/lỗi. */}
          <div id="role-grid-panel" tabIndex={-1} role="region" aria-label="Danh sách vai trò">
          {loading ? (
            <div className="mt-4"><ToChucState kind="loading" role="status">Đang tải danh sách vai trò…</ToChucState></div>
          ) : rows.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">{error ? 'Không tải được danh sách vai trò — chưa xác định được danh sách có rỗng hay không.' : 'Chưa có vai trò nào.'}</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 rounded-2xl bg-white shadow-md ring-1 ring-slate-200/70" tabIndex={0} role="region" aria-label="Bảng Danh sách vai trò (cuộn ngang)">
              <table className="tc5-table min-w-full text-left text-sm">
                <caption className="sr-only">Danh sách vai trò</caption>
                <thead className="bg-slate-50 text-slate-700 bg-gradient-to-r from-[#073B5C] to-[#0A5C8C] text-white [&_th]:py-3 [&_th]:text-xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-white">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Tên</th>
                    <th scope="col" className="px-3 py-2 font-medium">Mã</th>
                    <th scope="col" className="px-3 py-2 font-medium">Ghi chú</th>
                    <th scope="col" className="px-3 py-2 font-medium">Hiệu lực</th>
                    <th scope="col" className="px-3 py-2 font-medium">Người tạo</th>
                    <th scope="col" className="px-3 py-2 font-medium">Thời gian tạo</th>
                    <th scope="col" className="px-3 py-2 font-medium">Sửa cuối</th>
                    <th scope="col" className="px-3 py-2 font-medium">Thời gian sửa cuối</th>
                    <th scope="col" className="px-3 py-2 font-medium">Thứ tự</th>
                    <th scope="col" className="px-3 py-2 font-medium">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIdx) => (
                    <tr key={row.Id} className="border-t border-slate-100 odd:bg-white even:bg-slate-50/70 hover:bg-[#F4F9FC] focus-within:bg-[#F4F9FC]">
                      <td className="px-3 py-2 font-medium text-slate-900">{row.Name}</td>
                      <td className="px-3 py-2">{row.Code}</td>
                      <td className="px-3 py-2">{row.Description}</td>
                      <td className="px-3 py-2"><ToChucBadge tone={row.zt === '1' ? 'success' : 'neutral'}>{row.zt === '1' ? 'Hiệu lực' : 'Ngừng'}</ToChucBadge></td>
                      <td className="px-3 py-2">{auditCodeDisplay(row.CreatorCode)}</td>
                      <td className="px-3 py-2">{auditDateDisplay(row.CreateTime)}</td>
                      <td className="px-3 py-2">{auditCodeDisplay(row.LastModifierCode)}</td>
                      <td className="px-3 py-2">{auditDateDisplay(row.LastModifyTime)}</td>
                      <td className="px-3 py-2">{row.px}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            id={`role-details-btn-${rowIdx}`}
                            aria-label={`Chi tiết vai trò ${row.Name} (${row.Code})`}
                            aria-expanded={detailsRowId === row.Id}
                            aria-controls={detailsRowId === row.Id ? 'role-details-panel' : undefined}
                            onClick={() => void openDetails(row, `role-details-btn-${rowIdx}`)}
                            className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100"
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            id={`role-edit-btn-${rowIdx}`}
                            aria-label={`Sửa vai trò ${row.Name} (${row.Code})`}
                            aria-expanded={false}
                            aria-controls={undefined}
                            onClick={() =>
                              void openEdit(row, `role-edit-btn-${rowIdx}`)
                            }
                            className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            id={`role-assign-btn-${rowIdx}`}
                            aria-label={`Gán người dùng cho vai trò ${row.Name} (${row.Code})`}
                            aria-expanded={assignRole?.Id === row.Id}
                            aria-controls={
                              assignRole?.Id === row.Id ? 'role-users-panel' : undefined
                            }
                            onClick={() =>
                              openAssign(row, `role-assign-btn-${rowIdx}`)
                            }
                            className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100"
                          >
                            Gán người dùng
                          </button>
                          {confirmDeleteId === row.Id ? (
                            <span
                              id={`role-delete-confirm-${rowIdx}`}
                              className="flex flex-wrap gap-1"
                            >
                              <button
                                type="button"
                                disabled={deletingId === row.Id}
                                aria-label={`Xác nhận xóa vai trò ${row.Name} (${row.Code})`}
                                onClick={() => void deleteRole(row)}
                                className="inline-flex min-h-[44px] items-center rounded-md bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800 disabled:opacity-60"
                              >
                                {deletingId === row.Id ? 'Đang xóa…' : 'Xác nhận xóa'}
                              </button>
                              <button
                                type="button"
                                id={`role-cancel-delete-btn-${rowIdx}`}
                                aria-label={`Hủy xóa vai trò ${row.Name} (${row.Code})`}
                                onClick={() => cancelConfirmDelete(rowIdx)}
                                className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100"
                              >
                                Hủy xóa
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              id={`role-delete-btn-${rowIdx}`}
                              aria-label={`Xóa vai trò ${row.Name} (${row.Code})`}
                              aria-expanded={confirmDeleteId === row.Id}
                              aria-controls={
                                confirmDeleteId === row.Id
                                  ? `role-delete-confirm-${rowIdx}`
                                  : undefined
                              }
                              onClick={() => openConfirmDelete(row, rowIdx)}
                              className="inline-flex min-h-[44px] items-center rounded-md border border-red-300 px-3 py-1.5 font-medium text-red-800 hover:bg-red-50"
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
          </div>

          <nav aria-label="Phân trang danh sách vai trò" className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-700">
            {/* dot-2834 (X-21/X-36): data-testid đo được như
                nguoi-dung-count/nhan-vien-count, giữ aria-live. */}
            <span aria-live="polite" data-testid="vai-tro-count">
              {pagedCountLabel(total, 'vai trò', page, total === null ? null : totalPages, ', ')}
            </span>
            <button
              type="button"
              id="role-prev-page-btn"
              aria-controls="role-grid-panel"
              disabled={loading || page <= 1}
              onClick={() => {
                pageFocusRef.current = { id: 'role-prev-page-btn', fallbackId: 'role-next-page-btn' };
                void load(page - 1, appliedKeyword);
              }}
              className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-60"
            >
              Trang trước
            </button>
            <button
              type="button"
              id="role-next-page-btn"
              aria-controls="role-grid-panel"
              disabled={loading || page >= totalPages}
              onClick={() => {
                pageFocusRef.current = { id: 'role-next-page-btn', fallbackId: 'role-prev-page-btn' };
                void load(page + 1, appliedKeyword);
              }}
              className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-60"
            >
              Trang sau
            </button>
          </nav>

          {assignRole ? (
            <RoleUsersPanel
              key={assignRole.Id}
              roleId={assignRole.Id}
              roleName={assignRole.Name}
              roleOrganizeId={assignRole.OrganizeId}
              onClose={closeAssign}
              onSaved={(message) => {
                setError('');
                setNotice(message);
              }}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
