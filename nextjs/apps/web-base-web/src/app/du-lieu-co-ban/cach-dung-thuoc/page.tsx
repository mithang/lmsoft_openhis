import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';
import { DRUG_USAGE_BFF_ROWS } from '@/lib/drug-dictionary';

export const metadata: Metadata = {
  title: 'Cách dùng thuốc | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Cách dùng thuốc (SysMedicineUsage) — dữ liệu thật qua BaseAPI
 * POST api/system/GetMediUsageList (AllowAnonymous, không cần token),
 * qua BFF GET /api/drug-usage đã có sẵn. Viết lại từ trang stub BLOCKED-NO-API (dot-113 #125).
 * 
 * Dữ liệu tham chiếu: danh sách này KHÔNG phải danh mục đầy đủ của SysMedicineUsage
 * (bảng gốc còn trường quản trị mà AllowAnonymous không trả).
 * Tên cách dùng yfmc là cột varchar(50) tính theo byte: form khai
 * maxBytes 50 (vòng 21 S2, LC-055) chặn trước khi ghi kèm thông báo
 * rõ giới hạn, BFF chốt lại cùng luật — không còn lỗi cắt cụt bị báo
 * sai "Không kết nối được cơ sở dữ liệu" như live vòng 20.
 * Loại thuốc: yplx "1" = thuốc tây, "2" = thuốc đông y (theo schema DrugUsage).
 * Trạng thái: zt "1" = đang dùng. Tên cách dùng demo còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Cách dùng thuốc"
      intro={
        <>
          Danh sách cách dùng thuốc (uống, tiêm, bôi…) — dùng khi kê đơn và ghi y lệnh. Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu, không phải danh mục đầy đủ
          của API gốc. Tên cách dùng mẫu còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
        </>
      }
    >
      <CatalogClient
        slug="cach-dung-thuoc"
        testId="cach-dung-thuoc"
        caption="Danh sách cách dùng thuốc"
        searchKeys={['yfmc', 'yfCode', 'py', 'searchText']}
        searchPlaceholder="Tìm kiếm cách dùng (tên / mã / mã vần, gõ không dấu vẫn khớp)"
        columns={[
          { key: 'yfCode', header: 'Mã cách dùng', mono: true },
          { key: 'yfmc', header: 'Tên cách dùng' },
          { key: 'yplx', header: 'Loại thuốc', valueLabels: { '1': 'Thuốc Tây', '2': 'Thuốc Đông y' } },
          { key: 'py', header: 'Mã vần', mono: true },
          { key: 'px', header: 'Thứ tự', mono: true },
          { key: 'zt', header: 'Trạng thái', valueLabels: { '1': 'Đang dùng', '0': 'Ngừng dùng' } },
        ]}
        rowKeyFields={['yfCode']}
        source="Nguồn dữ liệu: cách dùng thuốc từ hệ thống gốc (máy chủ phân trang sẵn, trang lấy danh sách rồi tìm kiếm/phân trang phía trình duyệt)."
        fetchUrl={`/api/drug-usage?page=1&rows=${DRUG_USAGE_BFF_ROWS}`}
      />
      <BaseCrudClient config={{ title: "Quản trị cách dùng thuốc", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicineUsage_GetGridJson', idField: 'yfId', keywordPlaceholder: 'Tên/Mã', fields: [{ name: 'yfCode', label: 'Mã cách dùng', required: true }, { name: 'yfmc', label: 'Tên cách dùng', required: true, maxBytes: 50 }, { name: 'py', label: 'Mã vần', required: true, autoFrom: 'yfmc' }, { name: 'yplx', label: 'Loại thuốc', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc Tây' }, { value: '2', label: 'Thuốc Đông y' }], valueLabels: { '1': 'Thuốc Tây', '2': 'Thuốc Đông y' } }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineUsage_GetFormJson', submitAction: 'SysMedicineUsage_SubmitForm', deleteAction: 'SysMedicineUsage_DeleteForm' }} />
    </CatalogPageShell>
  );
}
