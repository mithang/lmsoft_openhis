import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quan hệ loại phí | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Quan hệ loại phí (SysChargeCategoryTypeRelation) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Quan hệ loại phí"
        group="Danh mục thu phí"
        accent="cyan"
        iconPaths={["M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"]}
        description="Liên hệ loại phí với phân loại tương ứng, bảo đảm mỗi khoản thu được xếp đúng nhóm khi tính phí, in ấn và đối chiếu bảo hiểm y tế."
        chips={["Liên hệ loại phí và phân loại", "Đối chiếu BHYT", "Dữ liệu thật qua API gốc"]}
        highlights={[
          { value: '9 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '2 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Mã loại/Mã nhóm lớn', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm theo mã loại hoặc mã nhóm lớn", "Kiểm tra liên hệ loại phí với phân loại", "Tạo mới hoặc sửa quan hệ loại phí", "Đối chiếu khi tính phí và bảo hiểm y tế"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Quan hệ loại phí", keywordPlaceholder: 'Mã loại/Mã nhóm lớn', description: "Hệ loại phí: liên hệ loại phí với phân loại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysChargeCategoryTypeRelation_GetGridJson', idField: 'Id', fields: [{ name: 'Type', label: 'Loại', type: 'select', required: true, dictCode: 'ChargeCateType' }, { name: 'dlCode', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true }, { name: 'dlmc', label: 'Tên nhóm lớn', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysChargeCategoryTypeRelation_GetFormJson', submitAction: 'SysChargeCategoryTypeRelation_SubmitForm' }} />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
