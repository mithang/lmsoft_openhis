import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const metadata: Metadata = {
  title: 'Dân tộc | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Dân tộc (SysNation) — dữ liệu thật qua BaseAPI POST api/system/GetsysNationList.
 * Không ghi số dòng cứng trên giao diện: số thật đổi theo dữ liệu, live L5 đối chiếu tổng thật.
 * Cột thật: mzCode / mzmc / py. Viết lại từ trang shell BLOCKED-NO-API (dot-55 #60).
 * Vòng 22 S1 (LC-080/LC-082): lưới quản trị GetGridJson gốc chỉ nhận
 * keyword, repo GetList trả toàn bộ danh sách khớp từ khóa (bỏ qua
 * page/rows) nên bật clientPaging cắt lát 20 hàng/trang phía trình
 * duyệt — trước đây mọi trang hiện nguyên toàn bộ danh sách (cùng
 * defect LC-040/042). Phần đọc CatalogClient phía trên đã tự cắt lát
 * 10 hàng/trang, giữ nguyên.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dân tộc"
      intro={
        <>
          Danh sách dân tộc trong hệ thống — dùng khi khai báo dân tộc của bệnh nhân. Dữ liệu thật qua
          hệ thống gốc, tổng số dòng hiển thị theo dữ liệu tải về.
        </>
      }
    >
      <CatalogClient
        slug="dan-toc"
        testId="dan-toc"
        caption="Danh sách dân tộc"
        searchKeys={['mzmc', 'mzCode', 'py']}
        searchPlaceholder="Tìm kiếm dân tộc (tên / mã / mã vần)"
        columns={[
          { key: 'mzCode', header: 'Mã dân tộc', mono: true },
          { key: 'mzmc', header: 'Tên dân tộc' },
          { key: 'py', header: 'Mã vần', mono: true },
        ]}
        rowKeyFields={['mzCode']}
        source="Dữ liệu thật từ hệ thống gốc."
      />
      <BaseCrudClient config={{ title: "Quản trị dân tộc", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysNation_GetGridJson', idField: 'mzId', clientPaging: true, keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'mzCode', label: 'Mã dân tộc' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'mzmc', label: 'Tên dân tộc' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'mzmc' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysNation_GetFormJson', submitAction: 'SysNation_SubmitForm' }} />
    </CatalogPageShell>
  );
}
