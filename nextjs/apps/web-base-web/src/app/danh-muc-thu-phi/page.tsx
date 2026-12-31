import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { ChargeItemYbblForm } from '@/components/BaseDot160Tools';
import { ChargeFeeBrowse } from '@/components/ChargeFeeBrowse';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../du-lieu-co-ban/PremiumCatalogHero';
import { PremiumGuideStrip } from '../danh-muc-thuoc/PremiumGuideStrip';

export const metadata: Metadata = {
  title: 'Danh mục thu phí | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-thu-phi — Danh mục thu phí thật (dot-62 #81).
 * (a) 57 nhóm thu phí (`GetChargeCategory`); bấm 1 nhóm → (b) hạng mục của nhóm
 * (`GetChargeItemPage` với `code=sfdlCode`, phân trang server — tổng 23949).
 * Bấm 1 hạng mục → trang chi tiết `/danh-muc-thu-phi/[sfxmCode]`. Chỉ đọc.
 * Vật tư DỪNG (probe FAIL: 0 dòng demo sfdlCode='18') — không có trang vật tư.
 */
export default async function ChargeFeeListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Danh mục thu phí"
        title="Danh mục thu phí"
        intro={
          <>
            Nhóm và hạng mục thu phí thật từ hệ thống gốc qua mã truy cập dịch vụ, gồm đơn giá
            và mã BHYT trong dữ liệu trả về. Số nhóm và hạng mục hiển thị theo dữ liệu thật
            tại thời điểm tải. Tên hạng mục còn tiếng Trung gốc trong dữ liệu trả về — hiển thị
            đúng như API trả, không tự dịch.
          </>
        }
        note="Phần ghi ở mục quản trị bên dưới."
      />
      <PremiumCatalogCard label="Nhóm và hạng mục thu phí">
        <PremiumGuideStrip
          steps={[
            'Chọn một nhóm thu phí để xem các hạng mục của nhóm.',
            'Tìm hạng mục theo tên hoặc mã, bấm một dòng để xem chi tiết.',
            'Thêm, sửa, đổi trạng thái ở mục quản trị phía dưới.',
          ]}
          emptyHint="Nếu nhóm chưa có hạng mục, bảng trống sẽ hiện thông báo rõ ràng — hãy chọn nhóm khác hoặc xóa từ khóa. Nếu hiện lỗi tải dữ liệu, bấm Thử lại trong khung lỗi."
        />
        <ChargeFeeBrowse />
      </PremiumCatalogCard>
      <PremiumCatalogCard label="Quản trị hạng mục phí">
        <BaseCrudClient config={{ title: "Quản trị hạng mục phí", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysChargeItem_GetGridJson', idField: 'sfxmId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', searchFields: [{ name: 'sfdl', label: 'Nhóm thu phí lớn', type: 'select', options: [{ value: '', label: '==Vui lòng chọn==' }], codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true }, autoSearch: true }, { name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue: '1', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }], fields: [{ name: 'sfxmCode', label: 'Mã hạng mục' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'sfxmmc', label: 'Tên hạng mục' , required: true}, { name: 'gg', label: 'Quy cách' }, { name: 'ybdm', label: 'Mã BHYT' }, { name: 'gjybdm', label: 'Mã BHYT quốc gia' }, { name: 'gjybmc', label: 'Tên BHYT quốc gia' }, { name: 'sccj', label: 'Nhà sản xuất' }, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'sfxmmc' }, { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any' , required: true, displayDecimals: 2}, { name: 'dw', label: 'Đơn vị' , required: true}, { name: 'sfdlCode', label: 'Nhóm thu phí', type: 'select', required: true, codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }, { name: 'sfdlmc', label: 'Tên nhóm phí', hideInForm: true }, { name: 'zxks', label: 'Khoa thực hiện mặc định', type: 'select', codeSelector: { action: 'Department_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }, { name: 'sqlx', label: 'Loại đăng ký', type: 'select', codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'ExamTypeID' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }], valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Khác' } }, { name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', required: true, visibleWhen: { field: 'sfdlCode', value: '13' }, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Phẫu thuật cấp 1' }, { value: '2', label: 'Phẫu thuật cấp 2' }, { value: '3', label: 'Phẫu thuật cấp 3' }, { value: '4', label: 'Phẫu thuật cấp 4' }], valueLabels: { '1': 'Phẫu thuật cấp 1', '2': 'Phẫu thuật cấp 2', '3': 'Phẫu thuật cấp 3', '4': 'Phẫu thuật cấp 4' } }, { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }], valueLabels: { '0': 'Được thanh toán', '1': 'Tự trả', '2': 'Tự trả theo loại', '3': 'Tự túc hoàn toàn', '4': 'Loại A', '5': 'Loại B', '6': 'Loại C' } }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }], valueLabels: { '1': 'Có', '0': 'Không' } }, { name: 'cxjje', label: 'Số tiền vượt giá trần', type: 'number', step: 'any', digitsOnly: true, valueLabels: { '0': '0.00', '': '0.00' } }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', allowNegative: true, hideInTable: true }, { name: 'jjcl', label: 'Chiến lược tính giá', type: 'select', required: true, defaultValue: '2', hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Theo thời lượng' }, { value: '2', label: 'Theo số lượng' }, { value: '3', label: 'Theo diện tích' }] }, { name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true }, { name: 'pzwh', label: 'Số đăng ký', hideInTable: true }, { name: 'ssbz', label: 'Cờ thực hiện', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'tsbz', label: 'Cờ đặc biệt', type: 'checkbox', hideInTable: true }, { name: 'sfbz', label: 'Cờ thu phí', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'wjdm', label: 'Mã giá', hideInTable: true }, { name: 'duration', label: 'Thời lượng (phút)', type: 'number', step: '1', hideInTable: true }, { name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }, { name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true, valueLabels: { '0': '0 — Chưa đồng bộ BHYT', '1': '1 — Đã đồng bộ BHYT', '2': '2 — Chưa có mã BHYT' } }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysChargeItem_GetFormJson', submitAction: 'SysChargeItem_SubmitForm', note: "BHYT ngoài không mở ở cổng mới — giữ chặn. Tỉ lệ BHYT sửa ở mục bên dưới.", rowActions: [{ label: 'Đổi trạng thái', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId' }, promptField: { name: 'zt', label: 'Trạng thái mới (1 hoặc 0)', allowedValues: ['0', '1'] } }] }} />
      </PremiumCatalogCard>
      <PremiumCatalogCard label="Tỉ lệ BHYT theo hạng mục">
        <ChargeItemYbblForm />
      </PremiumCatalogCard>
    </Shell>
  );
}
