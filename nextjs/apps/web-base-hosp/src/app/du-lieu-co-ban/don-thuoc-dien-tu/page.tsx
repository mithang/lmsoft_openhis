import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đơn thuốc điện tử (SysMedicineElectronicPrescription) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn thuốc điện tử</h1>
      <BaseCrudClient config={{ title: "Đơn thuốc điện tử", description: "Đơn thuốc điện tử: tra cứu đơn thuốc điện tử theo mã thuốc/quốc gia. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineElectronicPrescription_GetGridJson', idField: 'Id', fields: [{ name: 'medListCodg', label: 'Mã thuốc BHYT' }, { name: 'natDrugNo', label: 'Mã thuốc quốc gia' }, { name: 'genname', label: 'Tên gốc' }, { name: 'prodname', label: 'Tên sản phẩm' }, { name: 'regName', label: 'Tên đăng ký', hideInForm: true }, { name: 'listType', label: 'Loại danh mục', hideInForm: true }, { name: 'listTypeName', label: 'Tên loại danh mục', hideInForm: true }, { name: 'specName', label: 'Tên quy cách', hideInForm: true }, { name: 'prdrName', label: 'Nhà sản xuất', hideInForm: true }, { name: 'aprvno', label: 'Số đăng ký', hideInForm: true }, { name: 'dosformName', label: 'Tên dạng bào chế', hideInForm: true }, { name: 'minPacunt', label: 'Đơn vị đóng gói nhỏ nhất', hideInForm: true }, { name: 'minPacCnt', label: 'Số lượng đóng gói nhỏ nhất', hideInForm: true }, { name: 'minPrepunt', label: 'Đơn vị bào chế nhỏ nhất', hideInForm: true }, { name: 'poolareaNo', label: 'Mã vùng quỹ chung', hideInForm: true }, { name: 'poolareaName', label: 'Tên vùng quỹ chung', hideInForm: true }, { name: 'dualchnlFlag', label: 'Cờ hai kênh', hideInForm: true }, { name: 'begntime', label: 'Thời gian bắt đầu', hideInForm: true }, { name: 'endtime', label: 'Thời gian kết thúc', hideInForm: true }], note: "Gốc chỉ đọc — không có thêm/sửa/xóa để mở.", hideKeyword: true, searchFields: [{ name: 'genname', label: 'Tên thuốc' }, { name: 'medListCodg', label: 'Mã BHYT quốc gia' }] }} />
    </Shell>
  );
}
