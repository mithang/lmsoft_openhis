'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { menuTargetLabel, type MenuSyncRow } from '@/lib/menu-admin';
import type { RegApp } from '@/lib/reg-apps';
import { btnCls, inputCls, labelCls, ssoAdmin } from '@/lib/sso-admin-client';

interface SyncResponse {
  ok: boolean;
  data?: MenuSyncRow[];
  total?: number;
  totalApp?: number;
  syncCount?: number;
  nonsyncCount?: number;
  error?: string;
  detail?: string;
}

/**
 * dot-2107 (partial-fix62): syncCount/nonsyncCount/totalApp trần còn
 * sót mẫu dot-2104..2106 — Infinity/âm/lẻ/chuỗi/1e21 hiện thẳng,
 * dòng null/name object crash render, isSync chuỗi truthy thành
 * "Đã đồng bộ" giả. BFF: sync+nonsync=totalApp=joined.length, rows
 * là joined hoặc tập con đã đồng bộ nên chỉ tin bộ ba đếm
 * safe-integer nhất quán với dòng thật; hỏng/mâu thuẫn lùi đếm từ
 * dòng object thật (id/name chuỗi, isSync chỉ true thật).
 */
export function menuSyncState(
  data: unknown,
  syncCount: unknown,
  nonsyncCount: unknown,
  totalApp: unknown,
): { rows: MenuSyncRow[]; syncCount: number; nonsyncCount: number; totalApp: number } {
  const rows = Array.isArray(data)
    ? data
        .filter(
          (r): r is MenuSyncRow =>
            !!r &&
            typeof r === 'object' &&
            !Array.isArray(r) &&
            typeof (r as MenuSyncRow).id === 'string' &&
            (r as MenuSyncRow).id.trim() !== '' &&
            typeof (r as MenuSyncRow).name === 'string',
        )
        .map((r) => ({ ...r, isSync: r.isSync === true }))
    : [];
  const rowSync = rows.filter((r) => r.isSync).length;
  const rowNonsync = rows.length - rowSync;
  const safeInt = (v: unknown): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null;
  const sync = safeInt(syncCount);
  const nonsync = safeInt(nonsyncCount);
  const total = safeInt(totalApp);
  if (
    sync !== null &&
    nonsync !== null &&
    total !== null &&
    sync + nonsync === total &&
    total >= rows.length &&
    sync >= rowSync &&
    nonsync >= rowNonsync
  ) {
    return { rows, syncCount: sync, nonsyncCount: nonsync, totalApp: total };
  }
  return { rows, syncCount: rowSync, nonsyncCount: rowNonsync, totalApp: rows.length };
}

/** dot-2107: options menu cha rác (không mảng/dòng null/id object)
 * từng crash parents.map/key; chỉ giữ id/text chuỗi, id không rỗng. */
export function menuParentOptions(
  raw: unknown,
): Array<{ id: string; text: string }> {
  return Array.isArray(raw)
    ? raw.filter(
        (o): o is { id: string; text: string } =>
          !!o &&
          typeof o === 'object' &&
          !Array.isArray(o) &&
          typeof (o as { id?: unknown }).id === 'string' &&
          ((o as { id: string }).id as string).trim() !== '' &&
          typeof (o as { text?: unknown }).text === 'string',
      )
    : [];
}

/**
 * Lưới đồng bộ menu theo app — chọn app (mặc định CIS) + lọc ShowSync.
 * Gọi BFF `/api/quan-tri/menu-dong-bo` mỗi khi đổi app/lọc; dữ liệu ban đầu
 * do server truyền vào (không fetch lại lúc mount).
 */
export function MenuSyncClient({
  apps,
  initialAppId,
  initialRows,
  initialSyncCount,
  initialNonsyncCount,
}: {
  apps: RegApp[];
  initialAppId: string;
  initialRows: MenuSyncRow[];
  initialSyncCount: number;
  initialNonsyncCount: number;
}) {
  const [appId, setAppId] = useState(initialAppId);
  const [showSync, setShowSync] = useState(false);
  const [rows, setRows] = useState<MenuSyncRow[]>(initialRows);
  const [syncCount, setSyncCount] = useState(initialSyncCount);
  const [nonsyncCount, setNonsyncCount] = useState(initialNonsyncCount);
  const [totalApp, setTotalApp] = useState(initialRows.length);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // dot-142: ghi đồng bộ SubmitMenuSync — chọn dòng chưa đồng bộ + menu cha đích.
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [parentMenu, setParentMenu] = useState('');
  const [parentMenuId, setParentMenuId] = useState('');
  const [parents, setParents] = useState<Array<{ id: string; text: string }>>([]);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    ssoAdmin<Array<{ id: string; text: string }>>('GetMenuTreeSelectJson', { justTop: true })
      .then((raw) => setParents(menuParentOptions(raw)))
      .catch(() => setParents([]));
  }, []);

  async function submitSync() {
    setSyncing(true); setSyncMsg(null); setError(null);
    try {
      const list = rows.filter((r) => selected.has(r.id)).map((r) => ({
        Id: r.id, Name: r.name, Icon: r.icon ?? null, zt: r.zt ?? '1',
        UrlAddress: r.urlAddress ?? null, px: r.px ?? null,
        Description: r.description ?? null, ParentId: r.parentId ?? null,
        OrganizeId: r.organizeId ?? null, Code: r.code ?? null, Target: r.target ?? null,
      }));
      await ssoAdmin('SubmitMenuSync', {
        list, parentMenu: parentMenu || null,
        parentMenuId: parentMenuId || null, fromAppId: appId,
      });
      setSyncMsg(`Đã đồng bộ ${list.length} menu từ ${appId}`);
      setSelected(new Set());
      await load(appId, showSync);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Đồng bộ menu thất bại'));
    } finally { setSyncing(false); }
  }

  const load = useCallback(async (nextApp: string, nextShowSync: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/quan-tri/menu-dong-bo?appId=${encodeURIComponent(nextApp)}&showSync=${nextShowSync}`,
      );
      const json = (await res.json()) as SyncResponse;
      if (!res.ok || json.ok !== true || !Array.isArray(json.data)) {
        // dot-2107: error ''/trắng/object qua ?? chặn fallback/hiện thô.
        throw new Error(
          typeof json.error === 'string' && json.error.trim()
            ? json.error.trim()
            : `Lỗi ${res.status}`,
        );
      }
      const syncState = menuSyncState(json.data, json.syncCount, json.nonsyncCount, json.totalApp);
      setRows(syncState.rows);
      setSyncCount(syncState.syncCount);
      setNonsyncCount(syncState.nonsyncCount);
      setTotalApp(syncState.totalApp);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được lưới đồng bộ menu'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (appId === initialAppId && !showSync) return;
    void load(appId, showSync);
  }, [appId, showSync, initialAppId, load]);

  const selectedApp = apps.find((a) => a.appId === appId);

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 grow flex-col gap-1 text-sm font-medium text-slate-800">
          Ứng dụng (chọn trong danh sách đã đăng ký)
          <select
            data-testid="sync-app-select"
            value={appId}
            onChange={(e) => setAppId(e.target.value)}
            className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          >
            {apps.map((a) => (
              <option key={a.appId} value={a.appId}>
                {a.appName ? `${a.appName} (${a.appId})` : a.appId}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800">
          <input
            type="checkbox"
            data-testid="sync-show-sync"
            checked={showSync}
            onChange={(e) => setShowSync(e.target.checked)}
          />
          Chỉ hiện menu đã đồng bộ
        </label>
      </div>
      <p className="mt-2 text-sm text-slate-600" data-testid="sync-count">
        {loading
          ? 'Đang tải…'
          : error
            ? `Lỗi: ${error}`
            : `Ứng dụng ${selectedApp?.appName ?? appId} (${appId}): ${totalApp} menu, đã đồng bộ ${syncCount}, chưa đồng bộ ${nonsyncCount} — đang xem ${rows.length} dòng${showSync ? ' (chỉ đã đồng bộ)' : ' (mặc định SSO: hiện đủ)'}`}
      </p>
      <div className="mt-2" data-testid="sync-table">
        <AppTable
          caption="Lưới đồng bộ menu theo ứng dụng"
          columns={[
            {
              key: 'pick', header: 'Chọn',
              render: (r) => (
                <input type="checkbox" className="h-5 w-5" data-testid={`sync-pick-${r.id}`}
                  checked={selected.has(r.id)}
                  onChange={(e) => {
                    const s = new Set(selected);
                    if (e.target.checked) s.add(r.id); else s.delete(r.id);
                    setSelected(s);
                  }} aria-label={`Chọn menu ${r.name}`} />
              ),
            },
            { key: 'name', header: 'Tên menu', render: (r) => r.name },
            { key: 'url', header: 'Đường dẫn', render: (r) => r.urlAddress ?? '—' },
            { key: 'target', header: 'Cách mở', render: (r) => menuTargetLabel(r.target) },
            {
              key: 'isSync',
              header: '(đã đồng bộ)',
              render: (r) => (r.isSync ? 'Đã đồng bộ' : 'Chưa đồng bộ'),
            },
          ]}
          rows={rows}
          getRowKey={(r) => r.id}
          emptyTitle={showSync ? 'Không có menu nào đã đồng bộ' : 'Không có menu'}
          emptyDescription={
            showSync
              ? 'Với ứng dụng này chưa có menu nào đồng bộ sang lưới theo vai trò — bỏ lọc để xem đủ.'
              : 'Ứng dụng này không có menu nào.'
          }
        />
      </div>
      <section aria-label="Ghi đồng bộ menu" className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4" data-testid="sync-write">
        <h2 className="text-lg font-semibold text-slate-900">Đồng bộ menu đã chọn ({selected.size})</h2>
        {syncMsg ? <p className="mt-2 rounded-md border border-teal-300 bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="sync-msg">{syncMsg}</p> : null}
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelCls}>Menu cha đích có sẵn
            <select data-testid="sync-parent-id" className={inputCls} value={parentMenuId} onChange={(e) => setParentMenuId(e.target.value)}>
              <option value="">— Chưa chọn —</option>
              {parents.map((p) => <option key={p.id} value={p.id}>{p.text}</option>)}
            </select>
          </label>
          <label className={labelCls}>Hoặc tạo menu cha mới
            <input data-testid="sync-parent-name" className={inputCls} value={parentMenu} onChange={(e) => setParentMenu(e.target.value)} placeholder="Tên menu cha tùy chỉnh" />
          </label>
        </div>
        <button type="button" className={`${btnCls} mt-4`} disabled={syncing || selected.size === 0}
          data-testid="sync-submit" onClick={() => void submitSync()}>
          Đồng bộ menu đã chọn
        </button>
      </section>
    </div>
  );
}
