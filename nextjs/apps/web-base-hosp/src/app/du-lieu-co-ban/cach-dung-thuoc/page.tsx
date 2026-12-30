import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuAmberNote, DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';
import { DRUG_USAGE_BFF_ROWS } from '@/lib/drug-dictionary';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Cách dùng thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Cách dùng thuốc (SysMedicineUsage) — 43 dòng thật qua BaseAPI
 * POST api/system/GetMediUsageList (AllowAnonymous, không cần token),
 * qua BFF GET /api/drug-usage đã có sẵn. Viết lại từ trang stub BLOCKED-NO-API (dot-113 #125).
 * 
 * Dữ liệu tham chiếu: 43 dòng này KHÔNG phải danh mục đầy đủ của SysMedicineUsage
 * (bảng gốc còn trường quản trị mà AllowAnonymous không trả).
 * Loại thuốc: yplx "1" = thuốc tây, "2" = thuốc đông y (theo schema DrugUsage).
 * Catalog này không có zt (zt chỉ ở DrugFormulationUsageVO / phần quản trị SysMedicineUsage bên dưới).
 * Tên cách dùng demo còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
 * dot-2432 review31 (A313/A316): đúng Index/Form gốc — cả hai Index
 * gốc không nút Xóa (Area chỉ Tạo mới/Sửa) nên bỏ deleteAction thừa
 * (DeleteForm/API/allowlist giữ nguyên), Form/lưới gốc không px nên
 * bỏ field px quản trị (sửa Ent overlay giữ px cũ, tạo mới null như
 * gốc không post px; cột px Catalog tham chiếu phía trên giữ nguyên),
 * zt nhãn Hiệu lực như gốc thay Trạng thái.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="thuoc"
        title="Cách dùng thuốc"
        highlights={[
          { label: 'Phạm vi', value: 'Cách dùng khi kê đơn' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Tra cứu · Quản trị' },
        ]}
      >
        <p>
        Danh sách 43 cách dùng thuốc (uống, tiêm, bôi…) — dùng khi kê đơn và ghi y lệnh. Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu, không phải danh mục đầy đủ của{' '}
        API gốc. Loại thuốc: “1” = thuốc tây, “2” = thuốc đông y.
        Tên cách dùng mẫu còn tiếng Trung ở vài dòng — hiển thị thô, không tự dịch.
        </p>
      </DuLieuHero>
      <DuLieuAmberNote testId="readonly-note">
        Phần ghi ở mục quản trị bên dưới.
      </DuLieuAmberNote>
      <DuLieuSection icon="thuoc" eyebrow="Tra cứu" title="Tra cứu cách dùng thuốc" description="Tìm theo tên, mã hoặc mã đầu chữ trong phần tra cứu chỉ đọc.">
        <CatalogClient
          slug="cach-dung-thuoc"
          testId="cach-dung-thuoc"
          caption="Danh sách cách dùng thuốc"
          searchKeys={['yfmc', 'yfCode', 'py']}
          searchPlaceholder="Tìm kiếm cách dùng (tên / mã / mã vần)"
          columns={[
            { key: 'yfCode', header: 'Mã cách dùng', mono: true },
            { key: 'yfmc', header: 'Tên cách dùng' },
            { key: 'yplx', header: 'Loại thuốc', mono: true },
            { key: 'py', header: 'Mã đầu chữ', mono: true },
            { key: 'px', header: 'Thứ tự', mono: true },
          ]}
          rowKeyFields={['yfCode']}
          source="Nguồn dữ liệu: cách dùng thuốc từ hệ thống gốc (máy chủ phân trang sẵn, trang lấy hết 43 dòng rồi tìm kiếm/phân trang phía trình duyệt)."
          fetchUrl={`/api/drug-usage?page=1&rows=${DRUG_USAGE_BFF_ROWS}`}
        />
      </DuLieuSection>
      <DuLieuSection icon="thuoc" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Quản trị cách dùng thuốc", keywordPlaceholder: 'Mã/Tên', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicineUsage_GetGridJson', idField: 'yfId', fields: [{ name: 'yfCode', label: 'Mã cách dùng', required: true, placeholder: '' }, { name: 'yfmc', label: 'Tên cách dùng', required: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'yplx', label: 'Loại thuốc', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc Tây' }, { value: '2', label: 'Thuốc Đông y' }] }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineUsage_GetFormJson', submitAction: 'SysMedicineUsage_SubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}
