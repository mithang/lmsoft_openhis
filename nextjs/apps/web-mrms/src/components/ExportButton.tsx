'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

export interface ExportBlockedResult {
  error?: string;
  detail?: string;
  endpoint: string;
  unlock?: string;
}

/** Fallback endpoint gốc khi BFF không trả endpoint dùng được. */
export const EXPORT_ENDPOINT_FALLBACK =
  'Xuất bảng trang đầu bệnh án — ghi tệp CSV xuống đĩa máy chủ';

/**
 * dot-2128 (partial-fix82): endpoint/unlock còn `??`/trần — BFF POST
 * /api/records/export trả endpoint/unlock là chuỗi (`blocked?.endpoint
 * ?? ''` nên có thể rỗng), detail/error cũng chuỗi; `??` không chặn
 * chuỗi rỗng/trắng (panel hiện endpoint trống) và object/mảng/số/bool
 * lọt thẳng vào JSX BlockedPanel (crash render hoặc hiện giá trị giả),
 * trong khi detail/error đã guard typeof+trim từ dot-2109. Chỉ chuỗi
 * không trắng mới là endpoint/unlock/detail/error thật, còn lại
 * endpoint lùi fallback gốc, unlock/detail/error bỏ như thiếu.
 * Payload không phải object cũng về panel chặn với fallback — không
 * im lặng mất phản hồi sau khi bấm, không bịa detail/error.
 */
export function exportBlockedResult(raw: unknown): ExportBlockedResult {
  const src =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const text = (v: unknown): string | undefined =>
    typeof v === 'string' && v.trim() ? v.trim() : undefined;
  return {
    error: typeof src.error === 'string' && src.error.trim() ? src.error.trim() : undefined,
    detail: typeof src.detail === 'string' && src.detail.trim() ? src.detail.trim() : undefined,
    endpoint: text(src.endpoint) ?? EXPORT_ENDPOINT_FALLBACK,
    unlock: text(src.unlock),
  };
}

/**
 * Xuất trang đầu bệnh án (CSV).
 *
 * dot-2007 (verify28): nút tải CSV danh sách trang đầu từ dữ liệu lưới
 * thật qua GET /api/records/export (tối đa 500 dòng đầu, không ghi đĩa
 * máy chủ). Xuất gốc `MedicalRecordExportQuery` vẫn HARD-BAN — ghi file
 * CSV xuống đĩa máy chủ mỗi lần gọi — nút phụ POST để người dùng thấy rõ
 * vì sao mẫu xuất gốc chưa hỗ trợ, thay vì nút chết.
 */
export function ExportButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExportBlockedResult | null>(null);

  async function onClick() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/records/export', { method: 'POST' });
      setResult(exportBlockedResult(await res.json()));
    } catch {
      setResult({ error: 'Không kết nối được máy chủ, vui lòng thử lại', endpoint: EXPORT_ENDPOINT_FALLBACK });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <a
        href="/api/records/export"
        download="trang-dau-benh-an.csv"
        className="inline-flex items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
      >
        Tải CSV danh sách trang đầu bệnh án (tối đa 500 dòng đầu)
      </a>
      <AppButton type="button" loading={loading} onClick={onClick}>
        Xuất bảng gốc trang đầu bệnh án
      </AppButton>
      {result ? (
        <div data-testid="export-result">
          <BlockedPanel
            kind="HARD-BAN"
            title="Chưa hỗ trợ xuất bảng gốc trang đầu bệnh án"
            endpoint={result.endpoint}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{result.detail ? result.detail : result.error ? result.error : ''}</p>
          </BlockedPanel>
        </div>
      ) : null}
    </div>
  );
}
