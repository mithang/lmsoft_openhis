'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import type { BlockKind } from '@/lib/blocked';

/**
 * Form hành động bị chặn: các trường nhập có thật (đúng tên field gốc .NET),
 * nhưng submit KHÔNG ghi dữ liệu giả — chỉ hiển thị trạng thái chặn thật.
 * Dùng cho: tìm phiếu nhập/xuất kho, tìm đơn thuốc chờ phát, tìm tồn kho, lưu yêu cầu lĩnh thuốc, lưu danh mục dược.
 */
export function BlockedActionForm({
  fields,
  submitLabel,
  kind,
  endpoint,
  unlock,
  hint,
}: {
  fields: { name: string; label: string; type?: string; placeholder?: string }[];
  submitLabel: string;
  kind: BlockKind;
  endpoint: string;
  unlock?: string;
  hint?: string;
}) {
  const [submitted, setSubmitted] = useState(false);
  return (
    <div className="mt-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
        className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
      >
        {hint ? <p className="text-sm text-slate-600">{hint}</p> : null}
        {fields.map((f, fi) => (
          <label key={`${f.name}-${fi}`} className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            {f.label}
            <input
              name={f.name}
              aria-label={f.label}
              type={f.type ?? 'text'}
              placeholder={f.placeholder ?? ''}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        ))}
        <div>
          <AppButton type="submit">{submitLabel}</AppButton>
        </div>
      </form>
      {submitted ? (
        <div data-testid="blocked-action-result">
          <BlockedPanel kind={kind} title="Không thực hiện được — dữ liệu chưa kết nối" endpoint={endpoint} unlock={unlock}>
            <p className="mt-2 text-sm text-slate-600">
              Yêu cầu của bạn đã được ghi nhận ở giao diện nhưng <strong>không gửi đi đâu cả</strong> — hệ thống
              không tự ghi dữ liệu giả hay đổi trạng thái giả khi hệ thống gốc chưa kết nối được.
            </p>
          </BlockedPanel>
        </div>
      ) : null}
    </div>
  );
}
