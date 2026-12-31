import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../../du-lieu-co-ban/PremiumCatalogHero';
import { PremiumGuideStrip } from '../../danh-muc-thuoc/PremiumGuideStrip';

export const metadata: Metadata = {
  title: 'Khoản thu phục hồi | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Khoản thu phục hồi (RehabChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Phục hồi chức năng"
        title="Khoản thu phục hồi"
        intro="Khoản thu phục hồi chức năng: mã, tên, mã vần và phân loại phí gắn kèm."
        note="Dữ liệu thật qua API gốc · Đọc và ghi đúng thao tác gốc · Tính phí theo số lần hoặc thời lượng."
      />
      <PremiumCatalogCard label="Khoản thu phục hồi">
        <PremiumGuideStrip
          steps={[
            'Tìm khoản thu theo tên hoặc mã.',
            'Thêm mới hoặc sửa mã, tên, phương thức tính phí và phân loại phí. Tạo mới chọn Số lần dịch vụ hoặc Thời lượng; bản ghi cũ hiện Thời lượng (mặc định cũ) thì giữ nguyên hoặc đổi sang Thời lượng.',
            'Kiểm tra lại phân loại phí gắn kèm trước khi lưu.',
          ]}
          emptyHint="Nếu bảng trống, hãy xóa từ khóa tìm kiếm. Nếu hiện lỗi tải dữ liệu, bấm Thử lại trong khung lỗi; không lưu khi danh sách phân loại phí chưa tải được."
        />
        <BaseCrudClient config={{ title: "Khoản thu phục hồi", description: "Khoản thu phục hồi chức năng: mã + tên + mã vần + phân loại phí gắn kèm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeItem_GetRehabChargeItemList', idField: 'sfxmId', clientPaging: true, keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'Code', label: 'Mã khoản thu' , required: true}, { name: 'Name', label: 'Tên khoản thu' , required: true}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'Name' }, { name: 'CollectionMethod', label: 'Phương thức tính phí', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }, { value: '0', label: 'Thời lượng (mặc định cũ)' }], valueLabels: { '1': 'Số lần dịch vụ', '2': 'Thời lượng', '0': 'Thời lượng' } }, { name: 'sfflCode', label: 'Phân loại phí', type: 'select', required: true, codeSelector: { action: 'RehabChargeItem_GetsfflBindSelect', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }, { name: 'sfflName', label: 'Tên phân loại phí', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'RehabChargeItem_GetFormJson', submitAction: 'RehabChargeItem_SubmitForm', deleteAction: 'RehabChargeItem_DeleteForm' }} />
      </PremiumCatalogCard>
    </Shell>
  );
}
