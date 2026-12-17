import { friendlyErrorMessage } from '@his-next/i18n';
import { ErrorState } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { getRegAppList, type RegApp } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { AppsClient } from './AppsClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/ung-dung — Ứng dụng đã đăng ký (SysManage/Common/GetRegAppList).
 * ĐÃ MỞ KHÓA ở dot-53 (#58): BFF gọi BaseAPI POST api/system/GetRegAppList
 * bằng JWT theo user thật (AuthCenter GetUserToken, caller His.NextJS).
 * Bảng thật 12 app (demo) + tìm kiếm theo tên/AppId + phân trang client-side
 * + xem chi tiết 1 app. dot-142: thêm cây tổ chức (GetOrgTreeSelectJson) +
 * thêm/xóa ứng dụng qua Manage AppManage/AddApplication|DelApplication.
 */
export default async function RegAppsPage() {
  const operator = await requireOperator();
  let apps: RegApp[] = [];
  let loadError: string | null = null;
  try {
    apps = await getRegAppList(operator);
  } catch (e) {
    loadError = friendlyErrorMessage(e, 'Không tải được danh sách ứng dụng đã đăng ký');
  }
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ứng dụng đã đăng ký</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các ứng dụng đã đăng ký trong hệ thống SSO (AppId + tên + loại cấp quyền + trạng thái) — nguồn
        dữ liệu cho cổng chọn ứng dụng ở trang chủ và cho việc cấp địa chỉ UALogin
        (`Login/GetUALoginAddres`). Dữ liệu thật qua BaseAPI{' '}
        <code>Dữ liệu thật qua API</code>.
      </p>
      {loadError ? (
        <div className="mt-4" data-testid="apps-error">
          <ErrorState title="Không tải được danh sách ứng dụng đã đăng ký" description={loadError} />
        </div>
      ) : (
        <div className="mt-4">
          <AppsClient apps={apps} />
        </div>
      )}
    </Shell>
  );
}
