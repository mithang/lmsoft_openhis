import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { ChucVuClient } from '@/components/ChucVuClient';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chức vụ | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Chức vụ (GetsysStaffDutyList) — 10 dòng thật qua BaseAPI POST api/organize/GetsysStaffDutyList.
 * Cột thật: dutyCode / dutyName / staffName / staffGh. Bấm 1 chức vụ → bảng bác sĩ
 * ngoại trú qua GetStaffByDutyCode (hiện trả rỗng do lỗi vendor — xem DutyDoctors).
 * Viết lại từ trang stub BLOCKED-NO-API (dot-112 #124, bằng app-token His.NextJS → HIS.BaseAPI).
 * 
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="chuc-vu"
        description="Danh sách 10 chức vụ nhân viên (bác sĩ khám sức khỏe, nhân viên thu phí…) — dùng khi phân công nhân viên theo chức vụ. Dữ liệu thật từ hệ thống gốc; quản trị chức vụ ở mục bên dưới."
        chips={['Phân công theo chức vụ', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Chức vụ</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <div className="mt-4">
        <ChucVuClient />
      </div>
      <BaseCrudClient config={{ title: "Quản trị chức vụ", keywordPlaceholder: 'Tên/Mã', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Duty_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'Description', label: 'Mô tả', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Duty_GetFormJson', submitAction: 'Duty_SubmitForm' }} />
    </div>
    </Shell>
  );
}
