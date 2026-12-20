'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useState } from 'react';
import { groupMenuByWorkspace, normalizeMenuNode, orgStatusLabel, type MenuNode } from '@/lib/menu';
import { displayText, errorText, safeCount } from '@/lib/text-normalize';

/**
 * Mục menu thật trên sidebar (dot-54, #59 — phần admin).
 * - Nguồn dữ liệu DUY NHẤT là BFF `GET /api/menu` (BaseAPI
 *   `GetMenuListbyAppId`, JWT theo user thật, chỉ giữ ở server). Không có
 *   menu tĩnh nào khác trong khối này; menu tĩnh phía trên giữ nguyên.
 * - Tên mục giữ nguyên dữ liệu gốc (chưa có dấu), chỉ hiển thị `urlAddress`
 *   gốc của .NET làm ghi chú nhỏ — KHÔNG biến thành link Next.js (đường
 *   .NET không phải route của portal này).
 * - Ghi chú admin + trạng thái tổ chức hiển thị RÕ trong khối (xem dưới).
 */
interface MenuPayload {
  nodes: unknown[];
  total: number;
  appId: string;
  organizeId: string | null;
  organizeName?: string | null;
}

export function RealMenu() {
  const [payload, setPayload] = useState<MenuPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/menu', { credentials: 'same-origin' });
        const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: MenuPayload; detail?: string; error?: string } | null;
        if (!res.ok || json?.ok !== true || !json.data || !Array.isArray(json.data.nodes)) {
          throw new Error(errorText(`HTTP ${res.status}`, json?.detail, json?.error));
        }
        if (!cancelled) {
          // dot-1619: total âm/thập phân/nhỏ hơn số node hiện thô;
          // nodes không phải mảng từng vỡ cả sidebar menu.
          setPayload({
            ...json.data,
            total: safeCount(json.data.total, json.data.nodes.length),
          });
        }
      } catch (e) {
        if (!cancelled) setError(friendlyErrorMessage(e, 'Lỗi tải menu'));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section data-testid="real-menu" aria-label="Menu hệ thống" className="min-w-0 px-2 py-3">
      <h2 className="px-2 text-sm font-bold text-teal-800">Menu hệ thống</h2>
      {payload ? (
        <>
          <p data-testid="real-menu-count" className="mt-1 px-2 text-xs text-slate-600">
            Tổng {payload.total} mục · tên mục giữ nguyên dữ liệu gốc (chưa có dấu)
          </p>
          <p data-testid="org-status" className="mt-2 break-words rounded-md bg-slate-100 px-2 py-2 text-xs text-slate-700">
            Tổ chức hiện tại:{' '}
            <span title={payload.organizeId ?? undefined}>
              {orgStatusLabel(payload.organizeName, payload.organizeId)}
            </span>{' '}
            — mẫu chỉ có
            1 tổ chức (không có tổ chức con), nên không hiển thị bộ chọn tổ chức giả.
          </p>
          <p data-testid="admin-menu-note" className="mt-2 break-words rounded-md bg-amber-50 px-2 py-2 text-xs text-amber-900">
            Chỉ dành cho quản trị viên bệnh viện: menu này gồm toàn bộ chức năng đang dùng, chưa lọc theo vai trò.
            Người dùng thường vẫn dùng menu cố định phía trên.
          </p>
          <RealMenuTree nodes={payload.nodes} />
        </>
      ) : error ? (
        <p data-testid="real-menu-error" className="mt-1 break-words px-2 text-xs text-red-800">
          Chưa tải được menu hệ thống: {error}
        </p>
      ) : (
        <p className="mt-1 px-2 text-xs text-slate-500">Đang tải menu hệ thống…</p>
      )}
    </section>
  );
}

function RealMenuTree({ nodes }: { nodes: unknown[] }) {
  let parsed: MenuNode[];
  try {
    parsed = nodes.map(normalizeMenuNode);
  } catch {
    return <p className="mt-2 px-2 text-xs text-red-800">Dữ liệu menu trả về không đúng định dạng.</p>;
  }
  const { groups, orphans } = groupMenuByWorkspace(parsed);
  return (
    <div className="mt-2">
      {groups.map((g, gi) => (
        <div key={`${g.workspace}-${gi}`} data-testid="real-menu-group" className="mt-3 min-w-0">
          <h3 className="break-words px-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            {g.workspace} ({g.roots.reduce((n, r) => n + 1 + r.children.length, 0)})
          </h3>
          <ul className="mt-1 min-w-0">
            {g.roots.map((r, ri) => (
              <li key={`${r.node.id.trim() || 'root'}-${ri}`} className="min-w-0 px-2 py-1">
                <p data-testid="real-menu-item" className="break-words text-sm font-semibold text-slate-800">
                  {displayText(r.node.name)}
                </p>
                {r.children.length > 0 ? (
                  <ul className="ml-3 mt-1 min-w-0 border-l border-slate-200 pl-2">
                    {r.children.map((c, ci) => (
                      <li key={`${c.id.trim() || 'child'}-${ci}`} data-testid="real-menu-item" className="min-w-0 py-1">
                        <p className="break-words text-sm text-slate-800">{displayText(c.name)}</p>
                        {(c.urlAddress ?? '').trim() ? (
                          <p className="break-words text-xs text-slate-500">{(c.urlAddress ?? '').trim()}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {orphans.length > 0 ? (
        <div data-testid="real-menu-group" className="mt-3 min-w-0">
          <h3 className="break-words px-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            Mục chưa xếp nhóm — thiếu nhóm cha trong dữ liệu trả về ({orphans.length})
          </h3>
          <ul className="mt-1 min-w-0">
            {orphans.map((o, oi) => (
              <li key={`${o.id.trim() || 'orphan'}-${oi}`} data-testid="real-menu-item" className="min-w-0 px-2 py-1">
                <p className="break-words text-sm text-slate-800">{displayText(o.name)}</p>
                {(o.urlAddress ?? '').trim() ? <p className="break-words text-xs text-slate-500">{(o.urlAddress ?? '').trim()}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
