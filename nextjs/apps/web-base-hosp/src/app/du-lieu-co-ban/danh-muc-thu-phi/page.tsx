import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { ChargeItemSearch } from '@/components/ChargeItemSearch';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Danh mục hạng mục thu phí | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-liệu-co-ban/danh-muc-thu-phi — Danh mục hạng mục thu phí (dot-81 #81).
 * Bảng hạng mục qua BFF /api/danh-muc/thu-phi ← WebAPI.Manage 8016 `GetChargeItemPage`
 * (app-token PDS → API.Manage): tìm theo tên/mã, lọc theo nhóm thu phí (57 nhóm),
 * phân trang server-side, bấm 1 dòng → trang chi tiết. Chỉ đọc; không nút
 * thêm/sửa/xóa hạng mục (ghi, chờ quyết #1).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Thu phí"
        icon="thu-phi"
        title="Danh mục hạng mục thu phí"
        highlights={[
          { label: 'Phạm vi', value: 'Hạng mục thu phí' },
          { label: 'Tra cứu', value: 'Chỉ đọc, xem chi tiết' },
          { label: 'Quản trị', value: 'Hạng mục phí' },
        ]}
      >
        <p>
        Danh mục hạng mục thu phí: bảng hạng mục có tìm kiếm theo tên/mã, lọc
        theo nhóm thu phí và phân trang phía máy chủ. Dữ liệu thật từ hệ thống gốc,
        chỉ đọc. Bấm “Xem chi tiết” để xem thông tin một hạng mục.
        </p>
      </DuLieuHero>
      <DuLieuSection icon="thu-phi" eyebrow="Tra cứu" title="Tra cứu hạng mục thu phí" description="Tìm theo tên hoặc mã, lọc theo nhóm thu phí trong phần tra cứu chỉ đọc.">
        <ChargeItemSearch />
      </DuLieuSection>
      <DuLieuSection icon="thu-phi" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Quản trị hạng mục phí", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi dữ liệu thật, đúng thao tác của hệ thống gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysChargeItem_GetGridJson', idField: 'sfxmId', fields: [{ name: 'sfxmCode', label: 'Mã hạng mục' , required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'sfxmmc', label: 'Tên hạng mục' , required: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ' , required: true, placeholder: '' }, { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any' , required: true, placeholder: '' }, { name: 'dw', label: 'Đơn vị' , required: true, placeholder: '' }, { name: 'sfdlCode', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true }, { name: 'sfdlmc', label: 'Nhóm thu phí lớn', hideInForm: true }, { name: 'badlCode', label: 'Nhóm thu phí lớn của bệnh án', type: 'select', hideInTable: true, optionsAction: 'SysMedicalRecordChargeCategory_GetListSelectJson', optionsValueField: 'dlCode', optionsLabelField: 'dlmc' }, { name: 'zxks', label: 'Khoa thực hiện mặc định', type: 'select', optionsAction: 'Department_GetTreeSelectJson', hideInTable: true }, { name: 'sqlx', label: 'Loại đăng ký', type: 'select', hideInTable: true, dictCode: 'ExamTypeID' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Phẫu thuật cấp 1' }, { value: '2', label: 'Phẫu thuật cấp 2' }, { value: '3', label: 'Phẫu thuật cấp 3' }, { value: '4', label: 'Phẫu thuật cấp 4' }] }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true }, { name: 'jjcl', label: 'Chiến lược tính giá', type: 'select', required: true, defaultValue: '2', hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Theo thời lượng' }, { value: '2', label: 'Theo số lượng' }, { value: '3', label: 'Theo diện tích' }] }, { name: 'ssbz', label: 'Cờ thực hiện', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'tsbz', label: 'Cờ đặc biệt', type: 'checkbox', defaultValue: '0', hideInTable: true }, { name: 'sfbz', label: 'Cờ thu phí', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] }, { name: 'gg', label: 'Quy cách', placeholder: '' }, { name: 'pzwh', label: 'Số đăng ký', hideInTable: true, placeholder: '' }, { name: 'sccj', label: 'Nhà sản xuất', placeholder: '' }, { name: 'gjybdm', label: 'Mã BHYT quốc gia', placeholder: '' }, { name: 'ybdm', label: 'Mã BHYT', placeholder: '' }, { name: 'gjybmc', label: 'Tên BHYT quốc gia', placeholder: '' }, { name: 'cxjje', label: 'Số tiền vượt giá trần', type: 'number', step: 'any', placeholder: '' }, { name: 'wjdm', label: 'Mã giá', hideInTable: true, placeholder: '' }, { name: 'duration', label: 'Thời lượng (phút)', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true, placeholder: '' }, { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', hideInTable: true, placeholder: '' }, { name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysChargeItem_GetFormJson', submitAction: 'SysChargeItem_SubmitForm', note: "(BHYT ngoài) không mở ở cổng mới — giữ chặn. Tỉ lệ BHYT sửa ở trang Hạng mục phí.", rowActions: [{ label: 'Bật hiệu lực', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=1' }, showWhen: [{ field: 'zt', notEquals: '1' }] }, { label: 'Tắt hiệu lực', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=0' }, showWhen: [{ field: 'zt', equals: '1' }] }] }} />
      </DuLieuSection>
    </Shell>
  );
}
