import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';
import { AgriSelectClient } from './AgriSelectClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân loại BH nông nghiệp | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân loại BH nông nghiệp (SysAgriInsuranceChargeCategory) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2480 review61 slice 1 (A443/A444): đúng Index/Form gốc —
 * nhãn Tên/Mã/Hiệu lực (trước Tên/Mã phân loại/Trạng thái) +
 * placeholder gốc; validator BFF + typed grid/select ở lib.
 * dot-2621 review108 X-02: py/px placeholder rỗng nguyên văn Form
 * gốc (trước thiếu nên mặc định trùng nhãn Mã đầu chữ/Thứ tự).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Phân loại BH nông nghiệp"
        group="Bảo hiểm y tế"
        accent="emerald"
        iconPaths={["M7 20h10", "M10 20c5.5-2.5.8-6.4 3-10", "M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z", "M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-3 0-4.2.7-4.9 2z"]}
        description="Danh mục phân loại phí bảo hiểm nông thôn với cờ ngoại trú/nội trú, kèm panel tra cứu phân loại đang hiệu lực để đối chiếu mã khi khai hạng mục phí."
        chips={["Cờ ngoại trú/nội trú", "Tra cứu phân loại hiệu lực", "Dữ liệu thật qua API gốc"]}
        highlights={[
          { value: '10 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '4 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Tên/Mã/Mã đầu chữ', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm phân loại theo tên, mã hoặc mã đầu chữ", "Tra cứu phân loại đang hiệu lực", "Kiểm tra cờ ngoại trú / nội trú", "Đối chiếu mã trước khi nhập hạng mục phí"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Phân loại BH nông nghiệp", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Phân loại phí bảo hiểm nông nghiệp: danh mục phân loại phí BH nông thôn. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysAgriInsuranceChargeCategory_GetGridJson', idField: 'dlId', fields: [{ name: 'dlmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'dlCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysAgriInsuranceChargeCategory_GetFormJson', submitAction: 'SysAgriInsuranceChargeCategory_SubmitForm' }} />
      <AgriSelectClient />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
