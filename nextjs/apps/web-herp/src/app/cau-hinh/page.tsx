import { Shell } from '@/components/Shell';
import { HerpSysConfigClient } from '@/components/HerpSystemViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cau-hinh — Cấu hình hệ thống Herp (dot-163): Sys_Config thật qua
 * Herp.API api/Default/SysConfigList + SysConfigSubmit (BFF /api/he-thong).
 * Demo org có thể rỗng thật — hiển thị rỗng trung thực, không tạo dòng mới.
 */
export default async function HerpSysConfigPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấu hình hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tham số hệ thống Herp (bảng Sys_Config của tổ chức) qua Herp.API — đọc và sửa giá trị thật.
        Chỉ sửa Value của dòng đã có; không tạo/xóa dòng cấu hình từ trang này.
      </p>
      <HerpSysConfigClient />
    </Shell>
  );
}
