import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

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
      <ThanhToanHero
        title="Quan hệ ủy quyền thuốc"
        group="Ủy quyền và y lệnh"
        accent="indigo"
        iconPaths={["M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", "m9 12 2 2 4-4"]}
        description="Xem quyền ủy quyền thuốc đã gán và gán quyền cho nhân viên theo cây quyền gốc: thuốc đặc biệt, nhóm thu phí lớn và kháng sinh."
        chips={["Gán quyền theo nhân viên", "Thuốc đặc biệt và kháng sinh", "Nhóm thu phí lớn"]}
        highlights={[
          { value: '5 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: 'Theo cây quyền gốc', label: 'Gán quyền theo cây quyền của hệ thống gốc' },
          { value: 'Mã nhân viên/Họ tên/Khoa phòng', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm nhân viên theo mã, họ tên hoặc khoa phòng", "Xem quyền ủy quyền thuốc đã gán", "Gán quyền theo cây quyền gốc", "Kiểm tra thuốc đặc biệt và kháng sinh"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Quan hệ ủy quyền thuốc", keywordPlaceholder: 'Mã nhân viên/Họ tên/Khoa phòng', description: "Xem quyền ủy quyền thuốc đã gán và gán quyền cho nhân viên theo cây quyền gốc (thuốc đặc biệt, nhóm thu phí lớn, kháng sinh). Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineAuthorityRelation_GetGridJson', idField: 'Id', fields: [{ name: 'gh', label: 'Mã nhân viên' }, { name: 'Name', label: 'Họ tên' }, { name: 'DepartmentName', label: 'Khoa' }, { name: 'DepartmentCode', label: 'Mã khoa' }, { name: 'zt', label: 'Hiệu lực' }], medicineAuthorityAssignment: true, note: 'Bấm Quyền đã gán trên dòng nhân viên để xem lưới quyền hiện tại, hoặc Gán quyền để thay đổi. Chọn tổ chức theo phiên đăng nhập như các trang Base khác.' }} />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
