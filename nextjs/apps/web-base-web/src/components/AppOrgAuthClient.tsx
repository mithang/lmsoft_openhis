'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { OceanConfirmDialog } from '@/components/OceanConfirmDialog';
import { errorText } from '@/lib/identity-text';
import {
  APP_ORG_AUTH_CHANGED_EVENT,
  authCheckstateMatches,
  buildUpdateAuthPayload,
  parseApplicationOptions,
  parseAuthOrgNodes,
  savedAuthCount,
  type AppOption,
  type AppOrgAuthChangedDetail,
  type AuthOrgNode,
} from '@/lib/app-org-auth';

/**
 * Ủy quyền cơ sở cho ứng dụng — dot-3347, parity Application/Organizes
 * gốc Base Web (xem lib/app-org-auth.ts): chọn ứng dụng, tích từng cơ
 * sở đã ủy quyền (Organize_GetAuthOrganizeList?appid=), lưu bằng
 * Application_UpdateAuthOrganizeList; cấp/thu tất cả bằng
 * Application_AuthAllOrganize / Application_AuthCancelAllOrganize.
 * Envelope BFF fail-closed (ok !== true, parser data/count) — dữ liệu
 * lệch shape hiện lỗi, không hiện danh sách rỗng giả để lưu đè.
 * Vòng 22 S4 a11y: danh sách cơ sở cuộn dọc tới được bằng bàn
 * phím, ô tích từng dòng nêu tên cơ sở + ứng dụng đang ủy
 * quyền, nút lưu/ủy quyền/hủy nêu tên ứng dụng, xóa từ khóa
 * trả tiêu điểm về ô tìm cơ sở.
 * Vòng 27 S3 a11y: ghi xong đưa tiêu điểm tới thông báo/lỗi
 * (nút ghi bị vô hiệu trong lúc busy nên tiêu điểm rơi về đầu
 * trang), ba nút thử tải lại tự gỡ khỏi DOM nên tải xong đưa
 * tiêu điểm về dòng đếm/ô chọn ứng dụng hoặc hộp lỗi; tải đầu
 * và đổi ứng dụng không cướp tiêu điểm.
 * Vòng 32 S3 a11y: bỏ disabled gốc khỏi mọi điều khiển (nút
 * Lưu/ủy quyền/hủy, ô chọn ứng dụng, ô tích cơ sở, nút tải
 * lại) — disabled gốc gỡ tiêu điểm về body ngay khi busy/
 * staleAuth bật và bị trình đọc màn hình bỏ qua; nay
 * aria-disabled đúng điều kiện khóa cũ + guard đầu handler
 * nên tiêu điểm ở lại điều khiển suốt lúc ghi/khóa, kết quả
 * vẫn đưa tiêu điểm tới như vòng 27. Ô tích mang mô tả lỗi
 * nhóm "chưa chọn cơ sở", vùng ủy quyền có aria-busy khi ghi.
 * Vòng 62 S3 a11y: các điều khiển aria-disabled còn lại của
 * biểu mẫu này (ô chọn ứng dụng, hai nút tải lại, Lưu/ủy
 * quyền tất cả/Hủy tất cả, nhãn ô tích cơ sở) lấy chữ/viền
 * GrayText ở forced-colors như BaseCrudClient vòng 61 —
 * trình duyệt không tự xám aria-disabled như disabled gốc.
 * Ô chọn ứng dụng và nút tải lại trạng thái cũ cũng bổ sung
 * chữ/viền khóa ở giao diện thường cho khớp các nút còn lại.
 * Vòng 69 S3 a11y: mọi viền tiêu điểm màu tác giả lấy
 * Highlight ở forced-colors như vòng 64–68; bốn đích tiêu
 * điểm chương trình (hộp lỗi, thông báo, dòng đếm) và hai
 * nút mở hộp thoại xác nhận thêm ring focus: thật kèm viền
 * Highlight ép, vì ghi/tải/hủy bằng chuột rồi mã đưa/trả
 * tiêu điểm tới đó không khớp focus-visible nên tiêu điểm
 * nhảy đi vô hình. Đổi ứng dụng xóa ý định tiêu điểm chờ
 * của lần tải lại trước để không bị cướp tiêu điểm khỏi ô
 * chọn khi lần tải của ứng dụng mới xong.
 */

interface BffBody {
  ok?: boolean;
  data?: unknown;
  count?: unknown;
  error?: string;
}

async function bffGet(action: string, params: Record<string, string>): Promise<BffBody> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/base?${qs.toString()}`, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
  });
  const body = (await res.json().catch(() => null)) as BffBody | null;
  if (!res.ok || body?.ok !== true) {
    throw new Error(errorText(body?.error, `Không tải được dữ liệu (HTTP ${res.status})`));
  }
  return body;
}

async function bffPost(action: string, payload: Record<string, unknown>): Promise<string> {
  const res = await fetch('/api/base', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const body = (await res.json().catch(() => null)) as BffBody | null;
  if (!res.ok || body?.ok !== true) {
    throw new Error(errorText(body?.error, `Thao tác thất bại (HTTP ${res.status})`));
  }
  // Ack ghi đã được BFF chốt {result:{message}} (BaseAckSchema);
  // message rỗng/thiếu vẫn là thành công đã xác nhận, hiện mặc định.
  const result = (body.data as { result?: unknown } | null)?.result;
  const message =
    result && typeof result === 'object'
      ? (result as Record<string, unknown>).message
      : undefined;
  return typeof message === 'string' && message.trim() ? message.trim() : 'Thao tác thành công.';
}

// Vòng 97 S3 a11y: nhiều ứng dụng chưa đặt tên cùng tồn tại
// hợp lệ (parser chỉ chặn trùng id, id GUID thô không hiện)
// nên mục chọn/nhãn hành động chỉ ghi '(chưa đặt tên)' thì
// giống hệt nhau, dễ ủy quyền cơ sở nhầm ứng dụng. Phân biệt
// bằng vị trí dòng trong danh sách ứng dụng gốc (như cơ sở
// chưa đặt tên vòng 96); ứng dụng có tên giữ nguyên nhãn cũ.
// Một helper dùng chung cho mục chọn và appName để chữ hiện
// với tên truy cập không lệch nhau.
function appOptionLabel(app: AppOption, index: number): string {
  return app.name === '(chưa đặt tên)'
    ? `(chưa đặt tên) — dòng ${index + 1} trong danh sách ứng dụng`
    : app.name;
}

export function AppOrgAuthClient() {
  const [apps, setApps] = useState<AppOption[] | null>(null);
  const [appId, setAppId] = useState('');
  const [orgs, setOrgs] = useState<AuthOrgNode[] | null>(null);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // dot-3359: xác nhận bằng hộp thoại ocean thay hộp thoại trình duyệt;
  // đổi ứng dụng khi đang có thay đổi chưa lưu cũng phải xác nhận
  // (trước đây mất lựa chọn đã tích lặng lẽ), lỗi "chưa chọn cơ
  // sở" gắn vào nhóm danh sách + focus ô tích đầu tiên.
  const [confirmAction, setConfirmAction] = useState<
    'all' | 'cancel-all' | { switchApp: string } | null
  >(null);
  const [groupError, setGroupError] = useState<string | null>(null);
  // Vòng 14 S3: nút hàng mục 02 vừa cấp/thu quyền mọi cơ sở cho
  // chính ứng dụng đang mở trong lúc danh sách tích đang sửa dở —
  // trạng thái tích hiện tại đã cũ, khóa Lưu tới khi tải lại thật
  // thay vì ghi đè kết quả nút hàng bằng lựa chọn cũ.
  const [staleAuth, setStaleAuth] = useState(false);
  const appSelectId = useId();
  const searchId = useId();
  const groupErrorId = useId();
  const seq = useRef(0);
  // Vòng 16 S1: nút hàng ghi cấp/thu quyền mọi cơ sở trong lúc
  // chính danh sách này đang ghi (busy) trước đây bị bỏ qua lặng
  // lẽ — lần đọc lại của lần ghi đang chạy có thể đã lấy dữ liệu
  // trước thay đổi bên ngoài nên checkstate hiện cũ mà không biết.
  // Nay ghi nhớ để đọc lại thêm sau khi lần ghi hiện tại xong.
  const pendingExternalReloadRef = useRef(false);
  // dot-3397: thử tải lại danh sách ứng dụng tại chỗ khi lỗi.
  const [appsReloadSeq, setAppsReloadSeq] = useState(0);
  // Vòng 27 S3: đích tiêu điểm chờ sau ghi/tải lại do người
  // dùng chủ động bấm; null = không cướp tiêu điểm (tải đầu,
  // đổi ứng dụng, tải lại do thay đổi bên ngoài).
  const noticeRef = useRef<HTMLParagraphElement | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const countRef = useRef<HTMLParagraphElement | null>(null);
  const pendingFocusRef = useRef<'write-result' | 'orgs-result' | 'apps-result' | null>(null);
  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    // Vòng 76 S3 a11y: nút thử tải lại/tải lại trạng thái tự
    // gỡ khỏi DOM khi bấm nên tiêu điểm chờ phải tới đích
    // thật sự nhận được: đích còn trong DOM nhưng ẩn
    // (visibility/display) hoặc nằm trong cây inert/
    // aria-hidden thì focus() lặng lẽ thất bại và tiêu điểm
    // rơi về đầu trang. Kiểm từng ứng viên, xác nhận
    // activeElement sau focus, lùi dần rồi về main.
    const mainTarget = () =>
      document.querySelector<HTMLElement>('main[tabindex="-1"]');
    const focusFirst = (candidates: Array<HTMLElement | null | undefined>) => {
      for (const el of candidates) {
        if (!el?.isConnected) continue;
        const style = getComputedStyle(el);
        if (
          style.visibility === 'hidden' ||
          style.visibility === 'collapse' ||
          style.display === 'none'
        )
          continue;
        if (el.closest('[inert],[aria-hidden="true"]')) continue;
        el.focus();
        if (document.activeElement === el) return;
      }
    };
    if (pending === 'write-result') {
      if (busy || (!notice && !error)) return;
      pendingFocusRef.current = null;
      focusFirst([noticeRef.current, errorRef.current, mainTarget()]);
    } else if (pending === 'orgs-result') {
      if (!orgs && !error) return;
      pendingFocusRef.current = null;
      focusFirst([countRef.current, errorRef.current, mainTarget()]);
    } else {
      if (!apps && !error) return;
      pendingFocusRef.current = null;
      const appSelect = apps ? document.getElementById(appSelectId) : null;
      // Danh sách ứng dụng rỗng thật: không có ô chọn, lùi về
      // main thay vì để tiêu điểm rơi về đầu trang.
      if (apps) focusFirst([appSelect, mainTarget(), errorRef.current]);
      else focusFirst([errorRef.current, mainTarget()]);
    }
  }, [busy, notice, error, orgs, apps, appSelectId]);

  const loadOrgs = useCallback(
    async (id: string): Promise<AuthOrgNode[] | null> => {
      const mySeq = ++seq.current;
      setOrgs(null);
      // Vòng 16 S1: xóa lựa chọn tích của ứng dụng/lần đọc trước
      // ngay khi bắt đầu đọc lại — đọc lỗi mà vẫn giữ checked cũ
      // thì trạng thái tích của ứng dụng trước rò sang ứng dụng
      // mới; lỗi nhóm của lần lưu rỗng trước cũng không ở lại.
      setChecked(new Set());
      setGroupError(null);
      setError(null);
      try {
        const body = await bffGet('Organize_GetAuthOrganizeList', { appid: id });
        if (seq.current !== mySeq) return null;
        const nodes = parseAuthOrgNodes(body.data, body.count);
        if (!nodes) throw new Error('Dữ liệu cơ sở ủy quyền trả về không đúng định dạng');
        setOrgs(nodes);
        setChecked(new Set(nodes.filter((n) => n.checked).map((n) => n.id)));
        setStaleAuth(false);
        return nodes;
      } catch (e) {
        if (seq.current !== mySeq) return null;
        setError(e instanceof Error ? e.message : 'Không tải được danh sách cơ sở');
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const body = await bffGet('Application_GetGridJson', {});
        if (!alive) return;
        const options = parseApplicationOptions(body.data, body.count);
        if (!options) throw new Error('Dữ liệu ứng dụng trả về không đúng định dạng');
        setApps(options);
        if (options.length > 0) {
          setAppId(options[0].id);
          void loadOrgs(options[0].id);
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'Không tải được danh sách ứng dụng');
      }
    })();
    return () => {
      alive = false;
    };
  }, [loadOrgs, appsReloadSeq]);

  // Vòng 22 S4: tên ứng dụng đang chọn cho nhãn ô tích/nút
  // hành động theo dòng — tab qua danh sách dài vẫn biết đang
  // ủy quyền cho ứng dụng nào.
  const appIndex = apps?.findIndex((a) => a.id === appId) ?? -1;
  const appName =
    appIndex >= 0 && apps ? appOptionLabel(apps[appIndex], appIndex) : '';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orgs ?? [];
    return (orgs ?? []).filter((o) =>
      `${o.name} ${o.code ?? ''}`.toLowerCase().includes(q),
    );
  }, [orgs, query]);

  const dirty = useMemo(() => {
    if (!orgs) return false;
    const initial = new Set(orgs.filter((n) => n.checked).map((n) => n.id));
    if (initial.size !== checked.size) return true;
    for (const id of checked) if (!initial.has(id)) return true;
    return false;
  }, [orgs, checked]);

  // Vòng 14 S3: nghe nút hàng mục 02 ghi cấp/thu quyền mọi cơ sở.
  // Cùng ứng dụng đang mở và không sửa dở thì tải lại checkstate
  // thật ngay; đang sửa dở thì đánh dấu trạng thái cũ + khóa Lưu
  // (không tự hủy lựa chọn đang tích, cũng không cho lưu đè).
  const appIdRef = useRef(appId);
  appIdRef.current = appId;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  useEffect(() => {
    function onAuthChanged(event: Event) {
      const detail = (event as CustomEvent<AppOrgAuthChangedDetail>).detail;
      if (!detail || detail.keyValue !== appIdRef.current) return;
      if (busyRef.current) {
        // Đang ghi dở: không bỏ qua thay đổi bên ngoài, đánh dấu
        // để runWrite đọc lại thêm khi lần ghi hiện tại xong.
        pendingExternalReloadRef.current = true;
        return;
      }
      if (dirtyRef.current) {
        setStaleAuth(true);
        return;
      }
      setNotice('Ủy quyền cơ sở vừa thay đổi ở mục quản trị bên dưới, đang tải lại trạng thái mới nhất…');
      void loadOrgs(appIdRef.current).then((ok) => {
        if (ok) setNotice('Đã tải lại trạng thái ủy quyền cơ sở mới nhất.');
      });
    }
    window.addEventListener(APP_ORG_AUTH_CHANGED_EVENT, onAuthChanged);
    return () => window.removeEventListener(APP_ORG_AUTH_CHANGED_EVENT, onAuthChanged);
  }, [loadOrgs]);

  async function runWrite(action: string, payload: Record<string, unknown>) {
    // Vòng 32 S3: nút ghi nay là aria-disabled (vẫn bấm được
    // về mặt DOM) nên chặn ghi chồng ngay tại đây, trước cả
    // khi React render lại trạng thái busy.
    if (busyRef.current) return;
    busyRef.current = true;
    pendingFocusRef.current = 'write-result';
    setBusy(true);
    setError(null);
    setNotice(null);
    // Vòng 14 S3: lỗi nhóm "chưa chọn cơ sở" của lần lưu rỗng
    // trước không được ở lại sau khi đã cấp/hủy tất cả thành công.
    setGroupError(null);
    try {
      const message = await bffPost(action, payload);
      // Trạng thái tích sau ghi lấy từ lần đọc lại thật
      // (checkstate backend), không tự suy từ nút vừa bấm; đọc
      // lại lỗi thì nói rõ chưa xác nhận được trạng thái mới.
      let reloaded = await loadOrgs(appId);
      // Vòng 16 S1: thay đổi bên ngoài (nút hàng mục 02) đến
      // trong lúc đang ghi được đọc lại thêm, tối đa ba lượt để
      // không lặp vô hạn; còn tồn đọng thì đánh dấu trạng thái
      // cũ và khóa Lưu như trường hợp sửa dở.
      for (let round = 0; round < 3 && pendingExternalReloadRef.current; round += 1) {
        pendingExternalReloadRef.current = false;
        reloaded = await loadOrgs(appId);
      }
      if (pendingExternalReloadRef.current) {
        pendingExternalReloadRef.current = false;
        setStaleAuth(true);
      }
      if (!reloaded) {
        setNotice(
          `${message} Chưa tải lại được trạng thái ủy quyền mới nhất, vui lòng tải lại danh sách cơ sở để kiểm tra.`,
        );
      } else if (
        !authCheckstateMatches(
          action,
          reloaded,
          Array.isArray(payload.orgList)
            ? (payload.orgList as string[])
            : undefined,
        )
      ) {
        // Vòng 16 S1 (LC-037/038): ghi báo thành công nhưng
        // checkstate đọc lại chưa khớp thao tác vừa thực hiện —
        // cảnh báo rõ, không hiện thành công trơn để lưu tiếp
        // trên trạng thái chưa rõ.
        setNotice(
          `${message} Trạng thái tích đọc lại chưa khớp thao tác vừa thực hiện, vui lòng kiểm tra danh sách cơ sở bên dưới trước khi lưu tiếp.`,
        );
      } else {
        setNotice(message);
      }
    } catch (e) {
      // Ghi thất bại mà đã có thay đổi bên ngoài trong lúc ghi:
      // danh sách tích hiện tại đã cũ, khóa Lưu tới khi tải lại.
      if (pendingExternalReloadRef.current) {
        pendingExternalReloadRef.current = false;
        setStaleAuth(true);
      }
      setError(e instanceof Error ? e.message : 'Thao tác thất bại');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function switchApp(id: string) {
    // Vòng 69 S3 a11y: ý định chờ của lần tải lại cơ sở/
    // trạng thái trước không được kéo tiêu điểm khỏi ô chọn
    // khi lần tải của ứng dụng mới xong — đổi ứng dụng
    // không cướp tiêu điểm (ý định vòng 27).
    pendingFocusRef.current = null;
    setAppId(id);
    setNotice(null);
    setGroupError(null);
    setStaleAuth(false);
    void loadOrgs(id);
  }

  function save() {
    const payload = buildUpdateAuthPayload(appId, [...checked]);
    if (!payload) {
      setGroupError(
        'Chưa chọn cơ sở nào. Hệ thống gốc không lưu danh sách rỗng — muốn thu hết quyền, dùng nút “Hủy tất cả”.',
      );
      // Vòng 14 S3: từ khóa tìm kiếm đang ẩn mọi ô tích thì xóa
      // từ khóa trước, nếu không focus không tới được ô nào và
      // người dùng chỉ thấy lỗi nhóm mà không biết chọn ở đâu.
      if (filtered.length === 0 && query) setQuery('');
      requestAnimationFrame(() => {
        document
          .querySelector<HTMLElement>('[data-testid^="app-org-auth-check-"]')
          ?.focus();
      });
      return;
    }
    setGroupError(null);
    void runWrite('Application_UpdateAuthOrganizeList', { ...payload });
  }

  // Vòng 51 S3 a11y: role="alert" chỉ bọc câu chữ lỗi, nút thử tải lại nằm ngoài vùng live assertive; hộp giữ tabIndex -1 nhận tiêu điểm như cũ.
  // Vòng 57 S2 mẫu 3: các trạng thái tải/lỗi/rỗng/thông báo/cũ của component
  // này còn dòng chữ xám trần, hộp lỗi viền hồng mỏng và nền xám #f0f4f5,
  // lệch hộp trắng trải hết chiều ngang vạch trái một xanh #003087 (đỏ chỉ
  // cho lỗi thật) của Mau3States vòng 55. Nay đồng bộ tại chỗ, giữ nguyên
  // chữ, data-testid, ref/tiêu điểm, vai trò live và nút hành động; vạch
  // globals.css gắn cho [role='alert'] trong hộp được gỡ bằng variant trên
  // hộp ngoài để không lồng hai vạch, màu chữ hộp tải/thông báo là #003087
  // để vạch currentColor
  // đúng một xanh còn chữ thật trong span tối #212b32.
  // Vòng 76 S3 a11y: placeholder ô tìm cơ sở lấy GrayText ở
  // forced-colors; mọi vạch trái nhấn lấy Highlight ở
  // forced-colors để không biến mất khi màu tác giả bị ép.
  if (error && !apps) {
    return (
      <div ref={errorRef} tabIndex={-1} data-testid="app-org-auth-error" className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
        <p role="alert">{error}</p>
        <button
          type="button"
          data-testid="app-org-auth-retry"
          aria-label="Thử tải lại danh sách ứng dụng để ủy quyền cơ sở"
          onClick={() => {
            pendingFocusRef.current = 'apps-result';
            setError(null);
            setAppsReloadSeq((n) => n + 1);
          }}
          className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-semibold text-[#003087] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"
        >
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  if (!apps)
    return (
      <p data-testid="app-org-auth-loading" role="status" aria-live="polite" className="flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-sm font-medium text-[#003087] shadow-none">
        <span aria-hidden="true" className="his-crud-spinner shrink-0" />
        <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Đang tải danh sách ứng dụng…</span>
      </p>
    );
  if (apps.length === 0) {
    return (
      <p data-testid="app-org-auth-empty" role="status" className="flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none">
        <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Chưa có ứng dụng hệ thống nào để ủy quyền cơ sở. Tạo ứng dụng ở mục quản trị bên dưới trước.</span>
      </p>
    );
  }

  return (
    <section aria-label="Ủy quyền cơ sở cho ứng dụng" data-testid="app-org-auth" aria-busy={busy || undefined}>
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={appSelectId} className="flex w-full min-w-0 grow basis-64 flex-col gap-1 text-sm font-semibold text-[#212b32]">
          Ứng dụng
          <select
            id={appSelectId}
            data-testid="app-org-auth-app"
            value={appId}
            aria-disabled={busy}
            onChange={(e) => {
              // Vòng 32 S3: aria-disabled thay disabled gốc;
              // đang ghi mà đổi ứng dụng thì khôi phục giá trị
              // đang chọn, không tải danh sách của ứng dụng khác
              // đè lên lần ghi đang chạy.
              if (busy) {
                e.currentTarget.value = appId;
                return;
              }
              // dot-3359: đang sửa dở mà đổi ứng dụng thì xác nhận
              // bỏ thay đổi trước, không mất lựa chọn lặng lẽ.
              if (dirty && e.target.value !== appId) {
                setConfirmAction({ switchApp: e.target.value });
                return;
              }
              switchApp(e.target.value);
            }}
            className="his-input min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#212b32] outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] aria-disabled:cursor-not-allowed aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#4c6272] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
          >
            {apps.map((a, index) => (
              <option key={a.id} value={a.id}>
                {appOptionLabel(a, index)}
                {a.zt === '0' ? ' (đã tắt)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={searchId} className="flex w-full min-w-0 grow basis-56 flex-col gap-1 text-sm font-semibold text-[#212b32]">
          Tìm cơ sở (tên / mã)
          <input
            id={searchId}
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="app-org-auth-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: bệnh viện"
            className="his-input min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#212b32] outline-none placeholder:text-[#4c6272] forced-colors:placeholder:text-[GrayText] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
          />
        </label>
      </div>

      {error ? (
        <div ref={errorRef} tabIndex={-1} data-testid="app-org-auth-error" className="mt-3 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
          {/* Vòng 51 S3 a11y: role="alert" chỉ bọc câu chữ lỗi, nút tải lại nằm ngoài vùng live assertive; hộp giữ tabIndex -1 nhận tiêu điểm như cũ. */}
          <p role="alert">{error}</p>
          {!orgs && appId ? (
            <button
              type="button"
              data-testid="app-org-auth-orgs-retry"
              aria-label={`Tải lại danh sách cơ sở ủy quyền${appName ? ` cho ứng dụng ${appName}` : ''}`}
              aria-disabled={busy}
              onClick={() => { if (busy) return; pendingFocusRef.current = 'orgs-result'; void loadOrgs(appId); }}
              className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-semibold text-[#003087] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] aria-disabled:cursor-not-allowed aria-disabled:border-[#d8dde0] aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#4c6272] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] focus-visible:forced-colors:outline-[Highlight]"
            >
              Tải lại danh sách cơ sở
            </button>
          ) : null}
        </div>
      ) : null}
      {staleAuth ? (
        <div data-testid="app-org-auth-stale" className="mt-3 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-sm font-medium leading-relaxed text-[#212b32] shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0">
          {/* Vòng 51 S3 a11y: role="alert" chỉ bọc câu chữ cảnh báo, nút tải lại trạng thái nằm ngoài vùng live assertive. */}
          <p role="alert">
            Ủy quyền cơ sở của ứng dụng này vừa thay đổi ở mục quản trị bên dưới. Danh sách tích
            hiện tại đã cũ nên nút Lưu và nút ủy quyền/hủy tất cả đang khóa để không ghi đè kết
            quả mới. Tải lại trạng thái sẽ bỏ các thay đổi tích chọn chưa lưu.
          </p>
          <button
            type="button"
            data-testid="app-org-auth-stale-reload"
            aria-disabled={busy}
            onClick={() => { if (busy) return; pendingFocusRef.current = 'orgs-result'; void loadOrgs(appId); }}
            className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] aria-disabled:cursor-not-allowed aria-disabled:border-[#d8dde0] aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#4c6272] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] focus-visible:forced-colors:outline-[Highlight]"
          >
            Tải lại trạng thái ủy quyền
          </button>
        </div>
      ) : null}
      {notice ? (
        <p ref={noticeRef} tabIndex={-1} data-testid="app-org-auth-notice" role="status" aria-live="polite" className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-3 text-sm font-medium text-[#003087] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
          <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">{notice}</span>
        </p>
      ) : null}

      {!orgs && !error ? (
        <p data-testid="app-org-auth-orgs-loading" role="status" aria-live="polite" className="mt-3 flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-sm font-medium text-[#003087] shadow-none">
          <span aria-hidden="true" className="his-crud-spinner shrink-0" />
          <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Đang tải danh sách cơ sở…</span>
        </p>
      ) : null}

      {orgs ? (
        <>
          <p ref={countRef} tabIndex={-1} role="status" aria-live="polite" className="mt-3 rounded-sm text-sm font-medium text-[#4c6272] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]" data-testid="app-org-auth-count">
            {/* Vòng 16 S1: số đã ủy quyền lấy từ checkstate đã
                lưu; lựa chọn đang sửa dở hiện riêng, không mạo
                danh trạng thái đã lưu. */}
            Đã ủy quyền {savedAuthCount(orgs)} / {orgs.length} cơ sở
            {/* Vòng 51 S3 a11y: bỏ role="status" lồng trong role="status" của dòng đếm, tránh công bố trùng. */}
            {dirty ? (
              <span className="font-medium text-[#212b32]">
                {' '}
                — đang chọn {checked.size} cơ sở, có thay đổi chưa lưu
              </span>
            ) : null}
            {query.trim() ? (
              <span> — đang hiển thị {filtered.length} cơ sở khớp từ khóa</span>
            ) : null}
          </p>
          {groupError ? (
            <p
              id={groupErrorId}
              role="alert"
              data-testid="app-org-auth-group-error"
              className="mt-2 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] bg-white px-4 py-3 text-sm font-semibold text-red-700 shadow-none [overflow-wrap:anywhere]"
            >
              {groupError}
            </p>
          ) : null}
          {orgs.length === 0 ? (
            <p role="status" className="mt-2 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none">
              <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Chưa có cơ sở nào đang hoạt động để ủy quyền.</span>
            </p>
          ) : (
            <ul
              aria-label="Danh sách cơ sở ủy quyền, cuộn dọc để xem thêm cơ sở"
              aria-describedby={groupError ? groupErrorId : undefined}
              tabIndex={0}
              className="his-crud-scroll mt-2 max-h-96 divide-y divide-[#d8dde0] overflow-y-auto overflow-x-hidden rounded-sm border border-[#d8dde0] bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]"
            >
              {filtered.map((org) => (
                <li key={org.id}>
                  {/* Vòng 55 S3 a11y: ô tích khóa bằng aria-disabled (busy/staleAuth) thì nhãn không hiện con trỏ/hover bấm được. Vòng 80 S3 a11y: nhãn thêm min-w 44px và nhấn dòng đã tích (nền/chữ đậm, viền Highlight ở forced-colors) như BaseCrudClient/BaseDot160Tools — trước đây dòng đã ủy quyền chỉ khác ô tích nhỏ, quét danh sách dài khó thấy. */}
                  <label className={`flex min-h-[44px] ${busy || staleAuth ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-[#f0f4f5]'} items-center gap-3 px-3 py-2 text-sm text-[#212b32] transition-colors ${busy || staleAuth ? 'forced-colors:text-[GrayText]' : ''} focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#003087] has-[:focus-visible]:bg-[#d8dde0] focus-within:forced-colors:outline-[Highlight] min-w-[44px] has-[:checked]:bg-[#f0f4f5] has-[:checked]:font-semibold has-[:checked]:forced-colors:outline-2 has-[:checked]:forced-colors:outline has-[:checked]:forced-colors:-outline-offset-2 has-[:checked]:forced-colors:outline-[Highlight]`}>
                    <input
                      type="checkbox"
                      aria-label={`${org.name}${org.code ? ` (${org.code})` : org.name === '(chưa đặt tên)' ? ` — dòng ${(orgs ?? []).indexOf(org) + 1} trong danh sách cơ sở` : ''} — ủy quyền cho ứng dụng ${appName || 'đang chọn'}`}
                      data-testid={`app-org-auth-check-${org.id}`}
                      aria-invalid={groupError ? true : undefined}
                      aria-describedby={groupError ? groupErrorId : undefined}
                      checked={checked.has(org.id)}
                      aria-disabled={busy || staleAuth}
                      onChange={(e) => {
                        // Vòng 32 S3: aria-disabled thay disabled
                        // gốc để ô tích giữ tiêu điểm khi danh
                        // sách bị khóa (busy/staleAuth); guard
                        // chặn đổi lựa chọn đúng điều kiện cũ.
                        if (busy || staleAuth) return;
                        setGroupError(null);
                        setChecked((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(org.id);
                          else next.delete(org.id);
                          return next;
                        });
                      }}
                      className="h-5 w-5 shrink-0 accent-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] aria-disabled:cursor-not-allowed aria-disabled:forced-colors:accent-[GrayText] focus-visible:forced-colors:outline-[Highlight]"
                    />
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                      {org.name}
                      {/* Vòng 96 S3 a11y: dòng chưa đặt tên + không mã
                          nêu vị trí dòng gốc như tên truy cập ô tích —
                          nhiều dòng như vậy giống hệt nhau, không phân
                          biệt được đang ủy quyền cơ sở nào. */}
                      {org.name === '(chưa đặt tên)' && !org.code ? (
                        <span className={`ml-2 text-sm font-medium text-[#4c6272]${busy || staleAuth ? ' forced-colors:text-[GrayText]' : ''}`}>— dòng {(orgs ?? []).indexOf(org) + 1} trong danh sách cơ sở</span>
                      ) : null}
                      {org.code ? (
                        <span className={`ml-2 break-all font-mono text-sm font-medium text-[#4c6272]${busy || staleAuth ? ' forced-colors:text-[GrayText]' : ''}`}>{org.code}</span>
                      ) : null}
                    </span>
                  </label>
                </li>
              ))}
              {filtered.length === 0 ? (
                // Vòng 48 S2 a11y: role="status" không gắn thẳng lên
                // li — ghi đè vai trò mục danh sách (listitem) và
                // nuốt cả nút "Xóa từ khóa" vào vùng live (nội dung
                // con của status bị coi là trình bày, nút có thể
                // không được công bố đúng). Chỉ câu thông báo là
                // vùng trạng thái lịch sự; li và nút giữ ngữ nghĩa
                // gốc, đích chạm nút vẫn ≥44px.
                <li className="border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium text-[#212b32]">
                  <p role="status" aria-live="polite">Không tìm thấy cơ sở nào khớp từ khóa hiện tại.</p>
                  <button
                    type="button"
                    data-testid="app-org-auth-clear-search"
                    aria-label="Xóa từ khóa tìm cơ sở ủy quyền"
                    onClick={() => {
                      setQuery('');
                      // Nút tự gỡ khỏi DOM sau khi xóa: trả tiêu
                      // điểm về ô tìm cơ sở.
                      // Vòng 80 S3 a11y: tiền kiểm ô tìm — ẩn (không rect/
                      // visibility) hoặc trong cây inert/aria-hidden thì
                      // focus() lặng lẽ thất bại/đưa tiêu điểm vào cây ẩn,
                      // lùi về main tabIndex -1 (mẫu vòng 76/77).
                      const searchInput = document.getElementById(searchId);
                      if (
                        !searchInput ||
                        searchInput.getClientRects().length === 0 ||
                        getComputedStyle(searchInput).visibility === 'hidden' ||
                        getComputedStyle(searchInput).visibility === 'collapse' ||
                        searchInput.closest('[inert],[aria-hidden="true"]')
                      ) {
                        document.querySelector<HTMLElement>('main[tabindex="-1"]')?.focus();
                      } else document.getElementById(searchId)?.focus();
                    }}
                    className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"
                  >
                    Xóa từ khóa
                  </button>
                </li>
              ) : null}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2" aria-busy={busy || undefined}>
            <button
              type="button"
              data-testid="app-org-auth-save"
              aria-label={`Lưu ủy quyền cơ sở cho ứng dụng ${appName || 'đang chọn'}`}
              aria-disabled={busy || !dirty || staleAuth}
              aria-busy={busy || undefined}
              onClick={() => { if (busy || !dirty || staleAuth) return; save(); }}
              className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white shadow-none transition hover:bg-[#00215c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] aria-disabled:cursor-not-allowed aria-disabled:bg-none aria-disabled:bg-[#d8dde0] aria-disabled:text-[#4c6272] aria-disabled:shadow-none aria-disabled:forced-colors:text-[GrayText] sm:flex-none focus-visible:forced-colors:outline-[Highlight]"
            >
              Lưu ủy quyền
            </button>
            <button
              type="button"
              data-testid="app-org-auth-all"
              aria-label={`Ủy quyền tất cả cơ sở cho ứng dụng ${appName || 'đang chọn'}`}
              aria-disabled={busy || staleAuth}
              aria-busy={busy || undefined}
              onClick={() => { if (busy || staleAuth) return; setConfirmAction('all'); }}
              className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] aria-disabled:cursor-not-allowed aria-disabled:border-[#d8dde0] aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#4c6272] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] sm:flex-none focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]"
            >
              Ủy quyền tất cả
            </button>
            <button
              type="button"
              data-testid="app-org-auth-cancel-all"
              aria-label={`Hủy tất cả ủy quyền cơ sở của ứng dụng ${appName || 'đang chọn'}`}
              aria-disabled={busy || staleAuth}
              aria-busy={busy || undefined}
              onClick={() => { if (busy || staleAuth) return; setConfirmAction('cancel-all'); }}
              className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-sm border border-red-700 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] aria-disabled:cursor-not-allowed aria-disabled:border-red-200 aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#4c6272] aria-disabled:hover:bg-[#f0f4f5] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] sm:flex-none focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]"
            >
              Hủy tất cả
            </button>
          </div>
          <p className="mt-2 text-sm text-[#4c6272]">
            Bỏ tích hết rồi lưu không được hệ thống gốc chấp nhận — muốn thu hết quyền, dùng nút
            “Hủy tất cả”.
          </p>
        </>
      ) : null}
      <OceanConfirmDialog
        request={
          confirmAction === 'all'
            ? {
                title: 'Ủy quyền tất cả cơ sở',
                message:
                  'Ủy quyền cho tất cả cơ sở? Ứng dụng sẽ truy cập được mọi cơ sở đang hoạt động.' +
                  (dirty ? ' Các thay đổi tích chọn chưa lưu sẽ bị bỏ.' : ''),
                confirmLabel: 'Ủy quyền tất cả',
              }
            : confirmAction === 'cancel-all'
              ? {
                  title: 'Hủy tất cả ủy quyền',
                  message:
                    'Hủy tất cả ủy quyền cơ sở của ứng dụng này? Ứng dụng sẽ không còn truy cập được cơ sở nào.' +
                    (dirty ? ' Các thay đổi tích chọn chưa lưu sẽ bị bỏ.' : ''),
                  confirmLabel: 'Hủy tất cả',
                  danger: true,
                }
              : confirmAction
                ? {
                    title: 'Bỏ thay đổi chưa lưu?',
                    message:
                      'Danh sách cơ sở đang có thay đổi chưa lưu. Đổi ứng dụng sẽ hủy bỏ các thay đổi này.',
                    confirmLabel: 'Đổi ứng dụng',
                    danger: true,
                  }
                : null
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          const action = confirmAction;
          setConfirmAction(null);
          if (action === 'all') {
            void runWrite('Application_AuthAllOrganize', { keyValue: appId });
          } else if (action === 'cancel-all') {
            void runWrite('Application_AuthCancelAllOrganize', { keyValue: appId });
          } else if (action) {
            switchApp(action.switchApp);
          }
        }}
      />
    </section>
  );
}
