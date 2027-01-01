'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildSelectorTree,
  filterSelectorTree,
  initialCheckedUserIds,
  selectedSelectorUsers,
  selectorAcceptError,
  selectorNodesOf,
  selectorResultText,
  type SelectorNode,
  type SelectorTreeNode,
} from '@/lib/user-selector';

/**
 * Vòng 18 S1 — giao diện chọn người dùng (mục 32 SysUser/Selector):
 * cây tổ chức > khoa > người dùng thật qua BFF POST /api/sso-admin
 * action GetSysUserSelectorTree (mục 34), checkbox chỉ ở nút người
 * dùng như treeview showcheck gốc, checkstate vai trò (keyValue)
 * thành lựa chọn ban đầu, single=true bắt đúng một người khi xác
 * nhận như AcceptClick gốc. Chưa có màn hình nhúng nhận callback
 * trong Next.js nên kết quả xác nhận hiển thị để sao chép, ghi rõ
 * tại chỗ thay vì giả lập đã lưu.
 */
export function UserSelectorClient({
  single,
  callbackType,
  keyValue,
}: {
  single: boolean;
  callbackType: 'json' | 'values';
  keyValue: string | null;
}) {
  const [flat, setFlat] = useState<SelectorNode[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [isShowEmpty, setIsShowEmpty] = useState(false);
  const [isContansChildOrg, setIsContansChildOrg] = useState(true);
  const [isExpand, setIsExpand] = useState(true);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Vòng 19 S3: đổi tùy chọn cây liên tiếp, phản hồi muộn của lần
  // tải cũ không ghi đè cây/lựa chọn của lần tải mới.
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setResult(null);
    setAcceptError(null);
    try {
      const res = await fetch('/api/sso-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'GetSysUserSelectorTree',
          ...(keyValue ? { keyValue } : {}),
          isShowEmpty,
          isExpand,
          isContansChildOrg,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: unknown;
        count?: unknown;
        error?: string;
      } | null;
      if (!res.ok || json?.ok !== true) {
        throw new Error(
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'Không tải được cây người dùng',
        );
      }
      // Vòng 19 S3: chốt shape phía client (selectorNodesOf) —
      // trước đây set trần json.data, dòng rác thành lựa chọn sai
      // danh tính/vỡ render thay vì lỗi tường minh.
      const nodes = selectorNodesOf(json.data, json.count);
      if (!nodes) throw new Error('Dữ liệu cây người dùng trả về không đúng định dạng');
      if (seq !== seqRef.current) return;
      setFlat(nodes);
      setChecked(new Set(initialCheckedUserIds(nodes)));
    } catch (e) {
      if (seq !== seqRef.current) return;
      setFlat([]);
      setChecked(new Set());
      setError(e instanceof Error ? e.message : 'Không tải được cây người dùng');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [keyValue, isShowEmpty, isExpand, isContansChildOrg]);

  useEffect(() => {
    void load();
    return () => {
      seqRef.current += 1;
    };
  }, [load]);

  const tree = useMemo(() => buildSelectorTree(flat), [flat]);
  const visibleTree = useMemo(
    () => filterSelectorTree(tree, keyword),
    [tree, keyword],
  );
  const selected = useMemo(
    () => selectedSelectorUsers(flat, checked),
    [flat, checked],
  );
  const userCount = flat.filter((n) => n.showcheck).length;

  const toggle = (node: SelectorNode, next: boolean) => {
    setResult(null);
    setAcceptError(null);
    setChecked((prev) => {
      // single=true: chọn người mới thay người cũ như picker một dòng.
      const s = single && next ? new Set<string>() : new Set(prev);
      if (next) s.add(node.id);
      else s.delete(node.id);
      return s;
    });
  };

  const accept = () => {
    const err = selectorAcceptError(selected.length, single);
    setAcceptError(err);
    setCopied(false);
    setResult(err ? null : selectorResultText(flat, checked, callbackType));
  };

  const copyResult = async () => {
    if (result === null) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[240px] flex-1">
          <label htmlFor="user-selector-keyword" className="text-sm font-medium text-slate-800">
            Tìm theo tên hoặc mã
          </label>
          <input
            id="user-selector-keyword"
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: Nguyễn Văn An hoặc BS01"
            className="mt-1 min-h-[40px] w-full rounded-md border border-[#D0D7DE] bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <fieldset className="flex flex-wrap items-center gap-4">
          <legend className="sr-only">Tùy chọn hiển thị cây</legend>
          <label className="flex min-h-[40px] items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={isShowEmpty}
              onChange={(e) => setIsShowEmpty(e.target.checked)}
            />
            Hiện khoa/tổ chức trống
          </label>
          <label className="flex min-h-[40px] items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={isContansChildOrg}
              onChange={(e) => setIsContansChildOrg(e.target.checked)}
            />
            Gồm tổ chức con
          </label>
          <label className="flex min-h-[40px] items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={isExpand}
              onChange={(e) => setIsExpand(e.target.checked)}
            />
            Mở rộng khoa
          </label>
        </fieldset>
      </div>

      <p className="mt-3 text-sm text-slate-600" aria-live="polite" data-testid="selector-count">
        {loading
          ? 'Đang tải cây tổ chức / khoa / người dùng…'
          : `${userCount} người dùng, đã chọn ${selected.length}${single ? ' (chỉ chọn một người)' : ''}`}
      </p>

      {error ? (
        <div
          className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900"
          role="alert"
          data-testid="selector-error"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-2 min-h-[40px] rounded-md border border-red-300 bg-white px-3 py-1 font-medium text-red-900"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      <div className="mt-3 max-h-[560px] overflow-auto rounded-md border border-[#D0D7DE] bg-white p-3">
        {visibleTree.length > 0 ? (
          <SelectorTree
            nodes={visibleTree}
            checked={checked}
            forceOpen={keyword.trim() !== ''}
            onToggle={toggle}
          />
        ) : (
          <p className="text-sm text-slate-600">
            {loading
              ? 'Đang tải…'
              : keyword.trim() !== ''
                ? 'Không tìm thấy người dùng, khoa hay tổ chức khớp từ khóa.'
                : 'Cây rỗng với dữ liệu tổ chức hiện tại.'}
          </p>
        )}
      </div>

      {selected.length > 0 ? (
        <div className="mt-4" data-testid="selector-selected">
          <h2 className="text-base font-semibold text-slate-900">Người dùng đã chọn</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-800">
            {selected.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-2">
                <span>
                  {n.text}
                  {n.code ? ` (${n.code})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => toggle(n, false)}
                  className="min-h-[32px] rounded-md border border-[#D0D7DE] bg-white px-2 py-1 text-sm font-medium text-[#003087]"
                >
                  Bỏ chọn
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={accept}
          disabled={loading}
          className="min-h-[40px] rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          Xác nhận lựa chọn
        </button>
        {acceptError ? (
          <p className="text-sm font-medium text-red-800" role="alert">
            {acceptError}
          </p>
        ) : null}
      </div>

      {result !== null ? (
        <div className="mt-4" data-testid="selector-result">
          <label htmlFor="user-selector-result" className="text-sm font-medium text-slate-800">
            Kết quả lựa chọn ({callbackType === 'json' ? 'dạng JSON' : 'mã người dùng'})
          </label>
          <textarea
            id="user-selector-result"
            readOnly
            value={result}
            rows={callbackType === 'json' ? 8 : 2}
            className="mt-1 w-full rounded-md border border-[#D0D7DE] bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void copyResult()}
              className="min-h-[40px] rounded-md border border-[#D0D7DE] bg-white px-3 py-1 text-sm font-medium text-[#003087]"
            >
              Sao chép kết quả
            </button>
            {copied ? (
              <span className="text-sm text-slate-700" aria-live="polite">
                Đã sao chép.
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Màn hình này chưa được nhúng vào biểu mẫu nhận kết quả nên chưa lưu
            lựa chọn vào hệ thống; kết quả trên để sao chép và đối chiếu.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function UserCheck({
  node,
  checked,
  onToggle,
}: {
  node: SelectorNode;
  checked: Set<string>;
  onToggle: (node: SelectorNode, next: boolean) => void;
}) {
  return (
    <label className="flex min-h-[36px] items-center gap-2">
      <input
        type="checkbox"
        className="h-5 w-5"
        data-testid={`user-selector-check-${node.id}`}
        checked={checked.has(node.id)}
        onChange={(e) => onToggle(node, e.target.checked)}
        aria-label={`Chọn người dùng ${node.text}${node.code ? ` (${node.code})` : ''}`}
      />
      <span>
        {node.text || 'Chưa có tên'}
        {node.code ? ` (${node.code})` : ''}
      </span>
    </label>
  );
}

function SelectorTree({
  nodes,
  checked,
  forceOpen,
  onToggle,
}: {
  nodes: SelectorTreeNode[];
  checked: Set<string>;
  forceOpen: boolean;
  onToggle: (node: SelectorNode, next: boolean) => void;
}) {
  return (
    <ul className="space-y-1" data-testid="user-selector-tree">
      {nodes.map((n) => (
        <li key={`${n.id}-${n.parentId ?? 'root'}`} className="text-sm text-slate-800">
          {n.children.length > 0 ? (
            <>
              {/* Vòng 19 S3: nút người dùng có nút con (trùng mã với
                  nút nhóm trong dữ liệu gốc) trước đây mất checkbox,
                  không chọn được dù vẫn tính trong cây. */}
              {n.showcheck ? (
                <UserCheck node={n} checked={checked} onToggle={onToggle} />
              ) : null}
              <details open={forceOpen || n.isexpand}>
                <summary className="flex min-h-[36px] cursor-pointer items-center gap-2">
                  <span className="font-semibold text-slate-900">
                    {n.text || 'Chưa có tên'}
                    {n.code ? ` (${n.code})` : ''}
                  </span>
                </summary>
                <div className="ml-6 border-l border-slate-200 pl-3">
                  <SelectorTree
                    nodes={n.children}
                    checked={checked}
                    forceOpen={forceOpen}
                    onToggle={onToggle}
                  />
                </div>
              </details>
            </>
          ) : n.showcheck ? (
            <UserCheck node={n} checked={checked} onToggle={onToggle} />
          ) : (
            <span className="flex min-h-[36px] items-center gap-2">
              {n.text || 'Chưa có tên'}
              {n.code ? ` (${n.code})` : ''}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
