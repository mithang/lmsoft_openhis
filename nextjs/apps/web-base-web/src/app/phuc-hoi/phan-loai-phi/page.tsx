import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../../du-lieu-co-ban/PremiumCatalogHero';
import { PremiumGuideStrip } from '../../danh-muc-thuoc/PremiumGuideStrip';

export const metadata: Metadata = {
  title: 'Phân loại phí phục hồi | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí phục hồi (RehabChargeClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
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
        title="Phân loại phí phục hồi"
        intro="Phân loại phí phục hồi chức năng: mã, tên và mã vần. Dùng để nhóm các khoản thu phục hồi."
        note="Dữ liệu thật qua API gốc · Đọc và ghi đúng thao tác gốc · Nhóm các khoản thu phục hồi."
      />
      <PremiumCatalogCard label="Phân loại phí phục hồi">
        <PremiumGuideStrip
          steps={[
            'Tìm phân loại theo tên hoặc mã.',
            'Thêm mới hoặc sửa mã, tên và mã vần của phân loại.',
            'Khoản thu phục hồi sẽ chọn phân loại từ danh sách này. Chỉ xóa phân loại chưa gắn khoản thu nào; phân loại đang được khoản thu dùng thì tắt Trạng thái thay vì xóa.',
          ]}
          emptyHint="Nếu bảng trống, hãy xóa từ khóa tìm kiếm. Nếu hiện lỗi tải dữ liệu, bấm Thử lại trong khung lỗi trước khi thêm phân loại mới."
        />
        <BaseCrudClient config={{ title: "Phân loại phí phục hồi", description: "Phân loại phí phục hồi chức năng: mã + tên + mã vần. Dùng để nhóm các khoản thu phục hồi. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeClassification_GetRehabChargeClassificationList', idField: 'sfflId', clientPaging: true, keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'Code', label: 'Mã phân loại' , required: true}, { name: 'Name', label: 'Tên phân loại' , required: true}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'Name' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'RehabChargeClassification_GetFormJson', submitAction: 'RehabChargeClassification_SubmitForm', deleteAction: 'RehabChargeClassification_DeleteForm' }} />
      </PremiumCatalogCard>
    </Shell>
  );
}
