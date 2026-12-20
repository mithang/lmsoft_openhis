import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';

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
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dạng bào chế thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách 36 dạng bào chế ↔ cách dùng — dùng khi nhập danh mục thuốc và đối chiếu dạng bào chế.
        Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu, không phải
        danh mục đầy đủ của API gốc. Lưu ý: hệ thống chỉ trả mã dạng bào chế, mã cách dùng liên hệ và trạng thái — không có tên dạng bào chế; Mã 34 xuất hiện 2
        lần với cùng nội dung trong dữ liệu gốc — hiển thị đúng như dữ liệu trả về.
      </p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="readonly-note">
        Phần ghi ở mục quản trị bên dưới.
      </p>
      <div className="mt-4">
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
      </div>
      <BaseCrudClient config={{ title: "Quản trị dạng bào chế", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicineFormulation_GetGridJson', idField: 'jxId', fields: [{ name: 'jxCode', label: 'Mã dạng bào chế' , required: true}, { name: 'jxmc', label: 'Tên dạng bào chế' , required: true}, { name: 'py', label: 'Mã đầu chữ' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineFormulation_GetFormJson', submitAction: 'SysMedicineFormulation_SubmitForm', rowActions: [{ label: 'Liên hệ cách dùng', action: 'SysMedicineFormulation_SubmitUsage', params: { jxCode: 'jxCode' }, promptField: { name: 'yfCode', label: 'Mã cách dùng liên hệ', required: true } }] }} />
    </Shell>
  );
}
