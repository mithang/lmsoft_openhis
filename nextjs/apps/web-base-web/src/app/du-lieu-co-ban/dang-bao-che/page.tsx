import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';
import { DrugFormulationTabs } from './DrugFormulationTabs';
import { FormulationUsageLink } from './FormulationUsageLink';

export const metadata: Metadata = {
  title: 'Dạng bào chế thuốc | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Dạng bào chế thuốc (SysMedicineFormulation) — dữ liệu thật qua BaseAPI
 * POST api/system/GetDrugFormulationUsageList (AllowAnonymous, không cần token),
 * qua BFF GET /api/drug-formulations đã có sẵn. Viết lại từ trang stub BLOCKED-NO-API (dot-113 #125).
 * 
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang):
 * - Response AllowAnonymous CHỈ có 3 field (jxCode / yfCode / zt) — KHÔNG có tên
 *   dạng bào chế (jxmc). dot-1515: cột "cách dùng liên hệ" hiện yfLabel
 *   ("Tên cách dùng (mã)") do BFF tra SysMedicine_GetUsageFloat đã
 *   allowlist, lỗi lookup giữ mã thô; không suy thêm quan hệ.
 *   dot-1525: cột dạng bào chế hiện jxLabel do BFF tra
 *   SysMedicineFormulation_GetListSelectJson đã allowlist (zt='1'),
 *   mã ngoài danh sách/lookup lỗi giữ mã; nút "Liên hệ cách dùng" ở
 *   mục quản trị mở panel checkbox GetDosageTree như CorrelationUsage
 *   gốc thay prompt nhập mã.
 * - Mã dạng bào chế có thể trùng trong dữ liệu gốc, hiển thị đúng như dữ liệu trả về.
 * - Danh sách này là dữ liệu tham chiếu, không phải danh mục đầy đủ của SysMedicineFormulation.
 * - Tab "Liên hệ cách dùng" gộp trang con cũ /lien-he-cach-dung vào đây (cùng dữ liệu
 *   liên hệ jxCode ↔ yfCode; route cũ redirect sang ?tab=lien-he-cach-dung).
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const defaultTab = sp.tab === 'lien-he-cach-dung' ? 'lien-he' : 'bang';
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dạng bào chế thuốc"
      intro={
        <>
          Danh sách dạng bào chế ↔ cách dùng — dùng khi nhập danh mục thuốc và đối chiếu dạng bào chế.
          Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu, không phải
          danh mục đầy đủ của API gốc. Tên dạng bào chế và tên cách dùng liên hệ được tra thêm từ danh mục gốc, mã không tra được giữ nguyên mã. Mã dạng bào chế trùng trong dữ liệu gốc được hiển thị đúng như dữ liệu trả về.
        </>
      }
    >
      <DrugFormulationTabs
        defaultTab={defaultTab}
        table={
          <CatalogClient
            slug="dang-bao-che"
            testId="dang-bao-che"
            caption="Danh sách dạng bào chế"
            searchKeys={['jxCode', 'jxLabel', 'yfCode', 'yfLabel', 'searchText']}
            searchPlaceholder="Tìm kiếm dạng bào chế (tên/mã dạng / cách dùng liên hệ, gõ không dấu vẫn khớp)"
            columns={[
              { key: 'jxLabel', header: 'Dạng bào chế' },
              { key: 'yfLabel', header: 'Cách dùng liên hệ' },
              { key: 'zt', header: 'Trạng thái', valueLabels: { '1': 'Đang dùng', '0': 'Ngừng dùng' } },
            ]}
            rowKeyFields={['jxCode']}
            source="Dữ liệu thật từ hệ thống gốc."
            fetchUrl="/api/drug-formulations"
          />
        }
        link={<FormulationUsageLink />}
      />
      <BaseCrudClient config={{ title: "Quản trị dạng bào chế", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicineFormulation_GetGridJson', idField: 'jxId', keywordPlaceholder: 'Tên/Mã', fields: [{ name: 'jxCode', label: 'Mã dạng bào chế' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'jxmc', label: 'Tên dạng bào chế' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'jxmc' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineFormulation_GetFormJson', submitAction: 'SysMedicineFormulation_SubmitForm', rowActions: [{ label: 'Liên hệ cách dùng', action: 'SysMedicineFormulation_SubmitUsage', params: { jxCode: 'jxCode' }, checkSelector: { name: 'yfCode', label: 'Cách dùng liên hệ', action: 'SysMedicineFormulation_GetDosageTree', valueFields: ['value'], labelFields: ['text'], rowTitleField: 'jxmc' } }] }} />
    </CatalogPageShell>
  );
}
