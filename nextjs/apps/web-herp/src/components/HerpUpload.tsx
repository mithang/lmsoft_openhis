'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';

/**
 * dot-164: tải file thật qua BFF /api/herp/upload → Herp.API multipart
 * bọc app gốc (LicLicenceApp.UploadFile / ProductApp.UploadImag).
 * Hiện đường dẫn máy chủ trả về để dán vào trường fileUrl/imageUrl.
 */
export function HerpUpload({
  kind,
  title,
  accept,
  hint,
}: {
  kind: 'licence' | 'product';
  title: string;
  accept: string;
  hint: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [path, setPath] = useState<string | null>(null);

  async function submit() {
    if (!file) {
      setError('Vui lòng chọn tập tin để tải lên.');
      return;
    }
    setBusy(true);
    setError(null);
    setPath(null);
    try {
      const form = new FormData();
      form.append('kind', kind);
      form.append('file', file);
      const res = await fetch('/api/herp/upload', { method: 'POST', body: form });
      const json = (await res.json().catch(() => null)) as {
        ok: boolean;
        error?: string;
        data?: { path: string };
      } | null;
      if (!json?.ok || !json.data?.path) throw new Error(json?.error || 'Tải tập tin thất bại');
      setPath(json.data.path);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Tải tập tin thất bại'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-4 rounded-md border border-slate-200 bg-white p-4">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">{hint}</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="file"
          accept={accept}
          aria-label={title}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="min-h-[44px] text-sm text-slate-800"
        />
        <AppButton type="button" disabled={busy} onClick={() => void submit()}>
          {busy ? 'Đang tải…' : 'Tải lên'}
        </AppButton>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {path && (
        <p className="mt-3 rounded-md border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
          Đã tải lên: <span className="font-mono break-all">{path}</span>
        </p>
      )}
    </section>
  );
}
