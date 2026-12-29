'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import {
  buildUserSelectorQuery,
  checkedUsersSummary,
  flattenSelectorTree,
  selectorNodeKey,
  selectorSubmitPayload,
  userSelectorKeyAction,
  userSelectorTreeFromData,
  type CheckedUser,
  type SelectorNode,
} from './UserSelectorTree';

/**
 * dot-2522 (review75 slice1, A348 User/Selector): modal chọn
 * người dùng dùng chung cho trang gọi, tương đương Selector.cshtml
 * gốc mở bằng $.modalOpen (Role/Index btn_users:
 * callbackType=json&from=rolerelatioinuser&keyValue=roleId&
 * isShowEmpty=true&isContansChildOrg=false; Role/Users btn_add:
 * /User/Selector trần). submitForm gốc: single=true mà số tích
 * != 1 -> modalAlert "Chọn tối đa một bản ghi" và modal ở lại;
 * callbackType=json trả mảng object nút cho userStaffTreeCallback
 * của trang gọi, còn lại trả String(getCheckedValues()) csv
 * UserId. Ở đây callback là onConfirm(value), đóng là onClose
 * (Esc/nền/Hủy như modal chuẩn Ant Design/MUI); tích sẵn theo
 * checkstate backend (keyValue vai trò), lọc nhanh theo tên/mã
 * giữ nút cha cơ sở/khoa. Modal chỉ đọc cây + trả lựa chọn,
 * không ghi DB — trang gọi tự quyết ghi (vd submitRoleUser).
 * dot-2896 (review159 X-21): mọi vùng bấm trong hộp 36/40px ->
 * 44px (nút đóng min-w cũng 44), tiêu chí GOV.UK/WCAG 2.5.5.
 * dot-2905 (review160 slice6 X-21 keyboard/aria-tree): id ô tìm/
 * vùng cây/status/lỗi qua useId (trước id cứng trùng khi hai hộp
 * cùng mount); ô tìm aria-controls vùng cây + aria-describedby
 * status đếm người dùng khớp từ khóa (trước lọc im lặng với
 * screen-reader); confirming dùng aria-disabled + guard thay
 * disabled để focus không rơi BODY khi trang gọi bắt đầu ghi
 * (vẫn khóa đóng/ghi lại như cũ); externalError có id để nút
 * Xác nhận aria-describedby tới.
 * dot-2915 (review162 slice2 X-21 dialog): Xác nhận loading/error
 * cũng aria-disabled + guard như confirming (disabled cũ làm focus
 * rơi BODY khi nạp lại lúc đang focus nút, nút biến khỏi Tab order
 * lúc tải/lỗi); hộp mở thì nuốt Escape (confirming không lọt
 * handler cha đóng UI bên dưới, đóng hộp stopPropagation); Escape
 * trong ô tìm có từ khóa xóa từ khóa trước, Escape sau mới đóng;
 * lỗi xác nhận không có checkbox đã tích đang hiện (tích 0/bị lọc)
 * thì focus đoạn lỗi tabIndex=-1 thay vì ở lại nút không mô tả.
 * dot-2930 (review164 slice4 dialog a11y): nền inert thật khi hộp
 * mở (residual dot-2915 — aria-modal một mình không chặn virtual
 * cursor screen-reader duyệt nền), khôi phục trạng thái inert cũ
 * trước khi trả focus nút mở; Escape lúc gõ IME (isComposing) để
 * cho bộ gõ hủy composition thay vì đóng hộp/xóa từ khóa; chỉ
 * chuột trái trên nền mới đóng (chuột phải mở menu ngữ cảnh không
 * mất lựa chọn); nút mở ở RoleUsersPanel thêm
 * aria-haspopup/expanded như UserSelectorTree.
 * dot-2937 (review165 slice4 X-21): cây trong hộp thêm
 * Arrow/Home/End giữa các checkbox người dùng (mẫu PermissionTree
 * dot-2916, helper userSelectorKeyAction dùng chung panel) thay vì
 * chỉ Tab qua từng người; focus ở vùng cuộn thì Down/Home vào
 * checkbox đầu, End checkbox cuối. Không giả role=tree/treeitem,
 * không aria-expanded trên dòng (không có nút thu/mở nhánh).
 */

export interface UserSelectorDialogProps {
  open: boolean;
  /** single=true gốc: xác nhận chỉ khi tích đúng 1 người dùng. */
  single?: boolean;
  /** 'json' trả CheckedUser[]; còn lại (mặc định) trả csv UserId. */
  callbackType?: string;
  /** from/keyValue gốc (vd rolerelatioinuser + roleId) để backend
   * đánh dấu checkstate người dùng đã thuộc vai trò. */
  from?: string;
  keyValue?: string;
  isShowEmpty?: boolean;
  isExpand?: boolean;
  isContansChildOrg?: boolean;
  title?: string;
  /** dot-2528: trang gọi ghi DB trong onConfirm (vd Role/Index
   * gốc chỉ modalClose khi submitRoleUser thành công) thì đặt
   * false và tự đóng qua open khi lưu xong; mặc định đóng ngay. */
  closeOnConfirm?: boolean;
  /** Đang ghi ở trang gọi: khóa Xác nhận/Hủy/Đóng/Esc/nền. */
  confirming?: boolean;
  /** Lỗi ghi của trang gọi, hiện trong dialog để chọn/lưu lại. */
  externalError?: string;
  onConfirm: (value: string | CheckedUser[]) => void;
  onClose: () => void;
}

/** Lọc nút người dùng theo tên/mã (không phân biệt hoa thường);
 * giữ nút cha cơ sở/khoa của nút khớp, bỏ nhánh còn lại. */
export function filterSelectorNodes(nodes: SelectorNode[], keyword: string): SelectorNode[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return nodes;
  const keep = new Set<string>();
  const byId = new Map<string, SelectorNode[]>();
  for (const n of nodes) {
    const list = byId.get(n.id) ?? [];
    list.push(n);
    byId.set(n.id, list);
  }
  for (const n of nodes) {
    if (!n.showcheck) continue;
    if (!n.text.toLowerCase().includes(kw) && !n.code.toLowerCase().includes(kw)) continue;
    keep.add(selectorNodeKey(n));
    let parentId = n.parentId;
    const guard = new Set<string>();
    while (parentId && !guard.has(parentId)) {
      guard.add(parentId);
      const parents = byId.get(parentId) ?? [];
      for (const p of parents) keep.add(selectorNodeKey(p));
      parentId = parents[0]?.parentId ?? null;
    }
  }
  return nodes.filter((n) => keep.has(selectorNodeKey(n)));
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

export function UserSelectorDialog(props: UserSelectorDialogProps) {
  const {
    open,
    single = false,
    callbackType,
    from,
    keyValue,
    isShowEmpty = false,
    isExpand = true,
    isContansChildOrg = true,
    title = 'Chọn người dùng',
    closeOnConfirm = true,
    confirming = false,
    externalError = '',
    onConfirm,
    onClose,
  } = props;
  const [nodes, setNodes] = useState<SelectorNode[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [keyword, setKeyword] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // dot-2930: backdrop là gốc chuỗi tổ tiên để inert nền (xem effect
  // mở hộp bên dưới).
  const backdropRef = useRef<HTMLDivElement>(null);
  // dot-2915: đoạn lỗi xác nhận nhận focus khi không có checkbox
  // đã tích nào đang render để focus (tích 0 hoặc bị lọc khỏi cây).
  const errorRef = useRef<HTMLParagraphElement>(null);
  // dot-2680 (review125 X-21): tên/mô tả hộp trỏ vào heading + dòng
  // hướng dẫn nhìn thấy (aria-labelledby/describedby, APG dialog)
  // thay aria-label trùng lặp; useId để hai hộp cùng mount không
  // trùng id.
  const titleId = useId();
  const descriptionId = useId();
  // dot-2905: id còn lại cũng duy nhất theo instance như title/
  // description (dot-2680) — id cứng cũ trùng khi hai hộp cùng
  // mount, label/aria-describedby trỏ nhầm hộp đầu.
  const searchId = useId();
  const treeRegionId = useId();
  const searchStatusId = useId();
  const confirmErrorId = useId();

  // dot-2578 (X-21, web-check r92: focus sau Escape về BODY): chụp
  // nút mở hộp trong effect khai báo TRƯỚC effect nạp dữ liệu bên
  // dưới — effect chạy theo thứ tự khai báo, effect dưới focus ô tìm
  // kiếm ngay khi mở; chụp sau sẽ chụp chính ô tìm kiếm trong hộp,
  // khi đóng phần tử đó đã unmount nên focus() rơi về BODY. Đóng hộp
  // (Escape/nền/Hủy/Xác nhận) trả focus về nút mở còn trong DOM
  // (APG dialog pattern, WCAG 2.4.3); nút mở đã bị gỡ thì để nguyên.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    // dot-2680 (review125 X-21): modal mở thì khóa cuộn nền như
    // modal chuẩn Ant Design/MUI, đóng khôi phục đúng overflow
    // trước đó (hộp lồng nhau khôi phục theo thứ tự đóng).
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // dot-2930: inert nền thật — aria-modal chỉ khai báo, virtual
    // cursor screen-reader vẫn duyệt được nền nếu không inert.
    // Inert mọi anh em của chuỗi tổ tiên từ backdrop tới body (hộp
    // render inline tại trang gọi, không cần portal); ghi lại trạng
    // thái inert cũ từng phần tử để khôi phục đúng khi đóng, kể cả
    // hộp lồng nhau. Phần tử nền thêm mới lúc hộp đang mở không
    // được inert (residual, trap Tab vẫn giữ focus bàn phím).
    const inerted: Array<{ el: HTMLElement; wasInert: boolean }> = [];
    let node: HTMLElement | null = backdropRef.current;
    while (node && node !== document.body) {
      const parent: HTMLElement | null = node.parentElement;
      if (!parent) break;
      for (const sibling of Array.from(parent.children)) {
        if (sibling === node || !(sibling instanceof HTMLElement)) continue;
        inerted.push({ el: sibling, wasInert: sibling.inert });
        sibling.inert = true;
      }
      node = parent;
    }
    return () => {
      // Khôi phục inert TRƯỚC khi trả focus: nút mở nằm trong vùng
      // nền vừa inert, focus lúc còn inert bị trình duyệt nuốt.
      for (const { el, wasInert } of inerted) el.inert = wasInert;
      document.body.style.overflow = previousOverflow;
      if (
        previouslyFocused &&
        previouslyFocused !== document.body &&
        previouslyFocused.isConnected
      ) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setConfirmError('');
    setKeyword('');
    fetch(
      `/api/base?${buildUserSelectorQuery({ isShowEmpty, isExpand, isContansChildOrg, from, keyValue })}`,
      { headers: { accept: 'application/json' } },
    )
      .then(bffJson)
      .then((data) => {
        if (cancelled) return;
        const parsed = userSelectorTreeFromData(data);
        setNodes(parsed);
        // Tích sẵn đúng checkstate backend (vd người dùng của vai trò).
        setChecked(
          new Set(parsed.filter((n) => n.showcheck && n.checkstate > 0).map(selectorNodeKey)),
        );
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
    searchRef.current?.focus();
    return () => {
      cancelled = true;
    };
  }, [open, isShowEmpty, isExpand, isContansChildOrg, from, keyValue]);

  useEffect(() => {
    if (!open) return;
    // dot-2569 (X-21): aria-modal phải giữ Tab trong hộp và trả focus
    // về phần tử mở hộp khi đóng (APG dialog pattern).
    const onKey = (e: KeyboardEvent) => {
      // dot-2930: đang gõ IME (bộ gõ tiếng Việt) thì phím thuộc về
      // bộ gõ — Escape hủy composition, không đóng hộp/xóa từ khóa.
      if (e.isComposing || e.keyCode === 229) return;
      // dot-2915: hộp đang mở thì Escape thuộc về hộp — confirming
      // vẫn nuốt phím để handler cha không đóng UI bên dưới trong
      // lúc khóa ghi; đóng hộp cũng stopPropagation để một Escape
      // chỉ đóng đúng lớp trên cùng.
      if (e.key === 'Escape' && confirming) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.key === 'Escape' && !confirming) {
        e.preventDefault();
        e.stopPropagation();
        // dot-2915: Escape trong ô tìm đang có từ khóa xóa từ khóa
        // trước (hành vi gốc input type=search), giữ lựa chọn đã
        // tích; Escape lần sau (ô trống) mới đóng hộp.
        if (e.target === searchRef.current && searchRef.current?.value) {
          setKeyword('');
          return;
        }
        onClose();
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
          // dot-2680: offsetParent=null với phần tử fixed/transform
          // dù đang hiện — lọc theo rect thật để không loại nhầm
          // khỏi vòng Tab.
        ).filter((el) => el.getClientRects().length > 0);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!dialogRef.current.contains(document.activeElement)) {
          // dot-2578: focus đã lọt ra ngoài hộp (vd BODY sau click
          // nền) — Tab phải kéo về trong aria-modal, không thoát.
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, confirming]);

  if (!open) return null;

  const visible = filterSelectorNodes(nodes, keyword);
  const flat = flattenSelectorTree(visible);
  const summary = checkedUsersSummary(nodes, checked);
  // dot-2905: announcer lọc — số người dùng đang hiện sau lọc
  // (nút cha cơ sở/khoa không tính), 3 trạng thái tải/lỗi/khớp.
  const visibleUserCount = flat.filter(({ node }) => node.showcheck).length;
  const searchStatus = loading
    ? 'Đang tải cây người dùng.'
    : error
      ? 'Chưa tải được cây người dùng.'
      : keyword.trim()
        ? visibleUserCount > 0
          ? `Tìm thấy ${visibleUserCount} người dùng khớp từ khóa.`
          : 'Không có người dùng nào khớp từ khóa.'
        : `Có ${visibleUserCount} người dùng trong cây chọn.`;

  function toggle(node: SelectorNode) {
    const key = selectorNodeKey(node);
    setConfirmError('');
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function confirm() {
    // dot-2905: aria-disabled không chặn click/Enter như disabled
    // nên guard ghi lại khi đang confirming ở đây.
    if (confirming) return;
    // dot-2915: loading/error cũng aria-disabled nên guard thêm.
    if (loading || error) return;
    const payload = selectorSubmitPayload(nodes, checked, { single, callbackType });
    if (!payload.ok) {
      // Đúng gốc: cảnh báo và modal ở lại để chọn lại.
      // dot-2628 (review110 X-21): lỗi chọn quá số lượng gắn vào
      // các checkbox đã tick (aria-invalid/aria-describedby) +
      // focus checkbox đã tick đầu tiên, mẫu dot-2614.
      setConfirmError(payload.error);
      requestAnimationFrame(() => {
        const checkedBox =
          dialogRef.current?.querySelector<HTMLInputElement>('input[data-user-selector-check]:checked');
        // dot-2915: tích 0 hoặc người đã tích bị lọc khỏi cây thì
        // không có checkbox để focus — focus đoạn lỗi (tabIndex=-1)
        // để screen-reader đọc lỗi ngay tại điểm focus.
        if (checkedBox) checkedBox.focus();
        else errorRef.current?.focus();
      });
      return;
    }
    onConfirm(payload.value);
    if (closeOnConfirm) onClose();
  }

  // dot-2937: Arrow/Home/End trên vùng cây (userSelectorKeyAction
  // dùng chung panel); tổ hợp phím tắt/IME để nguyên, Escape/Tab/
  // Space giữ handler hộp + native như cũ.
  const onTreeKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return;
    const boxes = Array.from(
      e.currentTarget.querySelectorAll<HTMLInputElement>('input[data-user-selector-check]'),
    );
    const index = boxes.indexOf(document.activeElement as HTMLInputElement);
    const target = userSelectorKeyAction(boxes.length, index, e.key);
    if (target === null) return;
    e.preventDefault();
    boxes[target]?.focus();
  };

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        // dot-2930: chỉ chuột trái trên nền mới đóng — chuột
        // phải/giữa mở menu ngữ cảnh không mất lựa chọn đã tích.
        if (e.button === 0 && e.target === e.currentTarget && !confirming) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="his-dialog flex max-h-[92dvh] w-full max-w-[650px] flex-col rounded-t-3xl border-t-4 border-t-[#0A4D73] bg-white shadow-2xl ring-1 ring-slate-900/10 sm:rounded-3xl [&_input[type=checkbox]]:h-11 [&_input[type=checkbox]]:w-11 [&_input[type=checkbox]]:shrink-0 [&_input[type=checkbox]]:cursor-pointer [&_input[type=checkbox]]:p-2.5"
      >
        <div className="his-dialog-head flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="his-dialog-title">{title}</h2>
            <p id={descriptionId} className="his-form-section-note mt-0.5">
              Cơ sở → khoa → người dùng.
              {single ? ' Chỉ chọn một người dùng.' : ' Tích người dùng cần chọn.'}
              {' Dùng phím mũi tên lên/xuống, Home/End để di chuyển giữa người dùng.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!confirming) onClose();
            }}
            aria-disabled={confirming || undefined}
            aria-label="Đóng hộp chọn người dùng"
            className={`his-btn-secondary min-h-[44px] min-w-[44px] px-2 ${confirming ? 'opacity-50' : ''}`}
          >
            ✕
          </button>
        </div>
        <div className="his-dialog-body border-b border-slate-100">
          <label className="his-label block" htmlFor={searchId}>
            Tìm theo họ tên hoặc mã nhân viên
          </label>
          <input
            id={searchId}
            aria-controls={treeRegionId}
            aria-describedby={searchStatusId}
            ref={searchRef}
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập họ tên hoặc mã nhân viên…"
            className="his-input mt-1 min-h-[44px] w-full px-3 py-2 text-sm"
          />
          <p id={searchStatusId} role="status" className="sr-only">
            {searchStatus}
          </p>
        </div>
        <div id={treeRegionId} tabIndex={0} role="region" aria-label="Cây cơ sở khoa người dùng (cuộn dọc)" className="his-dialog-body min-h-[240px] flex-1 overflow-y-auto" onKeyDown={onTreeKeyDown}>
          {error ? (
            <div role="alert" className="his-field-error rounded-xl border border-red-200 p-3 text-sm">
              {error}
            </div>
          ) : loading ? (
            <p role="status" className="his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải cây người dùng…</p>
          ) : flat.length === 0 ? (
            <p className="his-state his-state-empty rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-slate-50 to-white p-4 text-sm font-medium text-slate-700 shadow-sm">
              {keyword.trim()
                ? 'Không có người dùng nào khớp từ khóa.'
                : 'Không có người dùng nào trong cây chọn với tùy chọn hiện tại.'}
            </p>
          ) : (
            <ul className="tc5-tree text-sm text-slate-800" aria-label="Cây cơ sở khoa người dùng">
              {flat.map(({ node, depth }) => {
                const key = selectorNodeKey(node);
                return (
                  <li
                    key={key}
                    style={{ paddingLeft: `${depth * 20}px` }}
                    className={`flex min-h-[44px] items-center gap-2 rounded-xl border-l-2 py-0.5 pr-2 hover:bg-[#F4F9FC] focus-within:bg-[#F4F9FC] ${checked.has(key) ? 'border-l-[#0A5C8C] bg-[#F4F9FC]/80' : 'border-l-transparent'} ${depth === 0 ? 'font-semibold text-slate-900' : ''}`}
                  >
                    {node.showcheck ? (
                      <label className="flex min-h-[44px] items-center gap-2">
                        <input
                          type="checkbox"
                          data-user-selector-check=""
                          checked={checked.has(key)}
                          onChange={() => toggle(node)}
                          aria-invalid={confirmError && checked.has(key) ? true : undefined}
                          aria-describedby={confirmError && checked.has(key) ? confirmErrorId : undefined}
                          className="h-6 w-6 shrink-0"
                        />
                        <span className="min-w-0 break-words">
                          <span className="sr-only">Cấp {depth + 1}: </span>
                          <span aria-hidden="true" className="mr-2 inline-flex shrink-0 items-center rounded-full bg-[#0A4D73] px-2 py-0.5 align-middle text-[11px] font-bold text-white shadow-sm">Cấp {depth + 1}</span>
                          {node.text || node.id}
                          {node.code ? (
                            <span className="his-code-chip ml-1 align-middle text-slate-600">({node.code})</span>
                          ) : null}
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
        </div>
        <div className="his-dialog-foot">
          {confirmError || externalError ? (
            <p
              ref={errorRef}
              tabIndex={-1}
              id={confirmError || externalError ? confirmErrorId : undefined}
              className="his-field-error mb-2"
              role="alert"
            >
              {confirmError || externalError}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-800" role="status">
              {/* dot-2673 (review124 X-36): đếm chọn 3 trạng thái —
                  tải lại không hiện số lần mở trước, lỗi tải
                  không trình như đã xác nhận chọn 0. */}
              {loading
                ? 'Đang tải cây người dùng — chưa xác định số đã chọn.'
                : error
                  ? 'Chưa xác định được số người dùng đã chọn.'
                  : `Đã chọn ${summary.length} người dùng`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!confirming) onClose();
                }}
                aria-disabled={confirming || undefined}
                className={`his-btn-secondary min-h-[44px] px-5 ${confirming ? 'opacity-50' : ''}`}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={confirm}
                aria-disabled={confirming || loading || Boolean(error) || undefined}
                aria-describedby={externalError ? confirmErrorId : undefined}
                className={`his-btn-primary min-h-[44px] px-5 ${confirming || loading || error ? 'opacity-50' : ''}`}
              >
                {confirming ? 'Đang lưu…' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
