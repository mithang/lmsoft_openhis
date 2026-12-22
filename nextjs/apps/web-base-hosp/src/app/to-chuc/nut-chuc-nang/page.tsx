import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ModuleButtonClient } from './ModuleButtonClient';

export const dynamic = 'force-dynamic';

/**
 * Nút chức năng (ModuleButton) — dot-2400 review vòng 8A (A106-A113):
 * client riêng đúng gốc Index/Form/Organizes (chọn menu -> lưới nút
 * theo moduleId, form kèm ModuleId, panel Ủy quyền cơ sở
 * authType=modulebutton), thay trang generic cũ không gửi
 * moduleId (lưới luôn rỗng), form thiếu ModuleId và AuthAll bắt nhập
 * tay keyValue. Toolbar ghi chỉ IsRoot như gốc.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nút chức năng</h1>
      <ModuleButtonClient isRoot={operator.isRoot === true} />
    </Shell>
  );
}
