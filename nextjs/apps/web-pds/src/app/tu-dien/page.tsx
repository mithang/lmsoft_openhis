import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-dien — Từ điển dùng chung.
 * Gốc .NET: DictionariesController (21 action); ComController.GetSelectItemsDetailListByItemCode

 */
export default async function DictionariesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển dùng chung</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển dùng chung: tra cứu mục từ điển theo mã (ItemCode) phục vụ các form nghiệp vụ.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — DictionariesController (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả mục giả.'
        fields={[
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên mục từ điển' },
          { name: 'ItemCode', label: 'Mã từ điển (ItemCode)', placeholder: 'Mã loại từ điển' },
        ]}
        submitLabel='Tìm mục từ điển'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — DictionariesController (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
