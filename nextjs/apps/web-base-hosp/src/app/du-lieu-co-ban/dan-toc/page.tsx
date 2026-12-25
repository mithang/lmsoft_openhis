import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Dân tộc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Dân tộc (SysNation) — 71 dòng thật qua BaseAPI POST api/system/GetsysNationList.
 * Cột thật: mzCode / mzmc / py. Viết lại từ trang stub BLOCKED-NO-API (dot-112 #124,
 * bằng app-token His.NextJS → HIS.BaseAPI).
 * 
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dân tộc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách 71 dân tộc trong hệ thống — dùng khi khai báo dân tộc của bệnh nhân. Dữ liệu thật qua
        hệ thống gốc. 
        Tên dân tộc mẫu còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
      </p>
      <div className="mt-4">
        <CatalogClient
          slug="dan-toc"
          testId="dan-toc"
          caption="Danh sách dân tộc"
          searchKeys={['mzmc', 'mzCode', 'py']}
          searchPlaceholder="Tìm kiếm dân tộc (tên / mã / mã vần)"
          columns={[
            { key: 'mzCode', header: 'Mã dân tộc', mono: true },
            { key: 'mzmc', header: 'Tên dân tộc' },
            { key: 'py', header: 'Mã đầu chữ', mono: true },
          ]}
          rowKeyFields={['mzCode']}
          source="Dữ liệu thật từ hệ thống gốc."
        />
      </div>
      <BaseCrudClient config={{ title: "Quản trị dân tộc", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysNation_GetGridJson', idField: 'mzId', fields: [{ name: 'mzCode', label: 'Mã dân tộc', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'mzmc', label: 'Tên dân tộc', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'SysNation_GetFormJson', submitAction: 'SysNation_SubmitForm' }} />
    </Shell>
  );
}
