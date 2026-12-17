import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * dot-160 — Tham số hệ thống: Sys_Config thật qua MRMS.API (allowlist BFF
 * /api/Default/SysConfigList + SysConfigSubmit). Đọc + sửa Value đảo ngược được.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tham số hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Số hệ thống MRMS. gốc trên web .NET chỉ là thông báo (controller thật nằm trong nhị phân); cổng này đọc/ghi thật qua MRMS.API +.</p>
      <ParityGrid
        endpoint="/api/Default/SysConfigList"
        note="Sách của tổ chức (zt='1', tối đa 100 dòng, sắp theo thứ tự/Mã) qua MRMS.API."
        filters={[{ name: 'keyword', label: 'Từ khóa (Mã/Tên cấu hình)' }]}
        columns={[
          { key: 'Code', label: 'Mã' }, { key: 'Name', label: 'Tên' },
          { key: 'Value', label: 'Giá trị' }, { key: 'Memo', label: 'Ghi chú' },
          { key: 'LastModifierCode', label: 'Người sửa cuối' },
          { key: 'LastModifyTime', label: 'Sửa cuối lúc' },
        ]}
      />
      <ParityWriteForm
        title="Cập nhật giá trị cấu hình"
        endpoint="/api/Default/SysConfigSubmit"
        submitLabel="Lưu cấu hình"
        note="Chỉ sửa của dòng cấu hình đã có (theo Mã, đúng tổ chức) qua MRMS.API; đảo ngược bằng cách ghi lại giá trị cũ. Mã không tồn tại sẽ báo lỗi rõ, không tạo dòng mới."
        fields={[
          { name: 'code', label: 'Mã cấu hình (Code)' ,required:true},
          { name: 'value', label: 'Giá trị mới (Value)' ,required:true},
        ]}
      />
    </Shell>
  );
}
