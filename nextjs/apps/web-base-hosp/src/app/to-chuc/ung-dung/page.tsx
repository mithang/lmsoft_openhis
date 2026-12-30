import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { SystemAppsClient } from '@/components/SystemAppsClient';
import { ApplicationOrganizeAuth } from './ApplicationOrganizeAuth';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Ứng dụng hệ thống | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /to-chuc/ung-dung — Ứng dụng hệ thống (dot-123 #135, research-15).
 * Trước đây stub BLOCKED-NO-API (Application/GetGridJson, Base HOSP .NET);
 * nay bảng chỉ-đọc qua BFF /api/applications ← BaseAPI
 * POST api/system/GetRegAppList bằng app-token His.NextJS → HIS.BaseAPI (catalog.ts fetchCatalog, mẫu dot-112) (probe-gate dot-123:
 * 12 ứng dụng). Mẫu SSO quan-tri/ung-dung (dot-53/103).
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Trùng chức năng quản trị SSO (quan-tri/ung-dung đã có trang tương
 *   đương) — trang này chỉ để tra cứu tại Base HOSP.
 * - 
 * - Chỉ liệt kê ứng dụng đang hoạt động (zt=1); endpoint không trả zt.
 * - Domain/Host nguyên văn từ API (nhiều dòng rỗng, hiện —), tên ứng dụng
 *   giữ nguyên văn dữ liệu gốc, không tự dịch.
 * dot-2618 review107 (X-02): Form gốc Name/Host placeholder="" —
 * thêm placeholder rỗng nguyên văn thay trùng nhãn mặc định
 * BaseCrudClient; Index gốc không ô keyword nên hideKeyword giữ.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="ung-dung"
        description="Các ứng dụng đã đăng ký trong hệ thống (mã ứng dụng, tên, loại cấp quyền và tên miền) — dữ liệu thật qua hệ thống gốc, chỉ gồm ứng dụng đang hoạt động."
        chips={['Chỉ ứng dụng đang hoạt động', 'Tra cứu tại Base HOSP', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Ứng dụng hệ thống</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <p className="mb-4 rounded-lg border border-slate-200 border-l-4 border-l-[#003087] bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 shadow-sm">
        Lưu ý: cổng đăng nhập chung đã có mục Quản trị ứng dụng tương đương; trang này chỉ tra cứu tại
        Base HOSP. Thêm/sửa/xóa ứng dụng ở mục quản trị bên dưới. Tên miền/máy chủ nguyên văn từ API, rỗng hiện —.
      </p>
      <div className="mt-4">
        <SystemAppsClient />
      </div>
      {/* dot-2394 A012/A014 + dot-2426 A008/A009: modal Organizes gốc
          (ủy quyền cơ sở theo ứng dụng) — chọn ứng dụng, tích cơ sở,
          lưu UpdateAuthOrganizeList; Ủy quyền tất cả/Hủy tất cả kèm
          confirm gốc nằm trong khối này, không còn rowAction CRUD. */}
      <ApplicationOrganizeAuth />
      <BaseCrudClient config={{ title: "Quản trị ứng dụng hệ thống", hideKeyword: true, description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Application_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên', required: true, placeholder: '' }, { name: 'Host', label: 'Url', required: true, hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Application_GetFormJson', submitAction: 'Application_SubmitForm' }} />
    </div>
    </Shell>
  );
}
