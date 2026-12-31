import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const metadata: Metadata = {
  title: 'Quốc tịch | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Quốc tịch (SysNationality) — dữ liệu thật qua BaseAPI POST api/system/GetsysNationalityList.
 * Không ghi số dòng cứng trên giao diện: số thật đổi theo dữ liệu, live L5 đối chiếu tổng thật.
 * Cột thật: gjCode / gjmc / py. Viết lại từ trang shell BLOCKED-NO-API (dot-55 #60).
 * Vòng 22 S1 (LC-075/LC-077): lưới quản trị GetGridJson gốc chỉ nhận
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
      title="Quốc tịch"
      intro={
        <>
          Danh sách quốc tịch trong hệ thống — dùng khi khai báo quốc tịch của bệnh nhân. Dữ liệu thật
          qua hệ thống gốc, tổng số dòng hiển thị theo dữ liệu tải về.
        </>
      }
    >
      <CatalogClient
        slug="quoc-tich"
        testId="quoc-tich"
        caption="Danh sách quốc tịch"
        searchKeys={['gjmc', 'gjCode', 'py']}
        searchPlaceholder="Tìm kiếm quốc tịch (tên / mã / mã vần)"
        columns={[
          { key: 'gjCode', header: 'Mã quốc tịch', mono: true },
          { key: 'gjmc', header: 'Tên quốc tịch' },
          { key: 'py', header: 'Mã vần', mono: true },
        ]}
        rowKeyFields={['gjCode']}
        source="Dữ liệu thật từ hệ thống gốc."
      />
      <BaseCrudClient config={{ title: "Quản trị quốc tịch", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysNationality_GetGridJson', idField: 'gjId', clientPaging: true, keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'gjCode', label: 'Mã quốc tịch' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'gjmc', label: 'Tên quốc tịch' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'gjmc' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysNationality_GetFormJson', submitAction: 'SysNationality_SubmitForm' }} />
    </CatalogPageShell>
  );
}
