import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { requireOperator } from '@/lib/require-operator';
import { AntibioticTypeClient } from './AntibioticTypeClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Tra cứu loại kháng sinh | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Loại kháng sinh (AntibioticType) — dot-2415 (review 17/100):
 * master-detail đúng gốc AntibioticTypeQuerry.cshtml (nhóm lớn cấp 1
 * trái, phân loại chi tiết cấp 2 phải theo nhóm lớn đã chọn) thay
 * BaseCrudClient một lưới cấp 1 cũ (cấp 2 tạo ra không xem/sửa/xóa
 * được). Dữ liệu thật qua BFF /api/base ← HOSP.API BaseController
 * AntibioticType_* (SelectGridList/GetById/SubmitForm/DeleteData).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="khang-sinh"
        title="Tra cứu loại kháng sinh"
        highlights={[
          { label: 'Phạm vi', value: 'Nhóm lớn · Phân loại chi tiết' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Quản trị hai cấp' },
        ]}
      >
        <p>Phân loại kháng sinh hai cấp: nhóm lớn cấp một và phân loại chi tiết cấp hai theo nhóm đã chọn — dữ liệu thật qua hệ thống gốc.</p>
      </DuLieuHero>
      <DuLieuSection icon="khang-sinh" eyebrow="Phân loại hai cấp" title="Nhóm lớn và phân loại chi tiết" description="Chọn nhóm lớn để xem và quản trị phân loại chi tiết tương ứng.">
        <AntibioticTypeClient />
      </DuLieuSection>
    </Shell>
  );
}
