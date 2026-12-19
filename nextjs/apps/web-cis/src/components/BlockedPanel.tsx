import type { ReactNode } from 'react';
import { AppAlert } from '@his-next/ui-web';
import { blockKindExplainer, blockKindLabel, type BlockKind } from '@/lib/blocked';
import { firstNonBlank } from '@/lib/text-normalize';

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
  // dot-1619: endpoint/unlock/title chỉ-khoảng-trắng hiện '—'/ẩn dòng
  // thay ô trắng; đệm trim.
  const cleanTitle = firstNonBlank(title) || 'Chưa tải được dữ liệu';
  const cleanEndpoint = firstNonBlank(endpoint) || '—';
  const cleanUnlock = firstNonBlank(unlock);
  return (
    <section aria-label={cleanTitle} data-testid="blocked-panel" data-block-kind={kind} className="no-print mt-4">
      <AppAlert tone="danger" title={cleanTitle}>
        <p>{blockKindLabel(kind)}</p>
        <p className="mt-2">{blockKindExplainer(kind)}</p>
        <dl className="mt-3 text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Nguồn dữ liệu gốc:</dt>
            <dd>{cleanEndpoint}</dd>
          </div>
          {cleanUnlock ? (
            <div className="mt-1 flex flex-wrap gap-1">
              <dt className="font-semibold">Mở khóa bằng:</dt>
              <dd>{cleanUnlock}</dd>
            </div>
          ) : null}
        </dl>
      </AppAlert>
      {children}
    </section>
  );
}
