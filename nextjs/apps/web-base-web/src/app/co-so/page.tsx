import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { OrgsClient } from '@/components/OrgsClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /co-so — Quản lý cơ sở (dot-124 #136, research-15).
 * Trước đây stub BLOCKED-NO-API (Organize/GetGridJson đọc
 * ISysOrganizeRepository của Base Web 5238); nay bảng chỉ-đọc qua BFF
 * /api/co-so ← API.Manage 8016 POST /api/SysOrg/GetOrgList bằng
 * app-token His.NextJS → API.Manage (probe-gate dot-124: code 10000,
 * 1 dòng {OrganizeId:null, Name}).
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Upstream hiện chỉ trả 1 cơ sở demo và OrganizeId=null (không trả
 *   mã, không địa chỉ/điện thoại/loại cơ sở) — trang chỉ hiện đúng
 *   dữ liệu trả về, không suy diễn phần còn thiếu.
 * - 
 *   Trang chi tiết (/co-so/chi-tiet) và ứng dụng của cơ sở
 *   (/co-so/ung-dung) vẫn stub riêng, không đổi ở vòng này.
 * - Tên cơ sở nguyên văn từ API, không tự dịch; mã rỗng hiện —.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý cơ sở</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tổ chức / cơ sở khám chữa bệnh trong hệ thống — dữ liệu thật từ hệ thống gốc, chỉ đọc.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Lưu ý: hệ thống hiện chỉ trả 1 cơ sở và không trả mã cơ sở (mã cơ sở trống) cùng các thông tin
        địa chỉ/điện thoại/loại cơ sở, nên trang chỉ hiển thị đúng phần dữ liệu có thật. Thêm/sửa/xóa cơ sở
        ở mục quản trị bên dưới. Tên cơ sở nguyên văn từ API.
      </p>
      <div className="mt-4">
        <OrgsClient />
      </div>
      <BaseCrudClient config={{ title: "Quản trị cơ sở", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Organize_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên cơ sở' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'ShortName', label: 'Tên ngắn' }, { name: 'Code', label: 'Mã cơ sở' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'gjjgdm', label: 'Mã quốc gia' }, { name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, parentTree: { action: 'Organize_GetChildTreeSelectJson' } }, { name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', required: true, codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'OrganizeType' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }, { name: 'ybxzqhCode', label: 'Mã phân vùng hành chính BHYT' }, { name: 'ybxzqhName', label: 'Tên phân vùng hành chính BHYT' }, { name: 'TelePhone', label: 'Điện thoại' , required: true}, { name: 'Email', label: 'Email', type: 'email' }, { name: 'WeChat', label: 'WeChat', placeholder: 'Vui lòng nhập số WeChat chính thức' }, { name: 'Fax', label: 'Fax' }, { name: 'Address', label: 'Địa chỉ' , required: true, placeholder: 'Vui lòng nhập địa chỉ'}, { name: 'Description', label: 'Giới thiệu', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Organize_GetFormJson', submitAction: 'Organize_SubmitForm', deleteAction: 'Organize_DeleteForm' }} />
    </Shell>
  );
}
