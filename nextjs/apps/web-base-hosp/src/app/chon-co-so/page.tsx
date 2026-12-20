import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { OrgsClient } from '@/components/OrgsClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (dot-124 #136, research-15).
 * Trước đây stub BLOCKED-NO-API (Home/UserOrgChoose đọc DB trực tiếp
 * trong Base HOSP 5233); nay bảng chỉ-đọc qua BFF /api/co-so ←
 * API.Manage 8016 POST /api/SysOrg/GetOrgList bằng app-token
 * His.NextJS → API.Manage (probe-gate dot-124: code 10000, 1 dòng).
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Upstream hiện chỉ trả 1 cơ sở demo và OrganizeId=null (không trả
 *   mã) nên KHÔNG chọn/chuyển cơ sở thật được ở trang này — chuyển cơ
 *   sở (Home/SwithOrg, cần session OperatorModel đầy đủ theo cơ sở
 *   đích) vẫn BLOCKED-NO-API, giữ ở bản .NET. Không nút chọn giả.
 * - Chỉ đọc — thêm/sửa cơ sở là ghi, chờ quyết #1.
 * - Tên cơ sở nguyên văn từ API, không tự dịch; mã rỗng hiện —.
 */
export default async function ChooseOrgPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách cơ sở y tế trong hệ thống — dữ liệu thật từ hệ thống gốc, chỉ đọc.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Lưu ý: hệ thống hiện chỉ trả 1 cơ sở và không trả mã cơ sở (mã cơ sở trống), nên chưa chọn/chuyển
        cơ sở thật được tại đây — việc chuyển cơ sở vẫn thực hiện ở bản gốc. Thêm/sửa cơ sở
        ở mục quản trị bên dưới. Tên cơ sở nguyên văn từ API.
      </p>
      <div className="mt-4">
        <OrgsClient />
      </div>
      <BaseCrudClient config={{ title: "Quản trị cơ sở", keywordPlaceholder: 'Tên/Mã', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Organize_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên cơ sở' , required: true}, { name: 'ShortName', label: 'Tên ngắn' }, { name: 'Code', label: 'Mã cơ sở' , required: true}, { name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, optionsAction: 'Organize_GetChildTreeSelectJson' }, { name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', required: true, dictCode: 'OrganizeType' }, { name: 'TelePhone', label: 'Điện thoại' , required: true}, { name: 'Email', label: 'Email', type: 'email' }, { name: 'Address', label: 'Địa chỉ' , required: true}, { name: 'Description', label: 'Giới thiệu', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'Organize_GetFormJson', submitAction: 'Organize_SubmitForm', deleteAction: 'Organize_DeleteForm' }} />
    </Shell>
  );
}
