import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quan hệ ủy quyền thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Quan hệ ủy quyền thuốc (SysMedicineAuthorityRelation) — dot-1501 +
 * dot-1520: đúng gốc Index/Form: lưới nhân viên (GetGridJson), nút
 * Quyền đã gán mở lưới phải read-only GetGridQx {gh, keyword, page,
 * rows} (cột name/qxCode/qxmc, tìm Mã quyền/Tên quyền), nút Gán quyền
 * mở cây checkbox GetAuthorityList {gh} (checkstate = đang gán), lưu
 * UpdateAuthority {gh, AuthorityList csv} nguyên payload gốc qua BFF
 * /api/base rồi tải lại lưới Qx đang mở. Bỏ prompt nhập mã quyền/GUID
 * raw của dot-1449 và bỏ Thêm/Sửa form quan hệ (gốc không có;
 * SubmitForm không có UI gốc gọi, sửa trên dòng nhân viên là ghi sai
 * đối tượng). Không nút giả. dot-2493: placeholder tìm
 * kiếm + thứ tự cột gh/Name/DepartmentName đúng lưới gốc
 * Index (DepartmentCode/zt giữ cột thông tin phụ).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quan hệ ủy quyền thuốc</h1>
      <BaseCrudClient config={{ title: "Quan hệ ủy quyền thuốc", keywordPlaceholder: 'Mã nhân viên/Họ tên/Khoa phòng', description: "Xem quyền ủy quyền thuốc đã gán và gán quyền cho nhân viên theo cây quyền gốc (thuốc đặc biệt, nhóm thu phí lớn, kháng sinh). Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineAuthorityRelation_GetGridJson', idField: 'Id', fields: [{ name: 'gh', label: 'Mã nhân viên' }, { name: 'Name', label: 'Họ tên' }, { name: 'DepartmentName', label: 'Khoa' }, { name: 'DepartmentCode', label: 'Mã khoa' }, { name: 'zt', label: 'Hiệu lực' }], medicineAuthorityAssignment: true, note: 'Bấm Quyền đã gán trên dòng nhân viên để xem lưới quyền hiện tại, hoặc Gán quyền để thay đổi. Chọn tổ chức theo phiên đăng nhập như các trang Base khác.' }} />
    </Shell>
  );
}
