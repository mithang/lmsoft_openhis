'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

/**
 * Nút "Xuất" bảng trang đầu bệnh án (CSV).
 *
 * HARD-BAN: không bao giờ gọi action .NET gốc `MedicalRecordExportQuery` —
 * action đó ghi file CSV xuống đĩa máy chủ mỗi lần gọi. Nút này chỉ gọi BFF
 * /api/records/export (trả 451 HARD-BAN, không gọi .NET, không ghi file) để
 * người dùng thấy rõ vì sao chưa xuất được, thay vì nút chết.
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
      setResult({ error: 'Không kết nối được máy chủ BFF, vui lòng thử lại' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <AppButton type="button" loading={loading} onClick={onClick}>
        Xuất bảng trang đầu bệnh án (CSV)
      </AppButton>
      {result ? (
        <div data-testid="export-result">
          <BlockedPanel
            kind="HARD-BAN"
            title="Chưa xuất được bảng trang đầu bệnh án"
            endpoint={result.endpoint ?? 'MRHomePage/MainRecord/MedicalRecordExportQuery — GHI FILE CSV XUỐNG ĐĨA MÁY CHỦ'}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{result.detail ?? result.error}</p>
          </BlockedPanel>
        </div>
      ) : null}
    </div>
  );
}
