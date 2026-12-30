import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuAmberNote, DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Dạng bào chế thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Dạng bào chế thuốc (SysMedicineFormulation) — 36 dòng thật qua BaseAPI
 * POST api/system/GetDrugFormulationUsageList (AllowAnonymous, không cần token),
 * qua BFF GET /api/drug-formulations đã có sẵn. Viết lại từ trang stub BLOCKED-NO-API (dot-113 #125).
 * 
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang):
 * - Response AllowAnonymous CHỈ có 3 field (jxCode / yfCode / zt) — KHÔNG có tên
 *   dạng bào chế (jxmc); cột "cách dùng liên hệ" là đúng trường yfCode (danh sách mã
 *   cách dùng ngăn bởi dấu phẩy), không suy thêm quan hệ.
 * - 36 dòng gồm 35 mã dạng bào chế riêng biệt — mã 34 xuất hiện 2 lần với cùng nội dung
 *   trong dữ liệu gốc, hiển thị đúng như response.
 * - 36 dòng này là dữ liệu tham chiếu, không phải danh mục đầy đủ của SysMedicineFormulation.
 *
 * dot-2500 (review 67 slice 3, A474/A475): quản trị đúng Index
 * gốc HOSP.Web (Tên/Mã/Mã đầu chữ/Hiệu lực/audit/Thứ tự cuối,
 * placeholder Tên/Mã/Mã đầu chữ) + Form gốc Areas (Tên, Mã,
 * Mã đầu chữ bắt buộc, Thứ tự trước checkbox Hiệu lực); px
 * khai 2 lần —
 * form (hideInTable) trước zt, cột (hideInForm) cuối lưới sau
 * audit — formFields/tableFields mỗi phía chỉ thấy một px.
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
        title="Dạng bào chế thuốc"
        highlights={[
          { label: 'Phạm vi', value: 'Dạng bào chế và cách dùng' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Tra cứu · Quản trị' },
        ]}
      >
        <p>
        Danh sách 36 dạng bào chế ↔ cách dùng — dùng khi nhập danh mục thuốc và đối chiếu dạng bào chế.
        Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu, không phải
        danh mục đầy đủ của API gốc. Lưu ý: hệ thống chỉ trả mã dạng bào chế, mã cách dùng liên hệ và trạng thái — không có tên dạng bào chế; Mã 34 xuất hiện 2
        lần với cùng nội dung trong dữ liệu gốc — hiển thị đúng như dữ liệu trả về.
        </p>
      </DuLieuHero>
      <DuLieuAmberNote testId="readonly-note">
        Phần ghi ở mục quản trị bên dưới.
      </DuLieuAmberNote>
      <DuLieuSection icon="thuoc" eyebrow="Tra cứu" title="Tra cứu dạng bào chế" description="Tìm theo mã dạng bào chế hoặc mã cách dùng liên hệ trong phần tra cứu chỉ đọc.">
        <CatalogClient
          slug="dang-bao-che"
          testId="dang-bao-che"
          caption="Danh sách dạng bào chế"
          searchKeys={['jxCode', 'yfCode']}
          searchPlaceholder="Tìm kiếm dạng bào chế (mã dạng / mã cách dùng liên hệ)"
          columns={[
            { key: 'jxCode', header: 'Mã dạng bào chế', mono: true },
            { key: 'yfCode', header: 'Cách dùng liên hệ (mã)', mono: true },
            { key: 'zt', header: 'Trạng thái', mono: true },
          ]}
          rowKeyFields={['jxCode']}
          source="Dữ liệu thật từ hệ thống gốc."
          fetchUrl="/api/drug-formulations"
        />
      </DuLieuSection>
      <DuLieuSection icon="thuoc" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Quản trị dạng bào chế", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicineFormulation_GetGridJson', idField: 'jxId', fields: [{ name: 'jxmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'jxCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '', hideInTable: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'SysMedicineFormulation_GetFormJson', submitAction: 'SysMedicineFormulation_SubmitForm', medicineDosageTree: true, note: 'Bấm Cách dùng liên quan trên dòng dạng bào chế để xem/tích cây cách dùng đang liên hệ như biểu mẫu gốc; lưu thay toàn bộ tập cách dùng đã chọn.' }} />
      </DuLieuSection>
    </Shell>
  );
}
