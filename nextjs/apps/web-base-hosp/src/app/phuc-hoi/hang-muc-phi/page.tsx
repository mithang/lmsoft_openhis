import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Hạng mục phí phục hồi | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Hạng mục phí phục hồi (RehabChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 *
 * dot-2583 review95 (A174 Form): Index.cshtml gốc chỉ Tạo mới +
 * Sửa, không nút Xóa — bỏ deleteAction (trước hiện Xóa phá hủy
 * không có ở gốc; DeleteForm action gốc vẫn qua BFF/allowlist).
 * Một mảng fields dùng chung làm cột bảng lệch thứ tự Index gốc
 * (Tên/Mã/Phân loại/Mã đầu chữ/Phương thức tính phí/Hiệu lực/
 * Thời gian tạo/Thời gian sửa cuối/Thứ tự) và px/zt đảo so Form
 * gốc (Tổ chức phiên ép/Tên/Mã/Mã đầu chữ/Phương thức tính phí/
 * Phân loại/Thứ tự/Hiệu lực) — tách bản cột-only hideInForm giữ
 * thứ tự Index + bản form-only hideInTable đúng thứ tự Form
 * (required/optionsAction ở bản form, options nhãn ở bản cột
 * CollectionMethod). Input gốc không placeholder nên placeholder
 * rỗng thay nhãn trùng; select giữ ==Vui lòng chọn== gốc. Mã tự
 * sinh GetNewFieldUniqueValue + py tự suy toShouPin: residual
 * blocked/không thư viện pinyin, nhập tay như hiện tại.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hạng mục phí phục hồi</h1>
      <BaseCrudClient config={{ title: "Hạng mục phí phục hồi", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Hạng mục phí phục hồi: danh mục hạng mục thu phí phục hồi chức năng theo phân loại phí. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeItem_GetRehabChargeItemList', idField: 'sfxmId', fields: [{ name: 'Name', label: 'Tên', hideInForm: true }, { name: 'Code', label: 'Mã', hideInForm: true }, { name: 'sfflName', label: 'Phân loại', hideInForm: true }, { name: 'py', label: 'Mã đầu chữ', hideInForm: true }, { name: 'CollectionMethod', label: 'Phương thức tính phí', hideInForm: true, options: [{ value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }] }, { name: 'zt', label: 'Hiệu lực', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }, { name: 'Name', label: 'Tên', required: true, hideInTable: true, placeholder: '' }, { name: 'Code', label: 'Mã', required: true, hideInTable: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }, { name: 'CollectionMethod', label: 'Phương thức tính phí', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }] }, { name: 'sfflCode', label: 'Phân loại', type: 'select', required: true, hideInTable: true, optionsAction: 'RehabChargeItem_GetsfflBindSelect' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực', hideInTable: true }], formAction: 'RehabChargeItem_GetFormJson', submitAction: 'RehabChargeItem_SubmitForm' }} />
    </Shell>
  );
}
