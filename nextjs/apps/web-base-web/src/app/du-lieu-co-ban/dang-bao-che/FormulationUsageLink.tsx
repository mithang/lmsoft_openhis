'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useMemo, useState } from 'react';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { splitLinkedUsageCodes, type CatalogRow } from '@/lib/drug-dictionary';

/**
 * dot-113 #125 — tab "Liên hệ cách dùng" (SysMedicineFormulation/CorrelationUsage, bản chỉ-đọc).
 * Cùng dữ liệu liên hệ với bảng dạng bào chế: response GetDrugFormulationUsageList
 * chỉ có jxCode/yfCode/zt — chọn một dạng bào chế (jxCode) để xem các mã cách dùng
 * liên hệ của nó (đúng trường yfCode trong response, tách chuỗi ngăn bởi dấu phẩy).
 * Không suy thêm quan hệ, không ghi liên hệ mới (thao tác liên hệ là ghi, chờ quyết #1).
 */
export function FormulationUsageLink() {
  const [rows, setRows] = useState<CatalogRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [jxCode, setJxCode] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/drug-formulations', { credentials: 'same-origin' })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
        if (!r.ok || !body?.ok) {
          throw new Error(
            body?.error ??
              (r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`),
          );
        }
        if (!Array.isArray(body.data)) throw new Error('BFF trả dữ liệu không phải danh sách.');
        if (!cancelled) {
          const list = body.data as CatalogRow[];
          setRows(list);
          if (list.length > 0) setJxCode(String(list[0]['jxCode'] ?? ''));
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const linkedCodes = useMemo(() => {
    if (!rows || !jxCode) return [];
    const row = rows.find((r) => String(r['jxCode'] ?? '') === jxCode);
    if (!row) return [];
    return splitLinkedUsageCodes(typeof row['yfCode'] === 'string' ? row['yfCode'] : null);
  }, [rows, jxCode]);

  // Mã dạng bào chế riêng biệt, sắp theo số — dữ liệu thật có mã 34 trùng 2 dòng giống hệt nhau.
  const jxCodes = useMemo(() => {
    if (!rows) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const r of rows) {
      const c = String(r['jxCode'] ?? '');
      if (!c || seen.has(c)) continue;
      seen.add(c);
      out.push(c);
    }
    return out.sort((a, b) => Number(a) - Number(b));
  }, [rows]);

  if (loadError) {
    return (
      <div data-testid="lien-he-error">
        <ErrorState title="Không tải được liên hệ dạng bào chế – cách dùng" description={loadError} />
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid="lien-he-loading">
        <LoadingState label="Đang tải liên hệ…" />
      </div>
    );
  }
  if (rows.length === 0) {
    return <p data-testid="lien-he-empty">Chưa có dữ liệu liên hệ dạng bào chế – cách dùng.</p>;
  }

  return (
    <div>
      <p className="text-sm text-slate-600">
        Chọn một dạng bào chế để xem các mã cách dùng liên hệ của nó — đúng trường <code>yfCode</code> trong
        response (danh sách mã ngăn bởi dấu phẩy). Liên hệ cách dùng mới ghi ở mục quản trị dạng bào chế bên dưới.
      </p>
      <label className="mt-3 flex max-w-sm flex-col gap-1 text-sm font-medium text-slate-800">
        Mã dạng bào chế
        <select
          data-testid="lien-he-jxcode"
          value={jxCode}
          onChange={(e) => setJxCode(e.target.value)}
          className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
        >
          {jxCodes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-3 text-sm text-slate-600" data-testid="lien-he-count">
        Dạng bào chế {jxCode} liên hệ {linkedCodes.length} mã cách dùng.
      </p>
      {linkedCodes.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2" data-testid="lien-he-codes">
          {linkedCodes.map((c) => (
            <li key={c} className="rounded-md border border-slate-300 bg-slate-50 px-2 py-1 font-mono text-[13px]">
              {c}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-600" data-testid="lien-he-codes-empty">
          Dạng bào chế này chưa liên hệ mã cách dùng nào.
        </p>
      )}
      <p className="mt-4 text-sm text-slate-600">
        Nguồn: BaseAPI POST api/system/GetDrugFormulationUsageList (AllowAnonymous) qua BFF GET
        /api/drug-formulations.
      </p>
    </div>
  );
}
