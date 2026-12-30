import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';
import { PermissionTreeClient } from './PermissionTreeClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân quyền vai trò | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân quyền vai trò (RoleAuthorize) — dot-2414 (review16, P0): chọn
 * vai trò -> cây quyền GetPermissionTree (checkstate = quyền đã gán)
 * -> lưu Role_SubmitForm kèm permissionIds, cùng contract bước 2 form
 * vai trò gốc. Trước đây bảng generic gõ tay roleId, không lưu được.
 * Dữ liệu thật qua BFF /api/base ← BaseController HOSP.API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="phan-quyen"
        description="Chọn vai trò, tích chọn trên cây quyền chức năng rồi lưu để gán quyền cho vai trò. Dữ liệu thật qua hệ thống gốc, đúng bước phân quyền của biểu mẫu vai trò gốc."
        chips={['Cây quyền chức năng', 'Gán quyền theo vai trò', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Phân quyền vai trò</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <PermissionTreeClient />
    </div>
    </Shell>
  );
}
