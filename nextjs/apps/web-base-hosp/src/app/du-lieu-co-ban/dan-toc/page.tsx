import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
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
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Hành chính"
        icon="quoc-te"
        title="Dân tộc"
        highlights={[
          { label: 'Phạm vi', value: 'Dân tộc của bệnh nhân' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Tra cứu · Quản trị' },
        ]}
      >
        <p>
        Danh sách 71 dân tộc trong hệ thống — dùng khi khai báo dân tộc của bệnh nhân. Dữ liệu thật qua
        hệ thống gốc. 
        Tên dân tộc mẫu còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
        </p>
      </DuLieuHero>
      <DuLieuSection icon="quoc-te" eyebrow="Tra cứu" title="Tra cứu dân tộc" description="Tìm theo tên, mã hoặc mã đầu chữ trong phần tra cứu chỉ đọc.">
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
      </DuLieuSection>
      <DuLieuSection icon="quoc-te" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Quản trị dân tộc", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysNation_GetGridJson', idField: 'mzId', fields: [{ name: 'mzCode', label: 'Mã dân tộc', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'mzmc', label: 'Tên dân tộc', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'SysNation_GetFormJson', submitAction: 'SysNation_SubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
