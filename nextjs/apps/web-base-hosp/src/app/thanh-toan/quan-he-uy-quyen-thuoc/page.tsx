import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quan hệ ủy quyền thuốc (SysMedicineAuthorityRelation) — dot-1501:
 * đúng gốc Index/Form: lưới nhân viên (GetGridJson) + nút Gán quyền mở
 * cây checkbox GetAuthorityList {gh} (checkstate = đang gán), lưu
 * UpdateAuthority {gh, AuthorityList csv} nguyên payload gốc qua BFF
 * /api/base. Bỏ prompt nhập mã quyền/GUID raw của dot-1449 và bỏ
 * Thêm/Sửa form quan hệ (gốc không có; SubmitForm không có UI gốc gọi,
 * sửa trên dòng nhân viên là ghi sai đối tượng). Không nút giả.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quan hệ ủy quyền thuốc</h1>
      <BaseCrudClient config={{ title: "Quan hệ ủy quyền thuốc", description: "Gán ủy quyền thuốc cho nhân viên theo cây quyền gốc (thuốc đặc biệt, nhóm thu phí lớn, kháng sinh). Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineAuthorityRelation_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Nhân viên' }, { name: 'gh', label: 'Mã bác sĩ' }, { name: 'DepartmentName', label: 'Khoa' }, { name: 'DepartmentCode', label: 'Mã khoa' }, { name: 'zt', label: 'Trạng thái' }], medicineAuthorityAssignment: true, note: 'Chưa mở ở cổng mới: lưới quyền đã gán phía phải của trang gốc (GetGridQx) — quyền hiện tại xem bằng dấu tích trong Gán quyền. Chọn tổ chức theo phiên đăng nhập như các trang Base khác.' }} />
    </Shell>
  );
}
