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
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký truy cập (API)</h1>
      <BaseCrudClient config={{ title: "Đăng ký truy cập (API)", description: "Đăng ký truy cập API (SysRegistor): đăng ký ứng dụng truy cập + khóa truy cập (GetAccessKey). Khóa truy cập là thông tin nhạy cảm — BFF không hiển thị hay sinh khóa giả. Dữ liệu thật qua BaseController (Registor) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'Registor_GetRegistorList', idField: 'Id', fields: [{ name: 'RegName', label: 'Tên đăng ký' , required: true}, { name: 'RegCode', label: 'Mã đăng ký' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'Memo', label: 'Ghi chú' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'Registor_GetRegistorForm', submitAction: 'Registor_SubmitForm', note: "GetAccessKey (lộ khóa truy cập API) không mở ở portal mới — giữ chặn vì lý do an toàn." }} />
    </Shell>
  );
}
