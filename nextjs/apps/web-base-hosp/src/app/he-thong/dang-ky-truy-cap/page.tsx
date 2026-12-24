import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đăng ký truy cập (API) (Registor) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký truy cập</h1>
      <BaseCrudClient config={{ title: "Đăng ký truy cập", keywordPlaceholder: 'Tên/Mã', description: "Đăng ký truy cập: đăng ký ứng dụng truy cập + khóa truy cập. Khóa truy cập là thông tin nhạy cảm — máy chủ không hiển thị hay sinh khóa giả. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Registor_GetRegistorList', idField: 'Id', fields: [{ name: 'RegName', label: 'Tên đăng ký' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'RegCode', label: 'Mã' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'AuthorizedLev', label: 'Cấp quyền', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Đăng nhập mô phỏng' }, { value: '1', label: 'Truy cập bằng salt' }, { value: '2', label: 'Truy cập bằng token' }] }, { name: 'AuthorizedPeriod', label: 'Thời hạn ủy quyền', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Dài hạn' }, { value: '1', label: 'Tháng' }, { value: '2', label: 'Nửa năm' }, { value: '3', label: 'Năm' }] }, { name: 'py', label: 'Mã đầu chữ' , required: true}, { name: 'Memo', label: 'Ghi chú' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Registor_GetRegistorForm', submitAction: 'Registor_SubmitForm', note: "(lộ khóa truy cập API) không mở ở cổng mới — giữ chặn vì lý do an toàn." }} />
    </Shell>
  );
}
