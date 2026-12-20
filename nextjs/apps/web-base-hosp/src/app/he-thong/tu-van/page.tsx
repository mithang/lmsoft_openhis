import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Hội chẩn / Tư vấn (Consult) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hội chẩn / Tư vấn</h1>
      <BaseCrudClient config={{ title: "Hội chẩn / Tư vấn", description: "Hội chẩn tư vấn: hội chẩn chuyên gia + hội chẩn thường theo khoa. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Consult_GetConsultListByDept', idField: 'zsId', fields: [{ name: 'zsCode', label: 'Mã hội chẩn' }, { name: 'zsmc', label: 'Tên hội chẩn' }, { name: 'ksCode', label: 'Mã khoa' , required: true}, { name: 'ys', label: 'Bác sĩ' }, { name: 'py', label: 'Mã đầu chữ' }, { name: 'xh', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zssl', label: 'Số phòng khám tạo', type: 'number', step: '1', required: true, hideInTable: true }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }], submitAction: 'Consult_CreateNormalConsult', hideEdit: true, flatSubmit: true, note: "Tạo hội chẩn chuyên gia có trong danh sách cho phép của máy chủ; biểu mẫu dưới tạo hội chẩn thường theo đúng trường bản gốc.", searchFields: [{ name: 'ksCode', label: 'Mã khoa' }] }} />
    </Shell>
  );
}
