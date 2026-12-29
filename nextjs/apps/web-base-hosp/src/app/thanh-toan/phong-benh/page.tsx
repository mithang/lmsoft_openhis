import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phòng bệnh | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phòng bệnh (SysWardRoom) — dot-147 Base parity, dot-2452 review 52 A494/A495 nhãn/thứ tự cột Index gốc (Số phòng/Mã phòng/Khu bệnh/Khoa/Ghi chú/Hiệu lực/audit/Thứ tự; form Khu bệnh/Số phòng/Mã phòng/Khoa/Ghi chú/Hiệu lực/Thứ tự — px/zt đảo so Form gốc vì một mảng fields dùng chung cột+form, Tổ chức do org phiên ép, Mã phòng nhập tay chưa tự sinh GetNewFieldUniqueValue blocked): trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Phòng bệnh"
        group="Nội trú và giường bệnh"
        accent="cyan"
        iconPaths={["M13 4h3a2 2 0 0 1 2 2v14", "M2 20h20", "M13 20h9", "M10 12v.01", "M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.562Z"]}
        description="Danh mục phòng trong từng khu bệnh cùng khoa phụ trách, là đơn vị quản lý giường bệnh và bố trí bệnh nhân nội trú theo khu vực điều trị."
        chips={["Phòng theo khu bệnh", "Khoa phụ trách", "Dữ liệu thật qua API gốc"]}
        highlights={[
          { value: '13 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '3 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Số phòng/Mã phòng/Mã khu bệnh', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm phòng theo số phòng, mã phòng hoặc mã khu", "Kiểm tra khoa phụ trách của phòng", "Tạo mới hoặc sửa phòng bệnh", "Bố trí giường bệnh theo khu vực điều trị"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Phòng bệnh", keywordPlaceholder: 'Số phòng/Mã phòng/Mã khu bệnh', description: "Phòng bệnh: danh mục phòng trong khu + khoa phụ trách. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysWardRoom_GetGridJson', idField: 'bfId', fields: [{ name: 'bqCode', label: 'Khu bệnh', type: 'select', required: true, hideInTable: true, optionsAction: 'SysWardBed_GetWardBindSelect' }, { name: 'bfNo', label: 'Số phòng', required: true, placeholder: 'Vui lòng nhập số phòng' }, { name: 'bfCode', label: 'Mã phòng', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'bqmc', label: 'Khu bệnh', hideInForm: true }, { name: 'ksCode', label: 'Khoa', type: 'select', optionsAction: 'Department_GetTreeSelectJson', hideInTable: true }, { name: 'ksmc', label: 'Khoa', hideInForm: true }, { name: 'bz', label: 'Ghi chú', type: 'textarea', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }], formAction: 'SysWardRoom_GetFormJson', submitAction: 'SysWardRoom_SubmitForm' }} />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
