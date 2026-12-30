import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Cửa sổ phát thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Cửa sổ phát thuốc (PharmacyWindow) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2421 review21: nhãn Tên/Mã + zt Hiệu lực đúng
 * PharmacyWindow Form/Index gốc (trước Tên cửa sổ/Mã cửa sổ/Trạng thái).
 * dot-2615 review106 slice1 (X-02): placeholder form nguyên văn
 * Form gốc (yfckmc/yfckCode đều "Vui lòng nhập tên" như gốc,
 * px rỗng) thay trùng nhãn mặc định BaseCrudClient.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="khoa-duoc"
        title="Cửa sổ phát thuốc"
        highlights={[
          { label: 'Phạm vi', value: 'Cửa sổ theo khoa dược' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Quản trị danh mục' },
        ]}
      >
        <p>Danh mục cửa sổ phát thuốc theo khoa dược — dữ liệu thật qua hệ thống gốc, đọc/ghi đúng thao tác gốc.</p>
      </DuLieuHero>
      <DuLieuSection icon="khoa-duoc" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Cửa sổ phát thuốc", keywordPlaceholder: 'Tên/Mã', description: "Cửa sổ phát thuốc: danh mục cửa sổ phát thuốc theo khoa dược. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'PharmacyWindow_GetWindowsInformation', idField: 'yfckId', fields: [{ name: 'yfckmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'yfckCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'PharmacyWindow_GetFormJson', submitAction: 'PharmacyWindow_SubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
