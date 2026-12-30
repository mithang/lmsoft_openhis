import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';
import { RoleClient } from './RoleClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Vai trò | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Vai trò (Role) — dot-2414 (review16, P0): form wizard 2 bước như
 * Views/Role/Form.cshtml gốc (thông tin vai trò -> cây quyền chức
 * năng), submit luôn kèm permissionIds. Trước đây generic
 * BaseCrudClient không có cây quyền/không gửi permissionIds nên sửa
 * vai trò xóa toàn bộ SysRoleAuthorize, tạo mới không gán quyền.
 * Dữ liệu thật qua BFF /api/base ← BaseController HOSP.API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="vai-tro"
        description="Quản trị vai trò người dùng theo biểu mẫu hai bước của hệ thống gốc: thông tin vai trò, rồi cây quyền chức năng được gán kèm khi lưu."
        chips={['Biểu mẫu hai bước', 'Cây quyền kèm theo', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Vai trò</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <RoleClient />
    </div>
    </Shell>
  );
}
