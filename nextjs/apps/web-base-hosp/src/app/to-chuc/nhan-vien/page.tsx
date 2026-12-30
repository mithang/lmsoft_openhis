import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';
import { StaffClient } from './StaffClient';
import { StaffRelationsClient } from './StaffRelationsClient';
import { StaffExportForm } from '@/components/BaseDot160Tools';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Nhân viên | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /to-chuc/nhan-vien — Nhân viên Base HOSP (dot-131 #144, research-17):
 * dữ liệu thật chỉ-đọc từ API.Manage HisDoctorQuery (bác sĩ/nhân viên LIS
 * theo chức vụ, probe-gate 14 dòng / 6 người duy nhất).
 *
 * Giới hạn trung thực: KHÔNG phải hồ sơ SysStaff đầy đủ — hồ sơ nhân viên,
 * khoa, giường phụ trách, hội chẩn và xuất Excel (OutpatientExport) vẫn
 * BLOCKED-NO-API (Staff/GetGridJson + GetFormJson + SubmitForm → Base HOSP
 * .NET 5233 đọc DB trực tiếp). Mỗi dòng một chức vụ; thêm/sửa chờ ghi #1.
 * Tên/chức vụ nguyên văn hệ thống gốc, không tự dịch.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-2922 (review163 X-21): scoped 44px cho control do component dùng chung render trên route này (BaseCrud/export/ErrorState) — không sửa shared/globals/Shell; hộp checkbox 44px, glyph giữ 24px qua padding, label min-h 44px. */}
      <div className="tc5-scope w-full max-w-none [&_button]:min-h-[44px] [&_input]:min-h-[44px] [&_select]:min-h-[44px] [&_textarea]:min-h-[44px] [&_label]:min-h-[44px] [&_input[type=checkbox]]:h-11 [&_input[type=checkbox]]:w-11 [&_input[type=checkbox]]:shrink-0 [&_input[type=checkbox]]:cursor-pointer [&_input[type=checkbox]]:p-2.5 [&_input[type=radio]]:h-11 [&_input[type=radio]]:w-11 [&_input[type=radio]]:p-2.5">
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="nhan-vien"
        description="Nhân viên bệnh viện theo chức vụ — dữ liệu thật, chỉ đọc ở danh sách đầu trang; hồ sơ và quan hệ nhân viên quản trị ở các mục bên dưới."
        chips={['Theo chức vụ', 'Dữ liệu thật từ hệ thống gốc', 'Hồ sơ nhân viên']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Nhân viên</h1>
      </ToChucHero>
      <p className="mb-4 rounded-lg border border-slate-200 border-l-4 border-l-[#003087] bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 shadow-sm">
        Lưu ý: nguồn là danh sách bác sĩ/nhân viên LIS theo chức vụ (HisDoctor) — mỗi dòng một chức
        vụ, cùng một người có thể xuất hiện nhiều dòng. Đây không phải hồ sơ nhân viên SysStaff đầy
        đủ ở mục quản trị bên dưới (xuất Excel/tải ảnh lên không mở). Tên và chức vụ hiển thị nguyên văn như hệ thống gốc.
      </p>
      <StaffClient />
      {/* dot-2560 X-02 họ Staff: keywordPlaceholder + placeholder
          Họ tên/Mã nhân viên nguyên văn Staff/Index+Form
          gốc, py/px placeholder rỗng như gốc (không trùng nhãn).
          dot-2632 (review111 X-23): lưới Staff/Index gốc đủ 4 cột
          audit Người tạo/Thời gian tạo/Sửa cuối/Thời gian sửa
          cuối, config thiếu cả 4 -> thêm hideInForm cuối bảng
          như các page đủ 4 cột khác, form/payload không đổi. */}
      {/* dot-2852 (review153 A442): Staff/Details gốc 18 field chi-doc (gốc quen readonly, chốt superset readonly), OrganizeId detailsExtraFields vi BFF strip organizeid, Sửa riêng trong panel. */}
      <BaseCrudClient config={{ title: "Quản trị nhân viên", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Staff_GetGridJson', detailsReadonly: true, detailsFields: ['OrganizeId', 'DepartmentCode', 'Name', 'Gender', 'gh', 'zc', 'HeadIcon', 'MobilePhone', 'Birthday', 'WeChat', 'Email', 'px', 'zt', 'Description', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'], detailsExtraFields: [{ name: 'OrganizeId', label: 'Cơ sở', type: 'select', optionsAction: 'Organize_GetChildTreeSelectJson' }], detailsLabels: { OrganizeId: 'Cơ sở', DepartmentCode: 'Khoa', Name: 'Họ tên', zt: 'Tùy chọn — Hiệu lực', LastModifierCode: 'Người sửa', LastModifyTime: 'Thời gian sửa' }, idField: 'Id', keywordPlaceholder: 'Họ tên/Mã nhân viên/Điện thoại', fields: [{ name: 'gh', label: 'Mã nhân viên' , required: true, placeholder: 'Vui lòng nhập mã nhân viên'}, { name: 'Name', label: 'Họ tên' , required: true, placeholder: 'Vui lòng nhập họ tên'}, { name: 'py', label: 'Mã đầu chữ' , required: true, placeholder: ''}, { name: 'DepartmentCode', label: 'Khoa', type: 'select', optionsAction: 'Department_GetTreeSelectJson' }, { name: 'DepartmentName', label: 'Tên khoa', hideInForm: true }, { name: 'OrganizeName', label: 'Tên cơ sở', hideInForm: true }, { name: 'staffNames', label: 'Vị trí nhân viên', hideInForm: true }, { name: 'zc', label: 'Chức danh', type: 'select', dictCode: 'DoctorTitle' }, { name: 'kflb', label: 'Loại phục hồi chức năng', type: 'select', dictCode: 'RehabTreatmentMethod' }, { name: 'zjlx', label: 'Loại giấy tờ', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'CMND/CCCD' }] }, { name: 'zjh', label: 'Số giấy tờ', hideInTable: true, identityBlur: true }, { name: 'HeadIcon', label: 'Ảnh đại diện', hideInTable: true }, { name: 'MobilePhone', label: 'Điện thoại' }, { name: 'Birthday', label: 'Ngày sinh', type: 'date', hideInTable: true }, { name: 'WeChat', label: 'WeChat', hideInTable: true }, { name: 'Email', label: 'Email', type: 'email' }, { name: 'gjybdm', label: 'Mã bác sĩ quốc gia', hideInTable: true }, { name: 'MsEmail', label: 'BIEmail', type: 'email', hideInTable: true }, { name: 'yszydm', label: 'Mã chứng chỉ hành nghề bác sĩ', hideInTable: true }, { name: 'Description', label: 'Ghi chú', type: 'textarea' }, { name: 'mbqx', label: 'Quyền mẫu', type: 'select', hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Cá nhân' }, { value: '2', label: 'Khoa' }, { value: '3', label: 'Khu bệnh' }, { value: '4', label: 'Toàn viện' }] }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'asLoginUser', label: 'Làm người dùng đăng nhập', type: 'checkbox', createOnly: true, submitTopLevel: true, hideInTable: true, defaultValue: '1' }, { name: 'Gender', label: 'Giới tính', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: 'true', label: 'Nam' }, { value: 'false', label: 'Nữ' }] }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Staff_GetFormJson', submitAction: 'Staff_SubmitForm', staffDutyList: true, staffSignaturePreview: true, note: "Vị trí liên quan chọn ở cuối biểu mẫu như bước 2 của biểu mẫu gốc. Xem trước chữ ký hiện có hiển thị ngay trong biểu mẫu sửa (và panel nhân viên bên dưới); chọn ảnh chữ ký jpg/png tối đa 10kb để kiểm tra, xem trước và bấm Lưu ảnh chữ ký để lưu lên máy chủ (dzqmUpload/FileUpLoad); lưu xong ảnh nạp lại từ máy chủ. Xuất Excel nhân viên ở mục bên dưới." }} />
      <StaffRelationsClient />
      <StaffExportForm />
      </div>
    </Shell>
  );
}
