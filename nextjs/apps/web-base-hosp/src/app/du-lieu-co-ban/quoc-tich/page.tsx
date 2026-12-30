import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quốc tịch | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Quốc tịch (SysNationality) — 262 dòng thật qua BaseAPI POST api/system/GetsysNationalityList.
 * Cột thật: gjCode / gjmc / py. Viết lại từ trang stub BLOCKED-NO-API (dot-112 #124,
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
        title="Quốc tịch"
        highlights={[
          { label: 'Phạm vi', value: 'Quốc tịch của bệnh nhân' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Tra cứu · Quản trị' },
        ]}
      >
        <p>
        Danh sách 262 quốc tịch trong hệ thống — dùng khi khai báo quốc tịch của bệnh nhân. Dữ liệu thật qua
        hệ thống gốc. 
        Tên quốc tịch mẫu còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
        </p>
      </DuLieuHero>
      <DuLieuSection icon="quoc-te" eyebrow="Tra cứu" title="Tra cứu quốc tịch" description="Tìm theo tên, mã hoặc mã đầu chữ trong phần tra cứu chỉ đọc.">
        <CatalogClient
          slug="quoc-tich"
          testId="quoc-tich"
          caption="Danh sách quốc tịch"
          searchKeys={['gjmc', 'gjCode', 'py']}
          searchPlaceholder="Tìm kiếm quốc tịch (tên / mã / mã vần)"
          columns={[
            { key: 'gjCode', header: 'Mã quốc tịch', mono: true },
            { key: 'gjmc', header: 'Tên quốc tịch' },
            { key: 'py', header: 'Mã đầu chữ', mono: true },
          ]}
          rowKeyFields={['gjCode']}
          source="Dữ liệu thật từ hệ thống gốc."
        />
      </DuLieuSection>
      <DuLieuSection icon="quoc-te" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Quản trị quốc tịch", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysNationality_GetGridJson', idField: 'gjId', fields: [{ name: 'gjCode', label: 'Mã quốc tịch', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'gjmc', label: 'Tên quốc tịch', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'SysNationality_GetFormJson', submitAction: 'SysNationality_SubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
