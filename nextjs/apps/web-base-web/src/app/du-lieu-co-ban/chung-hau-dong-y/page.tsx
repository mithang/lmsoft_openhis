import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogHero } from '../PremiumCatalogHero';

export const dynamic = 'force-dynamic';

/**
 * Chứng hậu Đông y (SysTCMSyndrome) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero eyebrow="Viet HIS — Dữ liệu cơ bản" title="Chứng hậu Đông y" />
      <BaseCrudClient config={{ title: "Chứng hậu Đông y", description: "Chứng hậu Đông y: mã + tên chứng hậu theo y học cổ truyền. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysTCMSyndrome_GetGridJson', idField: 'zhId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'zhCode', label: 'Mã chứng hậu' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'zhmc', label: 'Tên chứng hậu' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'zhmc' }, { name: 'wb', label: 'Mã ngũ bút' }, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, derived: { sourceField: 'OrganizeId', kind: 'allowEditByOrganizeId' }, valueLabels: { 'true': 'Được sửa', 'false': 'Không được sửa', '': 'Không được sửa' } }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysTCMSyndrome_GetFormJson', submitAction: 'SysTCMSyndrome_SubmitForm' }} />
    </Shell>
  );
}
