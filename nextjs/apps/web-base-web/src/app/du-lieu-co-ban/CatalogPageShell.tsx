import type { ReactNode } from 'react';
import { Shell } from '@/components/Shell';
import { PremiumCatalogCard, PremiumCatalogHero } from './PremiumCatalogHero';

/**
 * Khung trang danh mục chỉ-đọc dot-55; vòng 37 S2 mẫu 3: đầu trang
 * trắng phẳng + khung trắng viền xám mỏng bọc nội dung rộng hết màn
 * hình, ghi chú chỉ-đọc giữ nguyên chữ và data-testid. Không đổi
 * logic, dữ liệu hay đường dẫn.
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
