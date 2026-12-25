import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { AgriSelectClient } from './AgriSelectClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân loại BH nông nghiệp | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân loại BH nông nghiệp (SysAgriInsuranceChargeCategory) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2480 review61 slice 1 (A443/A444): đúng Index/Form gốc —
 * nhãn Tên/Mã/Hiệu lực (trước Tên/Mã phân loại/Trạng thái) +
 * placeholder gốc; validator BFF + typed grid/select ở lib.
 * dot-2621 review108 X-02: py/px placeholder rỗng nguyên văn Form
 * gốc (trước thiếu nên mặc định trùng nhãn Mã đầu chữ/Thứ tự).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại BH nông nghiệp</h1>
      <BaseCrudClient config={{ title: "Phân loại BH nông nghiệp", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Phân loại phí bảo hiểm nông nghiệp: danh mục phân loại phí BH nông thôn. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysAgriInsuranceChargeCategory_GetGridJson', idField: 'dlId', fields: [{ name: 'dlmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'dlCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysAgriInsuranceChargeCategory_GetFormJson', submitAction: 'SysAgriInsuranceChargeCategory_SubmitForm' }} />
      <AgriSelectClient />
    </Shell>
  );
}
