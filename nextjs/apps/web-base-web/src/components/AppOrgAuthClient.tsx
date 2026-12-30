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
 * Vòng 22 S3 premium ocean (senior tự duyệt, mẫu quản trị ủy quyền
 * HIS/EMR + hồ sơ ux-redesign-senior-approve.md mục 3.3: mã là danh
 * tính, trạng thái là vòng đời): thẻ trắng vạch gradient xanh nước
 * biển cho vùng chọn ứng dụng/tìm cơ sở, ô tìm có biểu tượng, số
 * đếm dạng huy hiệu, dòng cơ sở có biểu tượng tòa nhà, mã
 * dạng chip, huy hiệu trạng thái ủy quyền đã lưu bằng chữ, dòng
 * đang tích nền xanh nhạt, thanh hành động thành thẻ. Chỉ trình
 * bày — không đổi API, nghiệp vụ, route, data-testid hay nhãn
 * truy cập của ô tích (huy hiệu nằm ngoài nhãn ô tích).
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
      setBusy(false);
    }
  }

  function switchApp(id: string) {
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

  if (error && !apps) {
    return (
      <div data-testid="app-org-auth-error" role="alert" className="rounded-[var(--his-radius-md)] border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800">
        <p>{error}</p>
        <button
          type="button"
          data-testid="app-org-auth-retry"
          onClick={() => {
            setError(null);
            setAppsReloadSeq((n) => n + 1);
          }}
          className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-red-700 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
        >
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  if (!apps)
    return (
      <p data-testid="app-org-auth-loading" role="status" aria-live="polite" className="flex min-h-[44px] items-center gap-2 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-4 py-3 text-sm font-medium text-[var(--his-ocean-header)]">
        <span aria-hidden="true" className="his-crud-spinner" />
        Đang tải danh sách ứng dụng…
      </p>
    );
  if (apps.length === 0) {
    return (
      <p data-testid="app-org-auth-empty" role="status" className="rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]">
        Chưa có ứng dụng hệ thống nào để ủy quyền cơ sở. Tạo ứng dụng ở mục quản trị bên dưới trước.
      </p>
    );
  }

  return (
    <section aria-label="Ủy quyền cơ sở cho ứng dụng" data-testid="app-org-auth">
      <div className="relative overflow-hidden rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[0_4px_14px_rgb(7_59_92/0.08)]">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-[var(--his-ocean-deep)]">
            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--his-radius-sm)] bg-[var(--his-ocean-tint)] text-[var(--his-ocean-primary)]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" /><path d="m9 12 2 2 4-4" /></svg>
            </span>
            Chọn ứng dụng rồi tích các cơ sở được ủy quyền truy cập
          </p>
          <span className="inline-flex min-h-[28px] shrink-0 items-center rounded-full bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold text-[var(--his-ocean-header)]">
            Quản trị ủy quyền
          </span>
        </div>
        <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={appSelectId} className="flex w-full min-w-0 grow basis-64 flex-col gap-1 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Ứng dụng
          <select
            id={appSelectId}
            data-testid="app-org-auth-app"
            value={appId}
            disabled={busy}
            onChange={(e) => {
              // dot-3359: đang sửa dở mà đổi ứng dụng thì xác nhận
              // bỏ thay đổi trước, không mất lựa chọn lặng lẽ.
              if (dirty && e.target.value !== appId) {
                setConfirmAction({ switchApp: e.target.value });
                return;
              }
              switchApp(e.target.value);
            }}
            className="his-input min-h-[44px] w-full min-w-0 rounded-md border border-[var(--his-control-border)] bg-white px-3 text-base text-[var(--his-ocean-text)] outline-none focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
          >
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.zt === '0' ? ' (đã tắt)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={searchId} className="flex w-full min-w-0 grow basis-56 flex-col gap-1 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Tìm cơ sở (tên / mã)
          <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--his-ocean-primary)]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </span>
            <input
              id={searchId}
              type="search"
              data-testid="app-org-auth-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ví dụ: bệnh viện"
              className="his-input min-h-[44px] w-full min-w-0 rounded-md border border-[var(--his-control-border)] bg-white pl-11 pr-3 text-base text-[var(--his-ocean-text)] outline-none placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
            />
          </span>
          <span className="text-xs font-normal leading-relaxed text-[var(--his-ocean-text-muted)]">
            Lọc danh sách cơ sở bên dưới theo một phần tên hoặc mã; tích chọn vẫn giữ nguyên khi lọc.
          </span>
        </label>
        </div>
      </div>

      {error ? (
        <div data-testid="app-org-auth-error" role="alert" className="mt-3 rounded-[var(--his-radius-md)] border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          <p>{error}</p>
          {!orgs && appId ? (
            <button
              type="button"
              data-testid="app-org-auth-orgs-retry"
              disabled={busy}
              onClick={() => void loadOrgs(appId)}
              className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-red-700 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] disabled:cursor-not-allowed disabled:border-red-200 disabled:text-[var(--his-ocean-text-muted)]"
            >
              Tải lại danh sách cơ sở
            </button>
          ) : null}
        </div>
      ) : null}
      {staleAuth ? (
        <div data-testid="app-org-auth-stale" role="alert" className="mt-3 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] px-3 py-2 text-sm font-medium text-[var(--his-ocean-deep)]">
          <p>
            Ủy quyền cơ sở của ứng dụng này vừa thay đổi ở mục quản trị bên dưới. Danh sách tích
            hiện tại đã cũ nên nút Lưu và nút ủy quyền/hủy tất cả đang khóa để không ghi đè kết
            quả mới. Tải lại trạng thái sẽ bỏ các thay đổi tích chọn chưa lưu.
          </p>
          <button
            type="button"
            data-testid="app-org-auth-stale-reload"
            disabled={busy}
            onClick={() => void loadOrgs(appId)}
            className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 py-2 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] disabled:cursor-not-allowed disabled:text-[var(--his-ocean-text-muted)]"
          >
            Tải lại trạng thái ủy quyền
          </button>
        </div>
      ) : null}
      {notice ? (
        <p data-testid="app-org-auth-notice" role="status" aria-live="polite" className="mt-3 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] px-4 py-3 text-sm font-medium leading-relaxed text-[var(--his-ocean-header)]">
          {notice}
        </p>
      ) : null}

      {!orgs && !error ? (
        <p data-testid="app-org-auth-orgs-loading" role="status" aria-live="polite" className="mt-3 flex min-h-[44px] items-center gap-2 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-4 py-3 text-sm font-medium text-[var(--his-ocean-header)]">
          <span aria-hidden="true" className="his-crud-spinner" />
          Đang tải danh sách cơ sở…
        </p>
      ) : null}

      {orgs ? (
        <>
          <p role="status" aria-live="polite" className="mt-3 inline-flex min-h-[44px] max-w-full flex-wrap items-center rounded-full border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] px-4 py-2 text-sm font-semibold text-[var(--his-ocean-deep)]" data-testid="app-org-auth-count">
            {/* Vòng 16 S1: số đã ủy quyền lấy từ checkstate đã
                lưu; lựa chọn đang sửa dở hiện riêng, không mạo
                danh trạng thái đã lưu. */}
            Đã ủy quyền {savedAuthCount(orgs)} / {orgs.length} cơ sở
            {dirty ? (
              <span role="status" className="font-semibold text-[var(--his-ocean-header)]">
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
              className="mt-2 rounded-[var(--his-radius-md)] border border-red-200 border-l-4 border-l-red-700 bg-red-50 px-4 py-3 text-sm font-medium leading-relaxed text-red-800"
            >
              {groupError}
            </p>
          ) : null}
          {orgs.length === 0 ? (
            <p role="status" className="mt-2 rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]">
              Chưa có cơ sở nào đang hoạt động để ủy quyền.
            </p>
          ) : (
            <ul
              aria-label="Danh sách cơ sở ủy quyền"
              aria-describedby={groupError ? groupErrorId : undefined}
              className="his-crud-scroll mt-2 max-h-96 divide-y divide-[var(--his-ocean-border)] overflow-y-auto overflow-x-hidden rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white shadow-[0_4px_14px_rgb(7_59_92/0.08)]"
            >
              {filtered.map((org) => (
                <li key={org.id} className="flex items-center gap-2 pr-3 transition-colors hover:bg-[var(--his-ocean-bg)] has-[:checked]:bg-[var(--his-ocean-tint)]">
                  <label className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2 text-sm text-[var(--his-ocean-text)] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[var(--his-ocean-primary)] has-[:focus-visible]:bg-[var(--his-ocean-tint-strong)]">
                    <input
                      type="checkbox"
                      data-testid={`app-org-auth-check-${org.id}`}
                      checked={checked.has(org.id)}
                      disabled={busy || staleAuth}
                      onChange={(e) => {
                        setGroupError(null);
                        setChecked((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(org.id);
                          else next.delete(org.id);
                          return next;
                        });
                      }}
                      className="h-5 w-5 shrink-0 accent-[var(--his-ocean-primary)]"
                    />
                    <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--his-radius-sm)] bg-[var(--his-ocean-tint)] text-[var(--his-ocean-primary)]">
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /><path d="M16 9h2a2 2 0 0 1 2 2v10" /><path d="M2 21h20" /><path d="M12 7v4M10 9h4" /></svg>
                    </span>
                    <span className="min-w-0 break-words [overflow-wrap:anywhere] font-medium text-[var(--his-ocean-deep)]">
                      {org.name}
                      {org.code ? (
                        <span className="ml-2 inline-flex min-h-[28px] items-center break-all rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 align-middle font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]">{org.code}</span>
                      ) : null}
                    </span>
                  </label>
                  {/* Huy hiệu trạng thái đã lưu nằm ngoài nhãn ô
                      tích: không đổi tên truy cập của ô tích, và
                      phân biệt rõ với lựa chọn đang sửa chưa lưu. */}
                  <span className={org.checked ? 'inline-flex min-h-[28px] shrink-0 items-center rounded-full bg-[image:var(--his-gradient-primary)] px-3 py-1 text-xs font-bold text-white' : 'inline-flex min-h-[28px] shrink-0 items-center rounded-full border border-[var(--his-ocean-border)] bg-white px-3 py-1 text-xs font-semibold text-[var(--his-ocean-text-muted)]'}>
                    {org.checked ? 'Đã ủy quyền' : 'Chưa ủy quyền'}
                  </span>
                </li>
              ))}
              {filtered.length === 0 ? (
                <li role="status" className="bg-[var(--his-ocean-tint)] px-3 py-4 text-center text-sm font-medium text-[var(--his-ocean-deep)]">
                  <p>Không tìm thấy cơ sở nào khớp từ khóa hiện tại.</p>
                  <button
                    type="button"
                    data-testid="app-org-auth-clear-search"
                    onClick={() => setQuery('')}
                    className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
                  >
                    Xóa từ khóa
                  </button>
                </li>
              ) : null}
            </ul>
          )}
          <div className="mt-3 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3">
          <div className="flex flex-wrap gap-2" aria-busy={busy || undefined}>
            <button
              type="button"
              data-testid="app-org-auth-save"
              disabled={busy || !dirty || staleAuth}
              onClick={save}
              className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md bg-[image:var(--his-gradient-primary)] px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_14px_rgb(10_92_140/0.25)] transition hover:bg-[image:var(--his-gradient-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[var(--his-ocean-tint-strong)] disabled:text-[var(--his-ocean-text-muted)] disabled:shadow-none sm:flex-none"
            >
              Lưu ủy quyền
            </button>
            <button
              type="button"
              data-testid="app-org-auth-all"
              disabled={busy || staleAuth}
              onClick={() => setConfirmAction('all')}
              className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] disabled:cursor-not-allowed disabled:border-[var(--his-ocean-border)] disabled:bg-[var(--his-ocean-bg)] disabled:text-[var(--his-ocean-text-muted)] sm:flex-none"
            >
              Ủy quyền tất cả
            </button>
            <button
              type="button"
              data-testid="app-org-auth-cancel-all"
              disabled={busy || staleAuth}
              onClick={() => setConfirmAction('cancel-all')}
              className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-red-700 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] disabled:cursor-not-allowed disabled:border-red-200 disabled:bg-[var(--his-ocean-bg)] disabled:text-[var(--his-ocean-text-muted)] sm:flex-none"
            >
              Hủy tất cả
            </button>
          </div>
          <p className="mt-2 border-l-4 border-l-[var(--his-ocean-primary)] pl-3 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
            Bỏ tích hết rồi lưu không được hệ thống gốc chấp nhận — muốn thu hết quyền, dùng nút
            “Hủy tất cả”.
          </p>
          </div>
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
