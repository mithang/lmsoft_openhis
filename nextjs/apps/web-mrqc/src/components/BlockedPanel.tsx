import type { ReactNode } from 'react';
import { AppAlert } from '@his-next/ui-web';
import { blockKindExplainer, blockKindLabel, type BlockKind } from '@/lib/blocked';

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
  // MRQC r52 S3: title rỗng/toàn khoảng trắng cho landmark không
  // tên + dòng tiêu đề trống — nhãn thay thế có dấu như fallback
  // endpoint vòng 35, title có chữ giữ nguyên văn.
  const displayTitle = title.trim() ? title : 'Chức năng chưa khả dụng';
  return (
    <section aria-label={displayTitle} data-testid="blocked-panel" data-block-kind={kind} className="no-print mt-4 min-w-0 max-w-full">
      <AppAlert tone="danger" title={displayTitle}>
        <p className="min-w-0 break-words [overflow-wrap:anywhere]">{blockKindLabel(kind)}</p>
        <p className="mt-2 min-w-0 break-words [overflow-wrap:anywhere]">{blockKindExplainer(kind)}</p>
        <dl className="mt-3 min-w-0 text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Nguồn dữ liệu gốc:</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere]">{endpoint.trim() ? endpoint : 'Chưa có nguồn dữ liệu gốc'}</dd>
          </div>
          {unlock?.trim() ? (
            <div className="mt-1 flex flex-wrap gap-1">
              <dt className="font-semibold">Mở khóa bằng:</dt>
              <dd className="min-w-0 break-words [overflow-wrap:anywhere]">{unlock}</dd>
            </div>
          ) : null}
        </dl>
      </AppAlert>
      {children}
    </section>
  );
}
