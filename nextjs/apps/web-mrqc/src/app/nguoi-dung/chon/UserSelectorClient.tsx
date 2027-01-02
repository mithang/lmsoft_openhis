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
  // MRQC r58 S3: số thứ tự lần xác nhận thành công — chữ vùng
  // status kết quả kèm số này (sr-only) để xác nhận lại cùng
  // lựa chọn vẫn đổi nội dung vùng sống và thông báo lại.
  const [resultSeq, setResultSeq] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  // Vòng 22 S3 (a11y): đích trả focus khi nút "Bỏ chọn" đang
  // focus bị tháo khỏi DOM — tiêu đề danh sách đã chọn khi còn
  // người, nút Xác nhận khi bỏ người cuối cùng.
  const selectedHeadingRef = useRef<HTMLHeadingElement>(null);
  const acceptButtonRef = useRef<HTMLButtonElement>(null);
  // MRQC r43 S3: nút Tải lại + dòng đếm + vùng cây — tải lại
  // thành công/xác nhận sai chuyển focus có đích rõ ràng,
  // không rơi về body.
  const loadRetryRef = useRef<HTMLButtonElement>(null);
  const countRef = useRef<HTMLParagraphElement>(null);
  const treeRegionRef = useRef<HTMLDivElement>(null);
  // MRQC r69 S3: vùng cây + đã chọn + kết quả — load() xóa kết
  // quả ngay, lỗi tải xóa cây/danh sách đã chọn; focus đang ở
  // checkbox/nút Bỏ chọn/nút Sao chép/ô kết quả khi đổi tùy
  // chọn cây bằng trình đọc màn hình/giọng nói sẽ rơi về body
  // nếu không cứu trước khi tải.
  const resultAreaRef = useRef<HTMLDivElement | null>(null);

  // Vòng 19 S3: đổi tùy chọn cây liên tiếp, phản hồi muộn của lần
  // tải cũ không ghi đè cây/lựa chọn của lần tải mới.
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    // MRQC r69 S3: cứu focus trong vùng kết quả sang dòng đếm
    // luôn mounted trước khi xóa kết quả/bật loading; nút Xác
    // nhận và nút Tải lại còn mounted suốt lúc tải nên không
    // cướp focus của chúng, focus ở ô tìm/tùy chọn cây cũng vậy.
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      resultAreaRef.current?.contains(active) &&
      active !== acceptButtonRef.current &&
      active !== loadRetryRef.current
    )
      countRef.current?.focus();
    setLoading(true);
    // MRQC r43 S3: không xóa lỗi lúc bắt đầu tải — khối lỗi
    // kèm nút Tải lại đang focus phải còn mounted suốt lúc
    // tải lại, chỉ xóa khi tải thành công (lỗi lại thì cập
    // nhật chữ tại chỗ trong vùng alert luôn mounted).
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
      setError(null);
      setChecked(new Set(initialCheckedUserIds(nodes)));
      // MRQC r43 S3: tải lại thành công thì nút Tải lại biến
      // mất theo khối lỗi — focus vẫn ở nút đó thì chuyển tới
      // dòng đếm; tải do đổi tùy chọn không chuyển focus.
      if (document.activeElement === loadRetryRef.current)
        requestAnimationFrame(() => countRef.current?.focus());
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
    setCopied(false);
    setCopyError(false);
    setChecked((prev) => {
      // single=true: chọn người mới thay người cũ như picker một dòng.
      const s = single && next ? new Set<string>() : new Set(prev);
      if (next) s.add(node.id);
      else s.delete(node.id);
      return s;
    });
  };

  // Vòng 22 S3 (a11y): bỏ chọn từ danh sách đã chọn tháo chính
  // nút đang focus (và cả mục khi bỏ người cuối) — trả focus về
  // tiêu đề danh sách hoặc nút Xác nhận sau khi render lại,
  // không để focus rơi về body. Checkbox trong cây vẫn dùng
  // toggle thường, không cướp focus.
  const removeSelected = (node: SelectorNode) => {
    const remaining = selected.length - 1;
    toggle(node, false);
    requestAnimationFrame(() => {
      if (remaining > 0) selectedHeadingRef.current?.focus();
      else acceptButtonRef.current?.focus();
    });
  };

  const accept = () => {
    // Vòng 22 S3 (a11y): aria-disabled thay disabled gốc khi
    // đang tải — nút vẫn trong thứ tự Tab/giữ focus, handler
    // chặn tại đây.
    if (loading) return;
    const err = selectorAcceptError(selected.length, single);
    setAcceptError(err);
    // MRQC r43 S3: xác nhận sai chuyển focus về ô sai đầu
    // tiên — checkbox đã chọn đầu tiên khi chọn thừa,
    // checkbox người dùng đầu tiên khi chưa chọn; cây không
    // có checkbox nào thì về vùng cây.
    if (err) {
      requestAnimationFrame(() => {
        const firstChecked =
          treeRegionRef.current?.querySelector<HTMLInputElement>('input[type="checkbox"]:checked');
        const firstUser =
          treeRegionRef.current?.querySelector<HTMLInputElement>('input[type="checkbox"]');
        const target = firstChecked ?? firstUser;
        if (target) target.focus();
        else treeRegionRef.current?.focus();
      });
    }
    setCopied(false);
    setCopyError(false);
    if (err) setResult(null);
    else {
      setResult(selectorResultText(flat, checked, callbackType));
      setResultSeq((n) => n + 1);
    }
  };

  const copyResult = async () => {
    if (result === null) return;
    // MRQC r58 S3: xóa trạng thái sao chép cũ ngay lúc bắt đầu
    // — bấm Sao chép lần hai khi chữ "Đã sao chép."/lỗi chưa
    // đổi thì vùng sống không đổi nội dung, trình đọc màn hình
    // không thông báo lại kết quả lần sao chép này.
    setCopied(false);
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setCopyError(false);
    } catch {
      // Vòng 22 S3 (a11y): sao chép thất bại phải báo rõ kèm
      // đường thủ công, không im lặng như trước.
      setCopied(false);
      setCopyError(true);
    }
  };

  // Vòng 33 S2: gốc màn co ngang + bẻ chuỗi liền kế thừa xuống
  // lỗi tải/xác nhận/sao chép; fieldset/cây co ngang chống tràn.
  return (
    <div className="mt-4 min-w-0 max-w-full break-words [overflow-wrap:anywhere]">
      {/* Vòng 25 S2: điều khiển theo chuẩn màn anh em — đích
          chạm 44px, ô nhập chữ 16px (iOS không tự phóng to khi
          focus), vòng focus #003087; khung ô tìm co được dưới
          240px thay vì min-w cứng ép tràn màn hẹp. */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-[240px]">
          <label htmlFor="user-selector-keyword" className="text-sm font-medium text-slate-800">
            Tìm theo tên hoặc mã
          </label>
          <input
            id="user-selector-keyword"
            name="user-selector-keyword"
            autoComplete="off"
            enterKeyHint="search"
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: Nguyễn Văn An hoặc BS01"
            aria-label="Tìm theo tên hoặc mã (Ví dụ: Nguyễn Văn An hoặc BS01)"
            className="mt-1 min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-[#D0D7DE] bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"
          />
        </div>
        <fieldset className="flex min-w-0 max-w-full flex-wrap items-center gap-4">
          <legend className="sr-only">Tùy chọn hiển thị cây</legend>
          <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              name="user-selector-show-empty"
              autoComplete="off"
              className="h-5 w-5 shrink-0 accent-[#003087]"
              checked={isShowEmpty}
              onChange={(e) => setIsShowEmpty(e.target.checked)}
            />
            Hiện khoa/tổ chức trống
          </label>
          <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              name="user-selector-contains-child-org"
              autoComplete="off"
              className="h-5 w-5 shrink-0 accent-[#003087]"
              checked={isContansChildOrg}
              onChange={(e) => setIsContansChildOrg(e.target.checked)}
            />
            Gồm tổ chức con
          </label>
          <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              name="user-selector-expand"
              autoComplete="off"
              className="h-5 w-5 shrink-0 accent-[#003087]"
              checked={isExpand}
              onChange={(e) => setIsExpand(e.target.checked)}
            />
            Mở rộng khoa
          </label>
        </fieldset>
      </div>

      <p ref={countRef} tabIndex={-1} id="user-selector-count" className="mt-3 text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]" aria-live="polite" data-testid="selector-count">
        {loading
          ? 'Đang tải cây tổ chức / khoa / người dùng…'
          : `${userCount} người dùng, đã chọn ${selected.length}${single ? ' (chỉ chọn một người)' : ''}`}
      </p>

      <div ref={resultAreaRef}>
      {/* MRQC r43 S3: vùng alert luôn mounted, trống sr-only —
          chèn kèm nội dung không thông báo tin cậy. Nút Tải
          lại nằm ngoài vùng alert, chỉ hiện khi có lỗi nên
          không focus được lúc khối đang ẩn. */}
      <div
        className={error ? 'mt-3 min-w-0 max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900' : 'sr-only'}
        data-testid="selector-error"
      >
        <span id="mrqc-user-selector-load-error" role="alert">{error ?? ''}</span>
        {error ? (
          <button
            ref={loadRetryRef}
            type="button"
            aria-label={loading ? 'Đang xử lý… tải lại cây người dùng' : 'Tải lại cây người dùng'}
            aria-describedby="mrqc-user-selector-load-error"
            aria-disabled={loading || undefined}
            aria-busy={loading || undefined}
            onClick={() => { if (!loading) void load(); }}
            className="mt-2 min-h-[44px] rounded-md border border-red-300 bg-white px-3 py-1 font-medium text-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
          >
            {loading ? 'Đang xử lý…' : 'Tải lại'}
          </button>
        ) : null}
      </div>

      {/* MRQC r24 S3: khung cây là vùng cuộn có tên + tabIndex 0
          (mẫu toàn văn r21) để cuộn rà soát cây bằng phím mũi
          tên/PageDown, không chỉ Tab qua từng checkbox; cây
          trống/đang tải cũng tới được. */}
      <div ref={treeRegionRef} className="mt-3 min-w-0 max-w-full max-h-[560px] overflow-auto rounded-md border border-[#D0D7DE] bg-white p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]" role="region" aria-label="Cây người dùng, khoa và tổ chức" tabIndex={0}>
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
        <div className="mt-4 min-w-0 max-w-full" data-testid="selector-selected">
          <h2 ref={selectedHeadingRef} tabIndex={-1} className="text-base font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">Người dùng đã chọn</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-800">
            {selected.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-2">
                {/* Vòng 23 S2: tên rỗng hiện "Chưa có tên" như cây
                    (trước đây dòng trống), tên/mã dài liền chuỗi
                    bẻ dòng thay vì tràn mobile. */}
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  {n.text || 'Chưa có tên'}
                  {n.code ? ` (${n.code})` : ''}
                </span>
                {/* Vòng 29 S2: nút Bỏ chọn lên đích chạm 44px
                    (đóng residual vòng 23/25) + vòng focus-visible
                    như các nút anh em trong màn. */}
                <button
                  type="button"
                  onClick={() => removeSelected(n)}
                  aria-label={`Bỏ chọn ${n.text || 'Chưa có tên'}${n.code ? ` (${n.code})` : ''}`}
                  className="min-h-[44px] shrink-0 rounded-md border border-[#D0D7DE] bg-white px-3 py-1 text-sm font-medium text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                >
                  Bỏ chọn
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-4 flex min-w-0 max-w-full flex-wrap items-center gap-3">
        <button
          ref={acceptButtonRef}
          type="button"
          onClick={accept}
          aria-disabled={loading || undefined}
          aria-busy={loading || undefined}
          aria-label={loading ? 'Xác nhận lựa chọn (đang tải cây người dùng)' : undefined}
          aria-describedby="user-selector-count"
          className={`min-h-[44px] rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
        >
          Xác nhận lựa chọn
        </button>
        {/* MRQC r43 S3: vùng alert luôn mounted, trống sr-only. */}
        <p className={acceptError ? 'min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-red-800' : 'sr-only'} role="alert">
          {acceptError ?? ''}
        </p>
      </div>

      {/* MRQC r58 S3: vùng status kết quả LUÔN mounted, trống
          sr-only — khối kết quả bên dưới chỉ mount kèm nội
          dung khi xác nhận thành công nên trình đọc màn hình
          không được thông báo kết quả đã xuất hiện. */}
      <p className="sr-only" role="status" data-testid="selector-result-status">
        {result !== null ? `Đã tạo kết quả lựa chọn cho ${selected.length} người dùng (lần xác nhận thứ ${resultSeq}). Kết quả nằm dưới nút Xác nhận lựa chọn, kèm nút Sao chép kết quả.` : ''}
      </p>

      {result !== null ? (
        <div className="mt-4 min-w-0 max-w-full" data-testid="selector-result">
          <label htmlFor="user-selector-result" className="text-sm font-medium text-slate-800">
            Kết quả lựa chọn ({callbackType === 'json' ? 'dạng JSON' : 'mã người dùng'})
          </label>
          <textarea
            id="user-selector-result"
            name="user-selector-result"
            autoComplete="off"
            readOnly
            value={result}
            rows={callbackType === 'json' ? 8 : 2}
            className="mt-1 w-full min-w-0 max-w-full rounded-md border border-[#D0D7DE] bg-slate-50 px-3 py-2 font-mono text-base text-slate-900 outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void copyResult()}
              className="min-h-[44px] rounded-md border border-[#D0D7DE] bg-white px-3 py-1 text-sm font-medium text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            >
              Sao chép kết quả
            </button>
            {/* Vòng 22 S3 (a11y): vùng sống luôn hiện diện trong
                khối kết quả — chèn kèm nội dung có thể không
                được trình đọc thông báo. */}
            <span className="text-sm text-slate-700" aria-live="polite">
              {copied ? 'Đã sao chép.' : ''}
            </span>
            {/* MRQC r43 S3: vùng alert luôn mounted trong khối
                kết quả, trống sr-only. */}
            <p className={copyError ? 'min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-red-800' : 'sr-only'} role="alert">
              {copyError ? 'Không sao chép được tự động — hãy chọn nội dung kết quả ở trên và sao chép thủ công.' : ''}
            </p>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Màn hình này chưa được nhúng vào biểu mẫu nhận kết quả nên chưa lưu
            lựa chọn vào hệ thống; kết quả trên để sao chép và đối chiếu.
          </p>
        </div>
      ) : null}
      </div>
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
    <label className="flex min-h-[44px] items-center gap-2">
      <input
        type="checkbox"
        name="user-selector-user"
        autoComplete="off"
        className="h-5 w-5 shrink-0 accent-[#003087]"
        data-testid={`user-selector-check-${node.id}`}
        checked={checked.has(node.id)}
        onChange={(e) => onToggle(node, e.target.checked)}
        // vòng 26 S2: tên rỗng/trắng chữ hiện "Chưa có tên" nên
        // nhãn đọc cũng vậy, không ghép tên thô thành khoảng trống.
        aria-label={`Chọn người dùng ${node.text?.trim() ? node.text : 'Chưa có tên'}${node.code ? ` (${node.code})` : ''}`}
      />
      <span className="min-w-0 break-words [overflow-wrap:anywhere]">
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
    <ul className="min-w-0 max-w-full space-y-1" data-testid="user-selector-tree">
      {nodes.map((n) => (
        <li key={`${n.id}-${n.parentId ?? 'root'}`} className="min-w-0 max-w-full text-sm text-slate-800">
          {n.children.length > 0 ? (
            <>
              {/* Vòng 19 S3: nút người dùng có nút con (trùng mã với
                  nút nhóm trong dữ liệu gốc) trước đây mất checkbox,
                  không chọn được dù vẫn tính trong cây. */}
              {n.showcheck ? (
                <UserCheck node={n} checked={checked} onToggle={onToggle} />
              ) : null}
              <details open={forceOpen || n.isexpand}>
                <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
                  <span className="min-w-0 break-words [overflow-wrap:anywhere] font-semibold text-slate-900">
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
            <span className="flex min-h-[44px] min-w-0 items-center gap-2 break-words [overflow-wrap:anywhere]">
              {n.text || 'Chưa có tên'}
              {n.code ? ` (${n.code})` : ''}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
