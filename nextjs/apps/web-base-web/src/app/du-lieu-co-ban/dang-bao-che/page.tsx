import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';
import { DrugFormulationTabs } from './DrugFormulationTabs';
import { FormulationUsageLink } from './FormulationUsageLink';

export const dynamic = 'force-dynamic';

/**
 * Dạng bào chế thuốc (SysMedicineFormulation) — 36 dòng thật qua BaseAPI
 * POST api/system/GetDrugFormulationUsageList (AllowAnonymous, không cần token),
 * qua BFF GET /api/drug-formulations đã có sẵn. Viết lại từ trang stub BLOCKED-NO-API (dot-113 #125).
 * 
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang):
 * - Response AllowAnonymous CHỈ có 3 field (jxCode / yfCode / zt) — KHÔNG có tên
 *   dạng bào chế (jxmc). dot-1515: cột "cách dùng liên hệ" hiện yfLabel
 *   ("Tên cách dùng (mã)") do BFF tra SysMedicine_GetUsageFloat đã
 *   allowlist, lỗi lookup giữ mã thô; không suy thêm quan hệ.
 * - 36 dòng gồm 35 mã dạng bào chế riêng biệt — mã 34 xuất hiện 2 lần với cùng nội dung
 *   trong dữ liệu gốc, hiển thị đúng như dữ liệu trả về.
 * - 36 dòng này là dữ liệu tham chiếu, không phải danh mục đầy đủ của SysMedicineFormulation.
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
          Danh sách 36 dạng bào chế ↔ cách dùng — dùng khi nhập danh mục thuốc và đối chiếu dạng bào chế.
          Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu, không phải
          danh mục đầy đủ của API gốc. Lưu ý: hệ thống chỉ trả mã dạng bào chế và trạng thái — không có tên dạng bào chế; tên cách dùng liên hệ được tra thêm từ danh mục cách dùng, mã không tra được giữ nguyên mã. Mã 34 xuất hiện
          2 lần với cùng nội dung trong dữ liệu gốc — hiển thị đúng như dữ liệu trả về.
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
            searchKeys={['jxCode', 'yfCode', 'yfLabel']}
            searchPlaceholder="Tìm kiếm dạng bào chế (mã dạng / mã cách dùng liên hệ)"
            columns={[
              { key: 'jxCode', header: 'Mã dạng bào chế', mono: true },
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
      <BaseCrudClient config={{ title: "Quản trị dạng bào chế", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicineFormulation_GetGridJson', idField: 'jxId', fields: [{ name: 'jxCode', label: 'Mã dạng bào chế' , required: true}, { name: 'jxmc', label: 'Tên dạng bào chế' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicineFormulation_GetFormJson', submitAction: 'SysMedicineFormulation_SubmitForm', rowActions: [{ label: 'Liên hệ cách dùng', action: 'SysMedicineFormulation_SubmitUsage', params: { jxCode: 'jxCode' }, promptField: { name: 'yfCode', label: 'Mã cách dùng liên hệ', required: true } }] }} />
    </CatalogPageShell>
  );
}
