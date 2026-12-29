import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Danh mục phân loại phí | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Danh mục phân loại phí (SysChargeClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Danh mục phân loại phí"
        group="Danh mục thu phí"
        accent="indigo"
        iconPaths={["m12 3 9 5-9 5-9-5 9-5Z", "m3 13 9 5 9-5", "m3 18 9 5 9-5"]}
        description="Bảng phân loại phí theo cơ sở với quan hệ cấp trên — cấp trên, giúp tổ chức danh mục phí gọn gàng và tra cứu nhanh khi lập hạng mục mới."
        chips={["Phân loại theo cơ sở", "Quan hệ cấp trên", "Thứ tự hiển thị"]}
        highlights={[
          { value: '8 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '2 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Tên phân loại/Mã phân loại', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm theo tên hoặc mã phân loại", "Kiểm tra quan hệ cấp trên của phân loại", "Tạo mới hoặc sửa danh mục phân loại", "Sắp xếp thứ tự hiển thị trên lưới"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Danh mục phân loại phí", keywordPlaceholder: 'Tên phân loại/Mã phân loại', description: "Danh mục phân loại phí: bảng phân loại phí theo cơ sở. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysChargeClassification_GetTreeGridJson', idField: 'flId', fields: [{ name: 'flCode', label: 'Mã phân loại', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'flmc', label: 'Tên phân loại', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'ParentId', label: 'Phân loại cấp trên', type: 'select', hideInTable: true, optionsAction: 'SysChargeClassification_GetTreeSelectJson', optionsParams: { treeidFieldName: 'Id' } }, { name: 'py', label: 'Pinyin', placeholder: '', hideInTable: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Sửa người dùng', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }], formAction: 'SysChargeClassification_GetFormJson', submitAction: 'SysChargeClassification_SubmitForm' }} />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
