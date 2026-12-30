import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { SupplierSearch } from '@/components/SupplierSearch';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Nhà cung cấp thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-liệu-co-ban/nha-cung-cap-thuoc — Nhà cung cấp thuốc (dot-77 #70).
 * Danh mục NCC qua BFF /api/hosp/suppliers ← HOSP.API 5333 `MedicineSupplier/Query`
 * (token GUID tài khoản dịch vụ). Bảng NCC có tìm kiếm + phân trang; bấm 1 NCC →
 * trang chi tiết. Chỉ đọc; không nút thêm/sửa NCC, không đặt hàng (ghi, chờ quyết #1).
 * dot-2471 review 58 A396/A397: khối quản trị nhãn/thứ tự đúng Form/Index gốc
 * (Tên/Mã/Địa chỉ/Số điện thoại liên hệ/Mã đầu chữ/Thứ tự/Hiệu lực/Ghi chú/audit;
 * cột Index Địa chỉ liên hệ dùng nhãn form Địa chỉ, px trước audit thay vì cuối
 * cột Index vì một mảng fields dùng chung cột+form như nhóm catalog dot-1666,
 * Tổ chức do org phiên ép, Mã nhập tay chưa tự
 * sinh GetNewFieldUniqueValue blocked, bỏ Lxr không có ở gốc).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="to-chuc"
        title="Nhà cung cấp thuốc"
        highlights={[
          { label: 'Phạm vi', value: 'Nhà cung cấp thuốc' },
          { label: 'Tra cứu', value: 'Chỉ đọc, xem chi tiết' },
          { label: 'Quản trị', value: 'Nhà cung cấp thuốc' },
        ]}
      >
        <p>
        Danh mục nhà cung cấp thuốc (SysMedicineSupplier): bảng NCC có tìm kiếm theo tên/mã/mã vần và phân
        trang. Dữ liệu thật từ hệ thống gốc, chỉ đọc. Bấm “Xem chi tiết” để xem thông tin một nhà
        cung cấp.
        </p>
      </DuLieuHero>
      <DuLieuSection icon="to-chuc" eyebrow="Tra cứu" title="Tra cứu nhà cung cấp thuốc" description="Tìm theo tên, mã hoặc mã đầu chữ trong phần tra cứu chỉ đọc.">
        <SupplierSearch />
      </DuLieuSection>
      <DuLieuSection icon="to-chuc" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Quản trị nhà cung cấp thuốc", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'MedicineSupplier_GetGridJson', idField: 'gysId', fields: [{ name: 'gysmc', label: 'Tên', placeholder: 'Vui lòng nhập tên', required: true }, { name: 'gysCode', label: 'Mã', placeholder: 'Vui lòng nhập mã', required: true }, { name: 'Dz', label: 'Địa chỉ', placeholder: 'Vui lòng nhập địa chỉ', required: true }, { name: 'Lxdh', label: 'Số điện thoại liên hệ', placeholder: 'Vui lòng nhập số điện thoại liên hệ', required: true }, { name: 'py', label: 'Mã đầu chữ', placeholder: '', required: true }, { name: 'px', label: 'Thứ tự', placeholder: '', type: 'number', step: '1' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'Bz', label: 'Ghi chú', placeholder: '', type: 'textarea', hideInTable: true }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'MedicineSupplier_GetFormJson', submitAction: 'MedicineSupplier_SubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
