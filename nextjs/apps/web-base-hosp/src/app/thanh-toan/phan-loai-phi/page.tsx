import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân loại phí (cây) | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí (cây) (ChargeCategory) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2496 review66 (A365/A366): cột lưới đúng thứ tự Index gốc
 * Tên/Mã/Cờ ngoại trú-nội trú/Loại nhóm lớn/Phân loại sở thuộc/
 * Thuế suất/Hiệu lực/audit/Thứ tự; py/ParentId/3 mã báo cáo chỉ
 * ở Form gốc nên hideInTable như CommonLibrary sfdl.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Phân loại phí (cây)"
        group="Danh mục thu phí"
        accent="cyan"
        iconPaths={["M4 4h6v6H4z", "M14 14h6v6h-6z", "M14 4h6v6h-6z", "M7 10v7a2 2 0 0 0 2 2h5", "M17 10v4"]}
        description="Cây phân loại phí nhiều cấp kèm mã in ấn, mã báo cáo và mã bảo hiểm y tế, giúp gom nhóm hạng mục phí nhất quán cho thu ngân, báo cáo và giám định."
        chips={["Cấu trúc cây nhiều cấp", "Mã in ấn và báo cáo", "Mã BHYT"]}
        highlights={[
          { value: '19 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '6 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Tên', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm phân loại trong cây theo tên", "Kiểm tra cấp trên và thứ tự hiển thị", "Tạo mới hoặc sửa phân loại phí", "Đối chiếu mã in ấn, mã báo cáo và mã BHYT"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Phân loại phí (cây)", keywordPlaceholder: 'Tên', description: "Phân loại phí dạng cây: cây phân loại phí + mã in ấn/báo cáo/BHYT. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ChargeCategory_GetTreeGridJson', idField: 'dlId', searchFields: [{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue: '1', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }], fields: [{ name: 'dlmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'dlCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'dllb', label: 'Loại nhóm lớn', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc' }, { value: '2', label: 'Hạng mục điều trị' }, { value: '3', label: 'Hạng mục không điều trị' }] }, { name: 'fjmc', label: 'Phân loại sở thuộc', hideInForm: true }, { name: 'fjCode', label: 'Phân loại sở thuộc', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1001', label: 'Phí thuốc' }, { value: '1002', label: 'Phí khám' }, { value: '1003', label: 'Phí xét nghiệm' }, { value: '1004', label: 'Phí điều trị' }, { value: '1005', label: 'Phí giường bệnh' }, { value: '1006', label: 'Phí vật tư' }, { value: '1007', label: 'Phí gây mê' }] }, { name: 'mzprintreportcode', label: 'Nhóm lớn báo cáo ngoại trú', type: 'select', hideInTable: true, optionsAction: 'ChargeCategory_GetTreeSelectJson' }, { name: 'mzprintbillcode', label: 'Nhóm lớn quyết toán ngoại trú', type: 'select', hideInTable: true, optionsAction: 'ChargeCategory_GetTreeSelectJson' }, { name: 'reportdlcode', label: 'Nhóm lớn báo cáo chung', type: 'select', hideInTable: true, optionsAction: 'ChargeCategory_GetTreeSelectJson' }, { name: 'sn', label: 'Thuế suất', type: 'number', step: 'any', submitEmptyAsZero: true, placeholder: 'Giữ tối đa 4 chữ số thập phân' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }, { name: 'ParentId', label: 'Nhóm lớn cấp trên', type: 'select', hideInTable: true, optionsAction: 'ChargeCategory_GetTreeSelectJson', optionsParams: { treeidFieldName: 'dlId' } }], formAction: 'ChargeCategory_GetFormJson', submitAction: 'ChargeCategory_SubmitForm', rowActions: [{ label: 'Bật hiệu lực', action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId', zt: '=1' }, showWhen: [{ field: 'zt', notEquals: '1' }] }, { label: 'Tắt hiệu lực', action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId', zt: '=0' }, showWhen: [{ field: 'zt', equals: '1' }] }] }} />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
