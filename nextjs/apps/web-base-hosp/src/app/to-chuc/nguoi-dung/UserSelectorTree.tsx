'use client';

import { useEffect, useState, type KeyboardEvent } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import { identityText } from '@/lib/identity-text';
import { UserSelectorDialog } from './UserSelectorDialog';

/**
 * dot-2409 (verify389 review13): cây chọn người dùng gốc
 * User/Selector.cshtml -> User_GetSysUserSelectorTree (trước đây
 * BFF-only; ghi chú cũ trên trang nhắc GetOrgUserTreeWithDept khác
 * action này). Cây cơ sở -> khoa -> người dùng của cơ sở phiên đăng
 * nhập (organizeId client bị BFF cấm, backend lấy Org từ phiên như
 * mặc định gốc GetAuthOrganizeId), checkbox chỉ ở nút người dùng
 * (showcheck), checkstate=1 là đã chọn sẵn. Tùy chọn đúng param gốc:
 * isShowEmpty (hiện khoa/cơ sở trống), isExpand (mở sẵn khoa),
 * isContansChildOrg (gồm cơ sở con). Chọn tại đây để tra cứu/xác
 * nhận danh sách người dùng; gán vai trò/tổ chức vẫn ở các mục quản
 * trị tương ứng, không ghi ngầm từ panel này.
 * Parser fail-closed theo spec Node() HOSP.API; rỗng thật giữ.
 * dot-2491 (review64 slice3, A348 residual): parser khớp typed
 * schema dot-2484 (checkstate chỉ 0/1, nút người dùng
 * hasChildren=false + parentId/value/Ex3 không trắng, nút
 * khoa/cơ sở checkstate=0 + Code/Ex3 rỗng, complete/img/Ex1
 * đúng Node, field bí mật bị chặn), summary bỏ trùng cùng
 * người dùng/cơ sở, và single/callbackType đúng submitForm
 * gốc Selector.cshtml (single != 1 -> "Chọn tối đa một bản
 * ghi", callbackType=json trả mảng object, còn lại csv UserId)
 * qua nút Xác nhận lựa chọn — vẫn không ghi DB từ panel.
 * dot-2522 (review75 slice1, A348): thêm modal dùng chung
 * UserSelectorDialog cho trang gọi (single/callbackType/from/
 * keyValue + onConfirm) và nút "Mở hộp chọn người dùng" trên
 * panel để kiểm chứng live; query mang from/keyValue khi khai.
 */

export interface SelectorNode {
  id: string;
  text: string;
  value: string;
  parentId: string | null;
  code: string;
  ex3: string;
  showcheck: boolean;
  checkstate: number;
  hasChildren: boolean;
  isexpand: boolean;
}

export interface CheckedUser {
  name: string;
  code: string;
  userId: string;
  orgId: string;
}

function badData(): Error {
  return new Error('Máy chủ trả dữ liệu cây người dùng không hợp lệ.');
}

function textField(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') throw badData();
  return v.trim();
}

function boolField(v: unknown): boolean {
  if (typeof v !== 'boolean') throw badData();
  return v;
}

export function userSelectorTreeFromData(data: unknown): SelectorNode[] {
  if (!Array.isArray(data)) throw badData();
  const seen = new Set<string>();
  const out: SelectorNode[] = [];
  for (const r of data) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) throw badData();
    const row = r as Record<string, unknown>;
    if (
      Object.keys(row).some((k) => {
        const lower = k.toLowerCase();
        return (
          lower.includes('password') ||
          lower.includes('secretkey') ||
          lower === 'accesskey'
        );
      })
    )
      throw badData();
    if (
      (row.complete !== undefined && row.complete !== true) ||
      (row.img !== undefined && row.img !== null) ||
      (row.Ex1 !== undefined && row.Ex1 !== null)
    )
      throw badData();
    const id = identityText(row.id);
    if (!id) throw badData();
    if (row.checkstate !== 0 && row.checkstate !== 1) throw badData();
    const parentId =
      row.parentId === null || row.parentId === undefined ? null : identityText(row.parentId);
    if (row.parentId !== null && row.parentId !== undefined && !parentId) throw badData();
    const node: SelectorNode = {
      id,
      text: textField(row.text),
      value: textField(row.value),
      parentId: parentId || null,
      code: textField(row.Code),
      ex3: textField(row.Ex3),
      showcheck: boolField(row.showcheck),
      checkstate: row.checkstate,
      hasChildren: boolField(row.hasChildren),
      isexpand: boolField(row.isexpand),
    };
    if (node.showcheck) {
      if (node.hasChildren || !node.parentId || !node.value || !node.ex3) {
        throw badData();
      }
    } else if (node.checkstate !== 0 || node.code || node.ex3) {
      throw badData();
    }
    // Cùng nhân viên có thể xuất hiện ở nhiều cơ sở (Ex3 khác nhau)
    // như cây gốc; chỉ bỏ bản trùng khít id+cha+value.
    const key = selectorNodeKey(node);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(node);
  }
  return out;
}

/** Khóa ổn định cho nút (id có thể lặp giữa các cơ sở). */
export function selectorNodeKey(node: Pick<SelectorNode, 'id' | 'parentId' | 'value'>): string {
  return `${node.parentId ?? ''}\u0000${node.id}\u0000${node.value}`;
}

/** DFS giữ thứ tự backend; mồ côi/vòng lặp vẫn hiện thành gốc. */
export function flattenSelectorTree(
  nodes: SelectorNode[],
): { node: SelectorNode; depth: number }[] {
  const ids = new Set(nodes.map((n) => n.id));
  const children = new Map<string, SelectorNode[]>();
  const roots: SelectorNode[] = [];
  for (const n of nodes) {
    if (n.parentId && ids.has(n.parentId) && n.parentId !== n.id) {
      const list = children.get(n.parentId) ?? [];
      list.push(n);
      children.set(n.parentId, list);
    } else {
      roots.push(n);
    }
  }
  const out: { node: SelectorNode; depth: number }[] = [];
  const visited = new Set<string>();
  const walk = (node: SelectorNode, depth: number) => {
    const key = selectorNodeKey(node);
    if (visited.has(key)) return;
    visited.add(key);
    out.push({ node, depth });
    for (const child of children.get(node.id) ?? []) walk(child, depth + 1);
  };
  for (const root of roots) walk(root, 0);
  for (const n of nodes) if (!visited.has(selectorNodeKey(n))) walk(n, 0);
  return out;
}

/**
 * dot-2937 (review165 slice4 X-21): hành động phím cho cây chọn
 * người dùng, mẫu PermissionTree dot-2916 — trước đây cả panel lẫn
 * dialog chỉ đi bằng Tab qua từng checkbox. Down/Up di chuyển
 * giữa các checkbox người dùng đang hiện (kẹp hai đầu, không
 * vòng), Home/End tới đầu/cuối; index=-1 là focus đang ở vùng
 * cuộn dialog chưa vào checkbox: Down/Home vào checkbox đầu, End
 * checkbox cuối, Up trả null để không cướp cuộn. Left/Right trả
 * null vì cây này không có nút thu/mở nhánh (isExpand là tùy chọn
 * backend, mọi dòng luôn hiện — không giả role=tree/treeitem,
 * không aria-expanded trên dòng); Space/Tab/Escape giữ nguyên
 * ngữ nghĩa native/dialog. Trả index checkbox đích hoặc null.
 */
export function userSelectorKeyAction(
  count: number,
  index: number,
  key: string,
): number | null {
  if (count <= 0) return null;
  if (index < 0) {
    if (key === 'ArrowDown' || key === 'Home') return 0;
    if (key === 'End') return count - 1;
    return null;
  }
  if (index >= count) return null;
  switch (key) {
    case 'ArrowDown':
      return Math.min(count - 1, index + 1);
    case 'ArrowUp':
      return Math.max(0, index - 1);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

export function buildUserSelectorQuery(opts: {
  isShowEmpty: boolean;
  isExpand: boolean;
  isContansChildOrg: boolean;
  /** dot-2522: from/keyValue gốc Selector.cshtml (trang gọi khai,
   * vd rolerelatioinuser + roleId); vắng mặt thì không gửi. */
  from?: string;
  keyValue?: string;
}): string {
  const qs = new URLSearchParams({ action: 'User_GetSysUserSelectorTree' });
  qs.set('isShowEmpty', String(opts.isShowEmpty));
  qs.set('isExpand', String(opts.isExpand));
  qs.set('isContansChildOrg', String(opts.isContansChildOrg));
  if (opts.from?.trim()) qs.set('from', opts.from.trim());
  if (opts.keyValue?.trim()) qs.set('keyValue', opts.keyValue.trim());
  return qs.toString();
}

/** Danh sách người dùng đã tích (chỉ nút showcheck như submitForm
 * gốc; cùng người dùng/cơ sở ở nhiều khoa chỉ tính một lần). */
export function checkedUsersSummary(
  nodes: SelectorNode[],
  checkedKeys: ReadonlySet<string>,
): CheckedUser[] {
  const seen = new Set<string>();
  const out: CheckedUser[] = [];
  for (const n of nodes) {
    if (!n.showcheck || !checkedKeys.has(selectorNodeKey(n))) continue;
    const key = `${n.ex3}\u0000${n.value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name: n.text || n.id, code: n.code, userId: n.value, orgId: n.ex3 });
  }
  return out;
}

/** submitForm gốc Selector.cshtml: single=true mà số người dùng
 * đã tích != 1 -> "Chọn tối đa một bản ghi"; callbackType=json
 * trả mảng object, còn lại String(getCheckedValues()) csv UserId. */
export function selectorSubmitPayload(
  nodes: SelectorNode[],
  checkedKeys: ReadonlySet<string>,
  opts: { single?: boolean; callbackType?: string } = {},
): { ok: true; value: string | CheckedUser[] } | { ok: false; error: string } {
  const summary = checkedUsersSummary(nodes, checkedKeys);
  if (opts.single && summary.length !== 1) {
    return { ok: false, error: 'Chọn tối đa một bản ghi' };
  }
  if (opts.callbackType === 'json') return { ok: true, value: summary };
  return { ok: true, value: summary.map((u) => u.userId).join(',') };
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

export function UserSelectorTree() {
  const [isShowEmpty, setIsShowEmpty] = useState(false);
  const [isExpand, setIsExpand] = useState(true);
  const [isContansChildOrg, setIsContansChildOrg] = useState(true);
  const [nodes, setNodes] = useState<SelectorNode[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [single, setSingle] = useState(false);
  const [callbackType, setCallbackType] = useState<'json' | 'csv'>('json');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [confirmNotice, setConfirmNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(
      `/api/base?${buildUserSelectorQuery({ isShowEmpty, isExpand, isContansChildOrg })}`,
      { headers: { accept: 'application/json' } },
    )
      .then(bffJson)
      .then((data) => {
        if (cancelled) return;
        const parsed = userSelectorTreeFromData(data);
        setNodes(parsed);
        setChecked(
          new Set(parsed.filter((n) => n.showcheck && n.checkstate > 0).map(selectorNodeKey)),
        );
        setError('');
      })
      .catch((e) => {
        if (!cancelled) {
          setNodes([]);
          setChecked(new Set());
          setError(friendlyErrorMessage(e, 'Không tải được cây chọn người dùng. Vui lòng thử lại.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isShowEmpty, isExpand, isContansChildOrg, reloadTick]);

  const flat = flattenSelectorTree(nodes);
  const summary = checkedUsersSummary(nodes, checked);

  function toggle(node: SelectorNode) {
    const key = selectorNodeKey(node);
    setConfirmError('');
    setConfirmNotice('');
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  // dot-2937: Arrow/Home/End giữa các checkbox người dùng
  // (userSelectorKeyAction); tổ hợp phím tắt/IME để nguyên cho
  // trình duyệt/bộ gõ, Tab/Space giữ native.
  const onTreeKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return;
    const boxes = Array.from(
      e.currentTarget.querySelectorAll<HTMLInputElement>('input[data-user-tree-check]'),
    );
    const index = boxes.indexOf(document.activeElement as HTMLInputElement);
    const target = userSelectorKeyAction(boxes.length, index, e.key);
    if (target === null) return;
    e.preventDefault();
    boxes[target]?.focus();
  };

  const optionRow = (
    label: string,
    value: boolean,
    set: (v: boolean) => void,
  ) => (
    <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-800">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => set(e.target.checked)}
        className="h-6 w-6 shrink-0"
      />
      {label}
    </label>
  );

  return (
    <section aria-label="Cây chọn người dùng" className="mt-8 [&_input[type=checkbox]]:h-11 [&_input[type=checkbox]]:w-11 [&_input[type=checkbox]]:shrink-0 [&_input[type=checkbox]]:cursor-pointer [&_input[type=checkbox]]:p-2.5">
      <h2 className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">Chọn người dùng</h2>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở → khoa → người dùng của cơ sở đang đăng nhập, như màn hình chọn người dùng gốc.
        Tích người dùng để xem danh sách đã chọn. Dùng phím mũi tên lên/xuống, Home/End để di chuyển giữa người dùng.
      </p>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {optionRow('Hiện khoa/cơ sở trống', isShowEmpty, setIsShowEmpty)}
        {optionRow('Mở sẵn các khoa', isExpand, setIsExpand)}
        {optionRow('Gồm cơ sở con', isContansChildOrg, setIsContansChildOrg)}
        {optionRow('Chỉ chọn một người dùng', single, (v) => {
          setSingle(v);
          setConfirmError('');
          setConfirmNotice('');
        })}
        <button
          type="button"
          onClick={() => setReloadTick((t) => t + 1)}
          className="min-h-[44px] rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800"
        >
          Tải lại
        </button>
        <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-800">
          Kết quả trả về
          <select
            id="user-selector-callback-type"
            data-testid="user-selector-callback-type"
            value={callbackType}
            onChange={(e) => setCallbackType(e.target.value as 'json' | 'csv')}
            className="min-h-[44px] rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900"
          >
            <option value="json">Danh sách người dùng</option>
            <option value="csv">Mã người dùng (csv)</option>
          </select>
        </label>
        {/* dot-2912 (review161 X-21): nút mở hộp khai
            aria-haspopup/expanded theo APG dialog. */}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={dialogOpen}
          onClick={() => setDialogOpen(true)}
          className="min-h-[44px] rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2"
        >
          Mở hộp chọn người dùng
        </button>
      </div>
      <UserSelectorDialog
        open={dialogOpen}
        single={single}
        callbackType={callbackType}
        isShowEmpty={isShowEmpty}
        isExpand={isExpand}
        isContansChildOrg={isContansChildOrg}
        onClose={() => setDialogOpen(false)}
        onConfirm={(value) => {
          setConfirmError('');
          setConfirmNotice(
            Array.isArray(value)
              ? value.length > 0
                ? `Hộp chọn trả về ${value.length} người dùng: ${value
                    .map((u) => (u.code ? `${u.name} (${u.code})` : u.name))
                    .join(', ')}.`
                : 'Hộp chọn trả về: không có người dùng nào.'
              : value
                ? `Hộp chọn trả về ${value.split(',').filter(Boolean).length} mã người dùng.`
                : 'Hộp chọn trả về: không có người dùng nào.',
          );
        }}
      />
      {error ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {loading ? (
        <p role="status" className="mt-3 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải cây người dùng…</p>
      ) : flat.length === 0 && !error ? (
        <p className="mt-3 text-sm text-slate-600">
          Không có người dùng nào trong cây chọn với tùy chọn hiện tại.
        </p>
      ) : (
        <ul className="tc5-tree mt-3 text-sm text-slate-800" aria-label="Cây cơ sở khoa người dùng" onKeyDown={onTreeKeyDown}>
          {flat.map(({ node, depth }) => {
            const key = selectorNodeKey(node);
            return (
              <li
                key={key}
                style={{ paddingLeft: `${depth * 20}px` }}
                className="flex min-h-[44px] items-center gap-2 py-0.5"
              >
                {node.showcheck ? (
                  // dot-2912 (review161 X-21): nhãn hàng cây
                  // min-h 44px để vùng bấm thật khớp hàng 44px
                  // (checkbox h-6 w-6 giữ, nhãn bọc là target).
                  <label className="flex min-h-[44px] items-center gap-2">
                    <input
                      type="checkbox"
                      data-user-tree-check=""
                      checked={checked.has(key)}
                      onChange={() => toggle(node)}
                      aria-invalid={confirmError && checked.has(key) ? true : undefined}
                      aria-describedby={confirmError && checked.has(key) ? 'user-tree-confirm-error' : undefined}
                      className="h-6 w-6 shrink-0"
                    />
                    <span className="min-w-0 break-words">
                      <span className="sr-only">Cấp {depth + 1}: </span>
                      <span aria-hidden="true" className="mr-2 inline-flex shrink-0 items-center rounded-full bg-[#0A4D73] px-2 py-0.5 align-middle text-[11px] font-bold text-white shadow-sm">Cấp {depth + 1}</span>
                      {node.text || node.id}
                      {node.code ? <span className="his-code-chip ml-1 align-middle text-slate-600">({node.code})</span> : null}
                    </span>
                  </label>
                ) : (
                  <span className="min-w-0 break-words font-semibold text-slate-900"><span className="sr-only">Cấp {depth + 1}: </span><span aria-hidden="true" className="mr-2 inline-flex shrink-0 items-center rounded-full bg-[#073B5C] px-2 py-0.5 align-middle text-[11px] font-bold text-white shadow-sm">Cấp {depth + 1}</span>{node.text || node.id}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 rounded-2xl border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white shadow-sm">
        <p className="font-medium" aria-live="polite">
          {/* dot-2673 (review124 X-36): đếm chọn 3 trạng thái —
              tải lại không hiện số/danh sách cũ, lỗi tải không
              trình như đã xác nhận chọn 0. */}
          {loading
            ? 'Đang tải cây người dùng — chưa xác định số đã chọn.'
            : error
              ? 'Chưa xác định được số người dùng đã chọn.'
              : `Đã chọn ${summary.length} người dùng`}
        </p>
        {!loading && !error && summary.length > 0 ? (
          <ul className="mt-1 list-disc pl-5">
            {summary.map((u) => (
              <li key={`${u.orgId}\u0000${u.userId}`}>
                {u.name}
                {u.code ? ` — mã nhân viên ${u.code}` : ''}
              </li>
            ))}
          </ul>
        ) : null}
        {confirmError ? (
          <p id="user-tree-confirm-error" className="mt-2 text-sm text-red-700" role="alert">
            {confirmError}
          </p>
        ) : null}
        {confirmNotice ? (
          <p className="mt-2 text-sm text-[#073B5C]" role="status">
            {confirmNotice}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const payload = selectorSubmitPayload(nodes, checked, { single });
              if (!payload.ok) {
                // dot-2628 (review110 X-21): lỗi chọn quá số lượng
                // gắn checkbox đã tick (aria-invalid/describedby)
                // + focus checkbox đã tick đầu tiên, mẫu dot-2614.
                setConfirmError(payload.error);
                setConfirmNotice('');
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLInputElement>('input[data-user-tree-check]:checked')
                    ?.focus(),
                );
                return;
              }
              setConfirmError('');
              setConfirmNotice(
                summary.length > 0
                  ? `Đã xác nhận lựa chọn ${summary.length} người dùng.`
                  : 'Đã xác nhận lựa chọn: không có người dùng nào.',
              );
            }}
            disabled={loading || Boolean(error)}
            className="min-h-[44px] rounded-md bg-[#0A4D73] px-3 py-1 text-sm font-medium text-white hover:bg-[#073B5C] disabled:opacity-50"
          >
            Xác nhận lựa chọn
          </button>
          {!loading && !error && summary.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setChecked(new Set());
                setConfirmError('');
                setConfirmNotice('');
              }}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 py-1 text-sm font-medium text-slate-800"
            >
              Bỏ chọn tất cả
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
