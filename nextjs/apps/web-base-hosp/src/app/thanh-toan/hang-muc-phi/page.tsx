import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { ChargeItemYbblForm } from '@/components/BaseDot160Tools';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Hạng mục phí | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Hạng mục phí (SysChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Hạng mục phí"
        group="Danh mục thu phí"
        accent="cyan"
        iconPaths={["M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z", "M7.5 7h.01"]}
        description="Danh mục hạng mục thu phí cùng đơn giá, đơn vị tính, tỷ lệ tự trả và mã bảo hiểm y tế — nền tảng để tính viện phí và thanh toán bảo hiểm y tế đúng quy định. Đồng bộ/tải bảo hiểm y tế ngoài giữ chặn, không mở ở cổng mới."
        chips={["Dữ liệu thật qua API gốc", "Đơn giá và tỷ lệ tự trả", "Mã BHYT quốc gia"]}
        highlights={[
          { value: '39 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '10 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Tên/Mã/Mã đầu chữ', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm hạng mục theo tên, mã hoặc mã đầu chữ", "Kiểm tra đơn giá, đơn vị tính và tỷ lệ tự trả", "Tạo mới hoặc sửa hạng mục phí", "Đối chiếu mã BHYT quốc gia trước khi lưu"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Hạng mục phí", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Hạng mục phí: danh mục hạng mục thu phí + đơn giá + tỷ lệ tự trả. Đồng bộ/tải BHYT bị chặn cứng — không bao giờ gọi như kiểm tra. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysChargeItem_GetGridJson', idField: 'sfxmId', searchFields: [{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue: '1', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }, { name: 'sfdl', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', options: [{ value: '', label: '==Vui lòng chọn==' }] }], fields: [{ name: 'sfxmmc', label: 'Tên', required: true, placeholder: '' }, { name: 'sfxmCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Phẫu thuật cấp 1' }, { value: '2', label: 'Phẫu thuật cấp 2' }, { value: '3', label: 'Phẫu thuật cấp 3' }, { value: '4', label: 'Phẫu thuật cấp 4' }] }, { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', placeholder: '' }, { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any', required: true, placeholder: '' }, { name: 'dw', label: 'Đơn vị', required: true, placeholder: '' }, { name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true, placeholder: '' }, { name: 'sfdlCode', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true }, { name: 'sfdlmc', label: 'Nhóm thu phí lớn', hideInForm: true }, { name: 'badlCode', label: 'Nhóm thu phí lớn của bệnh án', type: 'select', hideInTable: true, optionsAction: 'SysMedicalRecordChargeCategory_GetListSelectJson', optionsValueField: 'dlCode', optionsLabelField: 'dlmc' }, { name: 'zxks', label: 'Khoa thực hiện mặc định', type: 'select', optionsAction: 'Department_GetTreeSelectJson', hideInTable: true }, { name: 'sqlx', label: 'Loại đăng ký', type: 'select', hideInTable: true, dictCode: 'ExamTypeID' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true }, { name: 'jjcl', label: 'Chiến lược tính giá', type: 'select', required: true, defaultValue: '2', hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Theo thời lượng' }, { value: '2', label: 'Theo số lượng' }, { value: '3', label: 'Theo diện tích' }] }, { name: 'ssbz', label: 'Cờ thực hiện', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'tsbz', label: 'Cờ đặc biệt', type: 'checkbox', defaultValue: '0', hideInTable: true }, { name: 'sfbz', label: 'Cờ thu phí', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] }, { name: 'gg', label: 'Quy cách', placeholder: '' }, { name: 'pzwh', label: 'Số đăng ký', hideInTable: true, placeholder: '' }, { name: 'sccj', label: 'Nhà sản xuất', placeholder: '' }, { name: 'gjybdm', label: 'Mã BHYT quốc gia', placeholder: '' }, { name: 'ybdm', label: 'Mã BHYT', placeholder: '' }, { name: 'gjybmc', label: 'Tên BHYT quốc gia', placeholder: '' }, { name: 'cxjje', label: 'Số tiền vượt giá trần', type: 'number', step: 'any', placeholder: '' }, { name: 'wjdm', label: 'Mã giá', hideInTable: true, placeholder: '' }, { name: 'duration', label: 'Thời lượng (phút)', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysChargeItem_GetFormJson', submitAction: 'SysChargeItem_SubmitForm', note: "(BHYT ngoài) không mở ở cổng mới — giữ chặn. Tỉ lệ BHYT sửa ở mục bên dưới.", rowActions: [{ label: 'Bật hiệu lực', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=1' }, showWhen: [{ field: 'zt', notEquals: '1' }] }, { label: 'Tắt hiệu lực', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=0' }, showWhen: [{ field: 'zt', equals: '1' }] }] }} />
      <ChargeItemYbblForm />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
