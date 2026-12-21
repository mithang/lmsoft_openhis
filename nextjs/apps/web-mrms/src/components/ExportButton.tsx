'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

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
  const [result, setResult] = useState<{ error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);

  async function onClick() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/records/export', { method: 'POST' });
      const json = (await res.json()) as { error?: string; detail?: string; endpoint?: string; unlock?: string };
      setResult(json);
    } catch {
      setResult({ error: 'Không kết nối được máy chủ, vui lòng thử lại' });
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
            endpoint={result.endpoint ?? 'Xuất bảng trang đầu bệnh án — ghi tệp CSV xuống đĩa máy chủ'}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{typeof result.detail === 'string' && result.detail.trim() ? result.detail.trim() : (typeof result.error === 'string' && result.error.trim() ? result.error.trim() : '')}</p>
          </BlockedPanel>
        </div>
      ) : null}
    </div>
  );
}
