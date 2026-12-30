import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chứng hậu Đông y | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Chứng hậu Đông y (SysTCMSyndrome) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2502 (review 68 slice 2, A490/A491): cột lưới đúng Index gốc
 * Tên/Mã/Mã đầu chữ/Mã Wubi/Cho phép sửa/Hiệu lực/audit/Thứ tự px
 * cuối; px khai 2 lần — form (hideInTable) trước zt đúng Form gốc,
 * cột (hideInForm) cuối lưới (tiền lệ dot-2495). DB demo xt_zyzh
 * 0 dòng là thật: description giải thích lưới trống, không fake
 * dữ liệu mẫu; bản ghi dùng chung OrganizeId='*' Cho phép sửa tắt
 * và Sửa bị chặn như btn_edit gốc (editGateAllowEdit).
 * dot-2579 review94 slice1 (A490/A491): placeholder form nguyên
 * văn Form gốc (Vui lòng nhập tên/mã, py/wb/px rỗng).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Đông y"
        icon="chan-doan"
        title="Chứng hậu Đông y"
        highlights={[
          { label: 'Phạm vi', value: 'Chứng hậu Đông y' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Quản trị danh mục' },
        ]}
      >
        <p>Danh mục chứng hậu dùng trong khám Đông y — dữ liệu thật qua hệ thống gốc. Bản ghi dùng chung chỉ xem; lưới trống nghĩa là chưa có chứng hậu nào cho tổ chức của phiên đăng nhập hoặc từ khóa không khớp.</p>
      </DuLieuHero>
      <DuLieuSection icon="chan-doan" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Chứng hậu Đông y", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Chứng hậu Đông y: danh mục chứng hậu dùng trong khám Đông y, dữ liệu thật qua API gốc. Lưới trống nghĩa là chưa có chứng hậu nào cho tổ chức của phiên đăng nhập hoặc từ khóa không khớp — bấm Thêm mới để tạo chứng hậu đầu tiên, không có dữ liệu mẫu. Bản ghi dùng chung (Cho phép sửa tắt) chỉ xem, không sửa được như bản gốc.", listAction: 'SysTCMSyndrome_GetGridJson', idField: 'zhId', fields: [{ name: 'zhmc', label: 'Tên' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'zhCode', label: 'Mã' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'py', label: 'Mã đầu chữ' , required: true, placeholder: ''}, { name: 'wb', label: 'Mã Wubi', placeholder: '' }, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'SysTCMSyndrome_GetFormJson', submitAction: 'SysTCMSyndrome_SubmitForm', editGateAllowEdit: true }} />
      </DuLieuSection>
    </Shell>
  );
}
