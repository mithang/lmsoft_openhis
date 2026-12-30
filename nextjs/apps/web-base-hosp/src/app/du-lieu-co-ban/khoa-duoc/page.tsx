import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Khoa dược | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Khoa dược (PharmacyDepartment) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2388: "Danh sách khoa dược mở" (OpenMedicineIndex gốc, bảng
 * xt_yfbm_yp) còn thiếu hẳn UI dù 3 action đã có allowlist/schema —
 * nay ở trang con khoa-duoc/danh-sach-mo đúng trang Index riêng của
 * gốc, liên kết từ trang này.
 * dot-2421 review21: lưới đúng Index gốc — ynwbz/yjbmjb/fybz/mzzybz
 * chỉ ở Form gốc nên hideInTable (vẫn form+payload), zt nhãn Hiệu
 * lực như cột Index/checkbox Form gốc (trước Trạng thái + 4 cột thừa).
 * dot-2503 review68 slice3 (A408/A409): nhãn Tên/Mã đúng gốc (trước
 * Tên/Mã khoa dược) + thứ tự khớp cả Index lẫn Form bằng field
 * cột-only/form-only (tiền lệ dot-2495/2500): lưới Tên/Mã/Mã đầu
 * chữ/Mã khoa/Hiệu lực/audit/Thứ tự cuối, form Tên/Mã/Mã khoa
 * tương ứng/ynwbz/yjbmjb/fybz/mzzybz/py/px/zt.
 * dot-2579 review94 slice1 (A408/A409): placeholder form nguyên
 * văn Form gốc (Vui lòng nhập tên/mã/mã khoa, py/px rỗng) thay
 * trùng nhãn mặc định BaseCrudClient.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="khoa-duoc"
        title="Khoa dược"
        highlights={[
          { label: 'Phạm vi', value: 'Khoa dược' },
          { label: 'Liên kết', value: 'Danh sách khoa dược mở' },
          { label: 'Thao tác', value: 'Quản trị danh mục' },
        ]}
      >
        <p>Danh mục khoa dược và thuốc được mở cho khoa — dữ liệu thật qua hệ thống gốc, đọc/ghi đúng thao tác gốc.</p>
        <p className="mt-4">
          <Link href="/du-lieu-co-ban/khoa-duoc/danh-sach-mo" className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-white px-5 py-2 text-sm font-bold text-[#00215C] shadow-lg shadow-[#00215C]/30 transition hover:-translate-y-0.5 hover:bg-[#F4F9FC] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#003087]">
            Danh sách khoa dược mở →
          </Link>
        </p>
      </DuLieuHero>
      <DuLieuSection icon="khoa-duoc" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Khoa dược", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Dược: danh mục khoa dược + thuốc được mở cho khoa. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'PharmacyDepartment_GetGridJson', idField: 'yfbmId', fields: [{ name: 'yfbmmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'yfbmCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'py', label: 'Mã đầu chữ', hideInForm: true }, { name: 'ksCode', label: 'Mã khoa', hideInForm: true }, { name: 'ksCode', label: 'Mã khoa tương ứng', required: true, hideInTable: true, placeholder: 'Vui lòng nhập mã khoa' }, { name: 'ynwbz', label: 'Cờ trong/ngoài viện', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'yjbmjb', label: 'Cấp khoa dược', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Khoa dược cấp 1' }, { value: '2', label: 'Khoa dược cấp 2' }] }, { name: 'fybz', label: 'Cờ phát thuốc', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Không phát thuốc' }, { value: '1', label: 'Thuốc ngoại trú' }, { value: '2', label: 'Thuốc nội trú' }, { value: '3', label: 'Dùng chung ngoại trú/nội trú' }] }, { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'PharmacyDepartment_GetFormJson', submitAction: 'PharmacyDepartment_SubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
