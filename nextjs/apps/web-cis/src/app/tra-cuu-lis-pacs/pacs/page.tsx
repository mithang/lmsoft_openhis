import { Shell } from '@/components/Shell';
import { LisPacsBrowser } from '@/components/LisPacsBrowser';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-lis-pacs/pacs — Danh mục PACS (dot-72 #89).
 * 2 bảng thật qua BFF /api/lis-pacs/* ← WebAPI.Manage 8016
 * POST api/pacs/<Action> với Data={keyword} (app-token AuthCenter 8015,
 * AppId CIS). Từ khóa được truyền xuống 8016 và lọc lại BFF-side.
 * Cấu hình tab nằm trong LisPacsBrowser (client).
 */
export default async function PacsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục PACS</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu danh mục PACS: khoa và bác sĩ. Dữ liệu thật từ WebAPI.Manage 8016 qua BFF, chỉ đọc, 15
        dòng/trang; từ khóa tìm kiếm được truyền xuống 8016.
      </p>
      <div className="mt-4">
        <LisPacsBrowser variant="pacs" testIdPrefix="pacs" />
      </div>
    </Shell>
  );
}
