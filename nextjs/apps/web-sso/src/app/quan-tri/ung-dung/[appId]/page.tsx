import { friendlyErrorMessage } from '@his-next/i18n';
import Link from 'next/link';
import { ErrorState } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { getAppDetail } from '@/lib/manage-api';
import { authTypeLabel, type RegApp } from '@/lib/reg-apps';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/ung-dung/[appId] — Chi tiết 1 ứng dụng đã đăng ký (dot-103 #102,
 * mở rộng #58). Dữ liệu thật qua WebAPI.Manage
 * `POST api/AppManage/ApplicationQuery` bằng app-token His.NextJS →
 * API.Manage (AuthCenter 8015). Chỉ-đọc: không nút thêm/xóa app
 * (`AddApplication`/`DelApplication` là ghi, chờ quyết #1).
 * Hiển thị đúng 6 field có thật: AuthId, AppId, AppName, AuthType,
 * Domain, Host. Domain/Host rỗng trên demo thì hiện "—" (rỗng trung thực,
 * không bịa giá trị). Không có friend list hay secret trong response.
 */
export default async function AppDetailPage({ params }: { params: Promise<{ appId: string }> }) {
  const operator = await requireOperator();
  const { appId } = await params;
  const cleanId = decodeURIComponent(appId ?? '').trim();
  let app: RegApp | null = null;
  let loadError: string | null = null;
  let notFound = false;
  try {
    if (!cleanId) throw new Error('Thiếu AppId cần xem chi tiết');
    app = await getAppDetail(cleanId, operator);
  } catch (e) {
    const msg = friendlyErrorMessage(e, 'Không tải được chi tiết ứng dụng đã đăng ký');
    if (msg.includes('Không tìm thấy ứng dụng')) {
      notFound = true;
      loadError = `Không tìm thấy ứng dụng “${cleanId}” trong danh sách đã đăng ký. Kiểm tra lại AppId hoặc quay về danh sách.`;
    } else {
      loadError = msg;
    }
  }
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <p className="text-sm text-slate-600">
        <Link prefetch={false} href="/quan-tri/ung-dung" className="text-teal-700 underline hover:text-teal-900">
          ← Ứng dụng đã đăng ký
        </Link>
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Chi tiết ứng dụng đã đăng ký</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông tin đăng ký của 1 ứng dụng trong hệ thống SSO — dữ liệu thật qua WebAPI.Manage{' '}
        <code>Dữ liệu thật qua API</code>.
      </p>
      {loadError ? (
        <div className="mt-4" data-testid="app-detail-error">
          <ErrorState
            title={notFound ? 'Không tìm thấy ứng dụng' : 'Không tải được chi tiết ứng dụng'}
            description={loadError}
          />
        </div>
      ) : app ? (
        <section aria-label="Chi tiết ứng dụng" className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4" data-testid="app-detail-page">
          <h2 className="text-lg font-semibold text-slate-900">{app.appName || '(chưa đặt tên)'}</h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium text-slate-600">bản gốc</dt>
              <dd className="break-all font-mono text-[13px] text-slate-900" data-testid="app-detail-appid">
                {app.appId}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Tên ứng dụng</dt>
              <dd className="text-slate-900">{app.appName || '(chưa đặt tên)'}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Loại cấp quyền</dt>
              <dd className="text-slate-900">
                {authTypeLabel(app.authType)}
                {app.authType !== null ? ` (${app.authType})` : ''}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Tên miền</dt>
              <dd className="break-all text-slate-900">{app.domain || '—'}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Host</dt>
              <dd className="break-all text-slate-900">{app.host || '—'}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">bản gốc</dt>
              <dd className="break-all font-mono text-[13px] text-slate-900">{app.authId || '—'}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-slate-600">
            Nguồn: WebAPI.Manage <code>Dữ liệu thật qua API</code> qua BFF bằng
            app-token His.NextJS. Thêm/sửa/xóa ứng dụng và dòng friend là thao tác ghi — chưa mở,
            chờ quyết riêng.
          </p>
        </section>
      ) : null}
    </Shell>
  );
}
