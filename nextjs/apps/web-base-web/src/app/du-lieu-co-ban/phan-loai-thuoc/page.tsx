import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogHero } from '../PremiumCatalogHero';

export const metadata: Metadata = {
  title: 'Phân loại thuốc | Base Web',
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
      <PremiumCatalogHero eyebrow="Viet HIS — Dữ liệu cơ bản" title="Phân loại thuốc" />
      <BaseCrudClient config={{ title: "Phân loại thuốc", description: "Phân loại thuốc: nhóm thuốc theo tác dụng/nhóm điều trị. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineClassification_GetGridJson', idField: 'ypflId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'ypflCode', label: 'Mã phân loại' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'ypflmc', label: 'Tên phân loại' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'bz', label: 'Ghi chú' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'ypflmc' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineClassification_GetFormJson', submitAction: 'SysMedicineClassification_SubmitForm' }} />
    </Shell>
  );
}
