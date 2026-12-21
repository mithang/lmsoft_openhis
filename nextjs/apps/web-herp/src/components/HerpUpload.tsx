'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useRef, useState } from 'react';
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
  // dot-1916: identity lần tải — ô chọn file không disabled khi
  // đang tải, đổi file lúc chờ/sau khi xong thì path/lỗi của file
  // cũ không được hiện cạnh file mới (người dùng dán nhầm path).
  const uploadSeq = useRef(0);
  // dot-1947: busy state khóa nút chưa đủ chống bấm đúp xếp hàng
  // trước khi render — hai submit cùng file đều POST tải lên
  // (seq chỉ bỏ hiển thị lần cũ, máy chủ vẫn nhận hai lần); ref
  // claim đồng bộ chặn lần thứ hai, đổi file thì mở lại như cũ.
  const uploadBusyRef = useRef(false);

  async function submit() {
    if (uploadBusyRef.current) return;
    if (!file) {
      setError('Vui lòng chọn tập tin để tải lên.');
      return;
    }
    const seq = ++uploadSeq.current;
    const submittedFile = file;
    uploadBusyRef.current = true;
    setBusy(true);
    setError(null);
    setPath(null);
    try {
      const form = new FormData();
      form.append('kind', kind);
      form.append('file', submittedFile);
      const res = await fetch('/api/herp/upload', { method: 'POST', body: form });
      const json = (await res.json().catch(() => null)) as {
        ok: boolean;
        error?: string;
        data?: { path: string };
      } | null;
      if (json?.ok !== true || !json.data?.path) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : 'Tải tập tin thất bại');
      if (seq !== uploadSeq.current) return;
      setPath(json.data.path);
    } catch (e) {
      if (seq !== uploadSeq.current) return;
      setError(friendlyErrorMessage(e, 'Tải tập tin thất bại'));
    } finally {
      // Lần tải cũ về muộn không tắt busy của lần tải file mới.
      if (seq === uploadSeq.current) uploadBusyRef.current = false;
      if (seq === uploadSeq.current) setBusy(false);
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
          onChange={(e) => {
            // Đổi/xóa file là identity mới: vô hiệu lần tải đang
            // chờ, xóa path/lỗi file cũ, mở lại nút cho file mới.
            uploadSeq.current += 1;
            uploadBusyRef.current = false;
            setFile(e.target.files?.[0] ?? null);
            setPath(null);
            setError(null);
            setBusy(false);
          }}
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
