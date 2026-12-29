'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { OceanConfirmDialog } from '@/components/OceanConfirmDialog';
import { errorText } from '@/lib/identity-text';
import {
  buildUpdateAuthPayload,
  parseApplicationOptions,
  parseAuthOrgNodes,
  type AppOption,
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
  const appSelectId = useId();
  const searchId = useId();
  const groupErrorId = useId();
  const seq = useRef(0);

  const loadOrgs = useCallback(async (id: string) => {
    const mySeq = ++seq.current;
    setOrgs(null);
    setError(null);
    try {
      const body = await bffGet('Organize_GetAuthOrganizeList', { appid: id });
      if (seq.current !== mySeq) return;
      const nodes = parseAuthOrgNodes(body.data, body.count);
      if (!nodes) throw new Error('Dữ liệu cơ sở ủy quyền trả về không đúng định dạng');
      setOrgs(nodes);
      setChecked(new Set(nodes.filter((n) => n.checked).map((n) => n.id)));
    } catch (e) {
      if (seq.current !== mySeq) return;
      setError(e instanceof Error ? e.message : 'Không tải được danh sách cơ sở');
    }
  }, []);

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
  }, [loadOrgs]);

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

  async function runWrite(action: string, payload: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const message = await bffPost(action, payload);
      setNotice(message);
      await loadOrgs(appId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Thao tác thất bại');
    } finally {
      setBusy(false);
    }
  }

  function switchApp(id: string) {
    setAppId(id);
    setNotice(null);
    setGroupError(null);
    void loadOrgs(id);
  }

  function save() {
    const payload = buildUpdateAuthPayload(appId, [...checked]);
    if (!payload) {
      setGroupError(
        'Chưa chọn cơ sở nào. Hệ thống gốc không lưu danh sách rỗng — muốn thu hết quyền, dùng nút “Hủy tất cả”.',
      );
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
      <p data-testid="app-org-auth-error" role="alert" className="text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (!apps) return <p data-testid="app-org-auth-loading">Đang tải danh sách ứng dụng…</p>;
  if (apps.length === 0) {
    return (
      <p data-testid="app-org-auth-empty" className="text-sm text-slate-600">
        Chưa có ứng dụng hệ thống nào để ủy quyền cơ sở. Tạo ứng dụng ở mục quản trị bên dưới trước.
      </p>
    );
  }

  return (
    <section aria-label="Ủy quyền cơ sở cho ứng dụng" data-testid="app-org-auth">
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={appSelectId} className="flex min-w-64 grow flex-col gap-1 text-sm font-medium text-slate-800">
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
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)]"
          >
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.zt === '0' ? ' (đã tắt)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={searchId} className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm cơ sở (tên / mã)
          <input
            id={searchId}
            type="search"
            data-testid="app-org-auth-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: bệnh viện"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)]"
          />
        </label>
      </div>

      {error ? (
        <p data-testid="app-org-auth-error" role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p data-testid="app-org-auth-notice" role="status" className="mt-3 text-sm text-[var(--his-ocean-header)]">
          {notice}
        </p>
      ) : null}

      {!orgs && !error ? (
        <p data-testid="app-org-auth-orgs-loading" className="mt-3">
          Đang tải danh sách cơ sở…
        </p>
      ) : null}

      {orgs ? (
        <>
          <p className="mt-3 text-sm text-slate-600" data-testid="app-org-auth-count">
            Đã ủy quyền {checked.size} / {orgs.length} cơ sở
            {dirty ? (
              <span role="status" className="font-medium text-amber-800">
                {' '}
                — có thay đổi chưa lưu
              </span>
            ) : null}
          </p>
          {groupError ? (
            <p
              id={groupErrorId}
              role="alert"
              data-testid="app-org-auth-group-error"
              className="mt-2 text-sm font-medium text-red-700"
            >
              {groupError}
            </p>
          ) : null}
          {orgs.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">
              Chưa có cơ sở nào đang hoạt động để ủy quyền.
            </p>
          ) : (
            <ul
              role="group"
              aria-label="Danh sách cơ sở ủy quyền"
              aria-describedby={groupError ? groupErrorId : undefined}
              className="mt-2 max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200"
            >
              {filtered.map((org) => (
                <li key={org.id}>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-3 px-3 py-2 text-sm text-slate-900 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      data-testid={`app-org-auth-check-${org.id}`}
                      checked={checked.has(org.id)}
                      disabled={busy}
                      onChange={(e) => {
                        setGroupError(null);
                        setChecked((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(org.id);
                          else next.delete(org.id);
                          return next;
                        });
                      }}
                      className="h-5 w-5 shrink-0"
                    />
                    <span className="min-w-0">
                      {org.name}
                      {org.code ? (
                        <span className="ml-2 font-mono text-[13px] text-slate-500">{org.code}</span>
                      ) : null}
                    </span>
                  </label>
                </li>
              ))}
              {filtered.length === 0 ? (
                <li className="px-3 py-3 text-sm text-slate-600">
                  Không tìm thấy cơ sở nào khớp từ khóa.
                </li>
              ) : null}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="app-org-auth-save"
              disabled={busy || !dirty}
              onClick={save}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[var(--his-ocean-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--his-ocean-header)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Lưu ủy quyền
            </button>
            <button
              type="button"
              data-testid="app-org-auth-all"
              disabled={busy}
              onClick={() => setConfirmAction('all')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Ủy quyền tất cả
            </button>
            <button
              type="button"
              data-testid="app-org-auth-cancel-all"
              disabled={busy}
              onClick={() => setConfirmAction('cancel-all')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Hủy tất cả
            </button>
          </div>
          <p className="mt-2 text-sm text-slate-600">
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
                message: 'Ủy quyền cho tất cả cơ sở? Ứng dụng sẽ truy cập được mọi cơ sở đang hoạt động.',
                confirmLabel: 'Ủy quyền tất cả',
              }
            : confirmAction === 'cancel-all'
              ? {
                  title: 'Hủy tất cả ủy quyền',
                  message:
                    'Hủy tất cả ủy quyền cơ sở của ứng dụng này? Ứng dụng sẽ không còn truy cập được cơ sở nào.',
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
