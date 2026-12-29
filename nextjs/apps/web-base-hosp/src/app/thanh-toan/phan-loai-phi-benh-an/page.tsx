import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân loại phí bệnh án | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí bệnh án (SysMedicalRecordChargeCategory) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2480 review61 slice 1 (A462/A463): đúng Index/Form gốc —
 * nhãn Tên/Mã/Hiệu lực (trước Tên/Mã phân loại/Trạng thái) +
 * placeholder gốc; validator BFF + typed grid/select ở lib.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Phân loại phí bệnh án"
        group="Danh mục thu phí"
        accent="violet"
        iconPaths={["M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", "M14 2v4a2 2 0 0 0 2 2h4", "M10 13h4M10 17h4"]}
        description="Danh mục phân loại phí dùng cho bệnh án, phục vụ tổng hợp chi phí điều trị theo nhóm trên hồ sơ bệnh án và báo cáo nội trú."
        chips={["Dùng cho bệnh án", "Tổng hợp chi phí", "Dữ liệu thật qua API gốc"]}
        highlights={[
          { value: '9 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '3 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Tên/Mã/Mã đầu chữ', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm theo tên, mã hoặc mã đầu chữ", "Kiểm tra nhóm phí dùng cho bệnh án", "Tạo mới hoặc sửa phân loại phí bệnh án", "Dùng cho tổng hợp chi phí điều trị"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Phân loại phí bệnh án", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Phân loại phí bệnh án: danh mục phân loại phí dùng cho bệnh án. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicalRecordChargeCategory_GetGridJson', idField: 'dlId', fields: [{ name: 'dlmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'dlCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicalRecordChargeCategory_GetFormJson', submitAction: 'SysMedicalRecordChargeCategory_SubmitForm' }} />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
