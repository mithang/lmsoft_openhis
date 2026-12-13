import type { ReactNode } from 'react';
import { Shell } from '@/components/Shell';

/** Khung trang danh mục chỉ-đọc dot-55: tiêu đề + giới thiệu + ghi chú chỉ-đọc chung. */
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
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-600">{intro}</p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="readonly-note">
        Chỉ đọc — thêm/sửa/khóa danh mục là thao tác ghi, chờ quyết #1.
      </p>
      <div className="mt-4">{children}</div>
    </Shell>
  );
}
