'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import type { MenuSyncRow } from '@/lib/menu-admin';
import type { RegApp } from '@/lib/reg-apps';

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

  const load = useCallback(async (nextApp: string, nextShowSync: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/quan-tri/menu-dong-bo?appId=${encodeURIComponent(nextApp)}&showSync=${nextShowSync}`,
      );
      const json = (await res.json()) as SyncResponse;
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error ?? `Lỗi ${res.status}`);
      }
      setRows(json.data);
      setSyncCount(json.syncCount ?? 0);
      setNonsyncCount(json.nonsyncCount ?? 0);
      setTotalApp(json.totalApp ?? json.data.length);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được lưới đồng bộ menu');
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
          Chỉ hiện menu đã đồng bộ (ShowSync)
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
            { key: 'name', header: 'Tên menu', render: (r) => r.name },
            { key: 'url', header: 'Đường dẫn', render: (r) => r.urlAddress ?? '—' },
            { key: 'target', header: 'Target', render: (r) => r.target ?? '—' },
            {
              key: 'isSync',
              header: 'IsSync (đã đồng bộ)',
              render: (r) => (r.isSync ? 'Đã đồng bộ' : 'Chưa đồng bộ'),
            },
          ]}
          rows={rows}
          getRowKey={(r) => r.id}
          emptyTitle={showSync ? 'Không có menu nào đã đồng bộ' : 'Không có menu'}
          emptyDescription={
            showSync
              ? 'Với app này chưa có menu nào đồng bộ sang lưới theo vai trò (IsSync=false toàn bộ) — bỏ lọc để xem đủ.'
              : 'Ứng dụng này không có menu nào.'
          }
        />
      </div>
    </div>
  );
}
