import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phương thức nhập/xuất thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất thuốc (SysMedicineStorageIOMode) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có). dot-2501 review 68:
 * nhãn/thứ tự cột-form đúng Index/Form gốc Tên/Mã/Cờ xuất/nhập kho/
 * Thứ tự/Hiệu lực/Thời gian tạo/Thời gian sửa cuối.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="vat-tu"
        title="Phương thức nhập/xuất thuốc"
        highlights={[
          { label: 'Phạm vi', value: 'Nhập/xuất kho dược' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Quản trị danh mục' },
        ]}
      >
        <p>Danh mục phương thức nhập/xuất kho dược — dữ liệu thật qua hệ thống gốc, đọc/ghi đúng thao tác gốc.</p>
      </DuLieuHero>
      <DuLieuSection icon="vat-tu" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Phương thức nhập/xuất thuốc", keywordPlaceholder: 'Tên/Mã', description: "Phương thức nhập/xuất thuốc: danh mục phương thức nhập/xuất kho dược. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineStorageIOMode_GetGridJson', idField: 'crkfsId', fields: [{ name: 'crkfsmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'crkfsCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineStorageIOMode_GetFormJson', submitAction: 'SysMedicineStorageIOMode_SubmitForm', deleteAction: 'SysMedicineStorageIOMode_DeleteForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
