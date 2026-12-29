import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { DuLieuHero, DuLieuSection } from '../../DuLieuPremium';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Danh sách khoa dược mở | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Danh sách khoa dược mở (PharmacyDepartment OpenMedicineIndex gốc
 * HOSP.Web, bảng xt_yfbm_yp) — dot-2388: tính năng Partial còn thiếu
 * hẳn UI dù 3 action đã có allowlist BFF + schema typed (dot-2367).
 * Lưới gốc: Id (khóa ẩn) / yfbmmc / dlmc / zt Hiệu lực / audit / px,
 * tìm Tên/Mã/Mã đầu chữ, chỉ Tạo mới + Sửa (không xóa). Form gốc bắt
 * buộc khoa dược (select PharmacyWindow_PharmacyDepartmentList
 * yfbmCode/yfbmmc) + nhóm thu phí lớn (select
 * ChargeCategory_GetTreeSelectJson), px, zt checkbox Hiệu lực mặc
 * định tích; tổ chức theo phiên đăng nhập như các trang Base khác
 * (BFF tự truyền OrganizeId, backend RequireMedicalOrg).
 * dot-2495 (review 66): px khai 2 lần — form (hideInTable) trước
 * zt đúng OpenMadicineForm gốc, cột (hideInForm) cuối lưới sau
 * audit đúng OpenMedicineIndex gốc; formFields/tableFields mỗi
 * phía chỉ thấy một px nên payload/cột không trùng.
 * dot-2615 review106 slice1 (X-02): px form placeholder rỗng
 * nguyên văn OpenMadicineForm gốc, thay trùng nhãn mặc định.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3313 premium đợt 4: hero + thẻ quản trị như 18 màn
          danh mục; liên kết về và config CRUD giữ nguyên. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="khoa-duoc"
        title="Danh sách khoa dược mở"
        highlights={[
          { label: 'Phạm vi', value: 'Nhóm thu phí lớn được mở theo khoa dược' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Tạo mới và sửa, không xóa' },
        ]}
      >
        <p>Hạn chế thuốc theo khoa dược: khoa dược chỉ nhập kho/phát thuốc thuộc nhóm thu phí lớn được mở.</p>
      </DuLieuHero>
      <p className="mb-2 text-sm text-slate-600">
        <Link href="/du-lieu-co-ban/khoa-duoc" className="inline-flex min-h-[44px] min-w-[44px] items-center text-[#0A4D73] underline rounded-full bg-white px-4 font-semibold shadow-sm ring-1 ring-[#C7DFEE] transition hover:bg-[#F4F9FC]">
          ← Khoa dược
        </Link>
      </p>
      <DuLieuSection icon="khoa-duoc" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Danh sách khoa dược mở", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Hạn chế thuốc theo khoa dược: khoa dược chỉ nhập kho/phát thuốc thuộc nhóm thu phí lớn được mở (ví dụ khoa Đông y chỉ mở nhóm thuốc Đông y). Dữ liệu thật qua API gốc — tạo mới/sửa đúng thao tác gốc, không xóa.", listAction: 'PharmacyDepartment_GetOpenMedicineGridJson', idField: 'Id', fields: [{ name: 'yfbmmc', label: 'Tên khoa dược', hideInForm: true }, { name: 'yfbmCode', label: 'Mã khoa dược', type: 'select', required: true, hideInTable: true, optionsAction: 'PharmacyWindow_PharmacyDepartmentList', optionsValueField: 'yfbmCode', optionsLabelField: 'yfbmmc' }, { name: 'dlmc', label: 'Tên nhóm lớn', hideInForm: true }, { name: 'dlCode', label: 'Mã nhóm thu phí lớn', type: 'select', required: true, hideInTable: true, optionsAction: 'ChargeCategory_GetTreeSelectJson' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'PharmacyDepartment_GetOpenMedicineFormJson', submitAction: 'PharmacyDepartment_OpenMedicineSubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
