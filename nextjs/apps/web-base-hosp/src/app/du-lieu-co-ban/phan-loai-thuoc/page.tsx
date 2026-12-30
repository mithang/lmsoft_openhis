import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân loại thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân loại thuốc (SysMedicineClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="danh-muc"
        title="Phân loại thuốc"
        highlights={[
          { label: 'Phạm vi', value: 'Phân loại dược' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Quản trị danh mục' },
        ]}
      >
        <p>Danh mục phân loại dược — dữ liệu thật qua hệ thống gốc, đọc/ghi đúng thao tác gốc.</p>
      </DuLieuHero>
      <DuLieuSection icon="danh-muc" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Phân loại thuốc", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Phân loại thuốc: danh mục phân loại dược. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineClassification_GetGridJson', idField: 'ypflId', fields: [{ name: 'ypflmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'ypflCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'bz', label: 'Ghi chú', required: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }], formAction: 'SysMedicineClassification_GetFormJson', submitAction: 'SysMedicineClassification_SubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
