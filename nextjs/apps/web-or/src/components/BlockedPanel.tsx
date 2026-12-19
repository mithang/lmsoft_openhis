import type { ReactNode } from 'react';
import { AppAlert } from '@his-next/ui-web';
import { blockKindExplainer, blockKindLabel, type BlockKind } from '@/lib/blocked';
import { isEmptyCellValue } from '@/lib/or-lookup';

/**
 * Panel trạng thái chặn — alert cố định, KHÔNG phải toast dismiss được
 * (chuẩn an toàn lâm sàng §10.1). Dùng cho mọi trang shell chưa có dữ liệu thật.
 */
export function BlockedPanel({
  kind,
  title,
  endpoint,
  unlock,
  children,
}: {
  kind: BlockKind;
  title: string;
  endpoint: string;
  unlock?: string;
  children?: ReactNode;
}) {
  return (
    <section aria-label={title} data-testid="blocked-panel" data-block-kind={kind} className="no-print mt-4">
      <AppAlert tone="danger" title={title}>
        <p>{blockKindLabel(kind)}</p>
        <p className="mt-2">{blockKindExplainer(kind)}</p>
        <dl className="mt-3 text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Nguồn dữ liệu gốc:</dt>
            <dd className="min-w-0 break-words">{endpoint}</dd>
          </div>
          {!isEmptyCellValue(unlock) ? (
            <div className="mt-1 flex flex-wrap gap-1">
              <dt className="font-semibold">Mở khóa bằng:</dt>
              <dd className="min-w-0 break-words">{unlock}</dd>
            </div>
          ) : null}
        </dl>
      </AppAlert>
      {children}
    </section>
  );
}
