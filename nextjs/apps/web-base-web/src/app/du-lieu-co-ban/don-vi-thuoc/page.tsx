import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogHero } from '../PremiumCatalogHero';

export const metadata: Metadata = {
  title: 'Đơn vị thuốc | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Đơn vị thuốc (SysMedicineUnit) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * Vòng 21 S1 (LC-040/LC-042): GetGridJson gốc chỉ nhận keyword, repo
 * GetList trả toàn bộ danh sách khớp từ khóa (bỏ qua page/rows) nên
 * bật clientPaging cắt lát 20 hàng/trang phía trình duyệt — trước đây
 * mọi trang hiện nguyên toàn bộ danh sách (live: 87 hàng, pager 1/5).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero eyebrow="Viet HIS — Dữ liệu cơ bản" title="Đơn vị thuốc" />
      <BaseCrudClient config={{ title: "Đơn vị thuốc", description: "Đơn vị tính của thuốc: viên, gói, lọ… Mã + tên + thứ tự. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineUnit_GetGridJson', idField: 'ypdwId', clientPaging: true, keywordPlaceholder: 'Tên/Mã', fields: [{ name: 'ypdwCode', label: 'Mã đơn vị' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'ypdwmc', label: 'Tên đơn vị' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineUnit_GetFormJson', submitAction: 'SysMedicineUnit_SubmitForm' }} />
    </Shell>
  );
}
