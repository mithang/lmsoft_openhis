import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { UserSelectorClient } from './UserSelectorClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/nguoi-dung/chon — Chọn người dùng (SysManage/User/Selector),
 * dot-142: cây tổ chức + khoa + người dùng thật qua GetSysUserSelectorTree
 * (logic gốc UserController) trên BaseAPI api/ssoadmin.
 */
export default async function UserSelectorPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn người dùng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Picker chọn người dùng theo cây tổ chức + khoa — dùng khi gán vai trò, chọn người nhận
        thông báo, chọn bác sĩ. Dữ liệu thật qua dịch vụ nghiệp vụ gốc.
      </p>
      <p className="mt-2 text-sm">
        <Link prefetch={false} href="/quan-tri/nguoi-dung" className="font-medium text-teal-700 hover:underline">
          Mở danh sách người dùng hệ thống →
        </Link>
      </p>
      <UserSelectorClient />
    </Shell>
  );
}
