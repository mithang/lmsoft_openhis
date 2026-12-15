import { Shell } from '@/components/Shell';
import { SysConfigClient } from '@/components/SysConfigClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cau-hinh — Cấu hình hệ thống EMR (dot-162): Sys_Config thật qua EMR.API
 * api/Default/SysConfigList + SysConfigSubmit (BFF /api/cau-hinh).
 * Đọc + sửa Value đảo ngược được; mẫu bệnh án DCSoft vẫn HARD-BAN ở /mau-benh-an.
 */
export default async function SysConfigPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấu hình hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tham số hệ thống EMR (bảng Sys_Config của tổ chức) qua EMR.API — đọc và sửa giá trị thật.
        Chỉ sửa Value của dòng đã có; không tạo/xóa dòng cấu hình từ trang này.
      </p>
      <SysConfigClient />
    </Shell>
  );
}
