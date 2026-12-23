'use client';

import { useEffect, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import { identityText } from '@/lib/identity-text';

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
    const id = identityText(row.id);
    if (!id) throw badData();
    if (
      typeof row.checkstate !== 'number' ||
      !Number.isSafeInteger(row.checkstate) ||
      row.checkstate < 0
    )
      throw badData();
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

export function buildUserSelectorQuery(opts: {
  isShowEmpty: boolean;
  isExpand: boolean;
  isContansChildOrg: boolean;
}): string {
  const qs = new URLSearchParams({ action: 'User_GetSysUserSelectorTree' });
  qs.set('isShowEmpty', String(opts.isShowEmpty));
  qs.set('isExpand', String(opts.isExpand));
  qs.set('isContansChildOrg', String(opts.isContansChildOrg));
  return qs.toString();
}

/** Danh sách người dùng đã tích (chỉ nút showcheck như submitForm gốc). */
export function checkedUsersSummary(
  nodes: SelectorNode[],
  checkedKeys: ReadonlySet<string>,
): CheckedUser[] {
  return nodes
    .filter((n) => n.showcheck && checkedKeys.has(selectorNodeKey(n)))
    .map((n) => ({ name: n.text || n.id, code: n.code, userId: n.value, orgId: n.ex3 }));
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
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const optionRow = (
    label: string,
    value: boolean,
    set: (v: boolean) => void,
  ) => (
    <label className="flex min-h-[40px] items-center gap-2 text-sm text-slate-800">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => set(e.target.checked)}
        className="h-4 w-4"
      />
      {label}
    </label>
  );

  return (
    <section aria-label="Cây chọn người dùng" className="mt-8">
      <h2 className="text-lg font-semibold text-slate-900">Cây chọn người dùng</h2>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở → khoa → người dùng của cơ sở đang đăng nhập, như màn hình chọn người dùng gốc.
        Tích người dùng để xem danh sách đã chọn.
      </p>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {optionRow('Hiện khoa/cơ sở trống', isShowEmpty, setIsShowEmpty)}
        {optionRow('Mở sẵn các khoa', isExpand, setIsExpand)}
        {optionRow('Gồm cơ sở con', isContansChildOrg, setIsContansChildOrg)}
        <button
          type="button"
          onClick={() => setReloadTick((t) => t + 1)}
          className="min-h-[40px] rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800"
        >
          Tải lại
        </button>
      </div>
      {error ? (
        <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {loading ? (
        <p className="mt-3 text-sm text-slate-600">Đang tải cây người dùng…</p>
      ) : flat.length === 0 && !error ? (
        <p className="mt-3 text-sm text-slate-600">
          Không có người dùng nào trong cây chọn với tùy chọn hiện tại.
        </p>
      ) : (
        <ul className="mt-3 text-sm text-slate-800" aria-label="Cây cơ sở khoa người dùng">
          {flat.map(({ node, depth }) => {
            const key = selectorNodeKey(node);
            return (
              <li
                key={key}
                style={{ paddingLeft: `${depth * 20}px` }}
                className="flex min-h-[32px] items-center gap-2 py-0.5"
              >
                {node.showcheck ? (
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked.has(key)}
                      onChange={() => toggle(node)}
                      className="h-4 w-4"
                    />
                    <span>
                      {node.text || node.id}
                      {node.code ? <span className="text-slate-500"> ({node.code})</span> : null}
                    </span>
                  </label>
                ) : (
                  <span className="font-medium">{node.text || node.id}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
        <p className="font-medium">Đã chọn {summary.length} người dùng</p>
        {summary.length > 0 ? (
          <ul className="mt-1 list-disc pl-5">
            {summary.map((u) => (
              <li key={`${u.orgId}\u0000${u.userId}`}>
                {u.name}
                {u.code ? ` — mã nhân viên ${u.code}` : ''}
              </li>
            ))}
          </ul>
        ) : null}
        {summary.length > 0 ? (
          <button
            type="button"
            onClick={() => setChecked(new Set())}
            className="mt-2 min-h-[36px] rounded-md border border-slate-300 px-3 py-1 text-sm font-medium text-slate-800"
          >
            Bỏ chọn tất cả
          </button>
        ) : null}
      </div>
    </section>
  );
}
