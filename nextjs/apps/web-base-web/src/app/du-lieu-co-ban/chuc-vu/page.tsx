import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogPageShell } from '../CatalogPageShell';
import { ChucVuClient } from './ChucVuClient';

export const metadata: Metadata = {
  title: 'Chức vụ | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Chức vụ (GetsysStaffDutyList) — dữ liệu thật qua BaseAPI POST api/organize/GetsysStaffDutyList.
 * Không ghi số dòng cứng trên giao diện: số thật đổi theo dữ liệu, live L5 đối chiếu tổng thật.
 * Cột thật: dutyCode / dutyName / staffName / staffGh. Bấm 1 chức vụ → bảng bác sĩ
 * ngoại trú qua GetStaffByDutyCode (hiện trả rỗng do lỗi vendor — xem DutyDoctors).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Chức vụ"
      intro={
        <>
          Danh sách chức vụ nhân viên (bác sĩ khám sức khỏe, nhân viên thu phí…) — dùng khi phân công
          nhân viên theo chức vụ. Dữ liệu thật từ hệ thống gốc, tổng số dòng hiển thị theo dữ liệu tải về.
        </>
      }
    >
      <ChucVuClient />
      <BaseCrudClient config={{ title: "Quản trị chức vụ", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Duty_GetGridJson', idField: 'Id', clientPaging: true, keywordPlaceholder: 'Tên/Mã', fields: [{ name: 'Code', label: 'Mã chức vụ' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'Name', label: 'Tên chức vụ' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Description', label: 'Mô tả' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Duty_GetFormJson', submitAction: 'Duty_SubmitForm' }} />
    </CatalogPageShell>
  );
}
