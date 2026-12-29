import type { ReactNode } from 'react';
import { Shell } from '@/components/Shell';
import { PremiumCatalogCard, PremiumCatalogHero } from './PremiumCatalogHero';

/**
 * Khung trang danh mục chỉ-đọc dot-55; dot-3368 premium ocean:
 * hero xanh biển + thẻ trắng bọc nội dung, ghi chú chỉ-đọc giữ nguyên
 * chữ và data-testid. Không đổi logic/API.
 */
export function CatalogPageShell({
  userCode,
  title,
  intro,
  children,
}: {
  userCode: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <Shell userCode={userCode}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Dữ liệu cơ bản"
        title={title}
        intro={intro}
        note="Phần ghi ở mục quản trị bên dưới."
        noteTestId="readonly-note"
      />
      <PremiumCatalogCard label={title}>{children}</PremiumCatalogCard>
    </Shell>
  );
}
