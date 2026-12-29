import { Shell } from '@/components/Shell';
import { AppOrgAuthClient } from '@/components/AppOrgAuthClient';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cơ sở của ứng dụng (Application/Organizes) — dot-147 trang thật qua
 * BFF /api/base; dot-3347 bổ sung đúng chức năng gốc còn thiếu: chọn
 * ứng dụng + tích từng cơ sở ủy quyền (Organize_GetAuthOrganizeList,
 * Application_UpdateAuthOrganizeList) kèm cấp/thu tất cả, thay vì chỉ
 * lưới CRUD ứng dụng như trước. Phần quản trị ứng dụng giữ bên dưới.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cơ sở của ứng dụng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chọn ứng dụng rồi tích các cơ sở được phép dùng ứng dụng đó, đúng thao tác ủy quyền cơ sở
        của hệ thống gốc. Dữ liệu thật qua API gốc.
      </p>
      <div className="mt-4">
        <AppOrgAuthClient />
      </div>
      <BaseCrudClient config={{ title: "Cơ sở của ứng dụng", description: "Cơ sở của ứng dụng: dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc, gồm cấp/thu quyền cơ sở cho ứng dụng.", listAction: 'Application_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên ứng dụng' , required: true}, { name: 'Host', label: 'Địa chỉ máy chủ' , required: true}, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm', rowActions: [{ label: 'Cấp quyền mọi cơ sở', action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' } }, { label: 'Thu quyền mọi cơ sở', action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' } }] }} />
    </Shell>
  );
}
