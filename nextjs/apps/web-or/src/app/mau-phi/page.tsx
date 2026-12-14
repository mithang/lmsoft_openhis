import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { ChargeItemSearch } from '@/components/ChargeItemSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-phi — Mẫu phí mổ (dot-133 #146).
 * Phần thật chỉ-đọc: danh mục hạng mục phí CHUNG toàn hệ qua
 * WebAPI.Manage 8016 GetChargeItemPage (mẫu HOSP dot-81/116; probe-gate
 * dot-133 total 23949) — trùng chức năng danh mục thu phí HOSP, dùng để
 * tra cứu khoản phí khi tính phí ca mổ.
 * Giới hạn trung thực: mẫu phí mổ nội bộ OR (SysChargeTemplate,
 * ChargeTemplate_GetGridJson — DB OR nội bộ chỉ OR Web 5231 đọc được)
 * vẫn BLOCKED-NO-API, hiện BlockedPanel bên dưới, không form/nút giả.
 * Chỉ đọc; thêm/sửa hạng mục phí chờ quyết ghi #1.
 */
export default async function ChargeTemplatePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu phí mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục hạng mục phí chung (dữ liệu thật, chỉ đọc) — tra cứu khoản phí, đơn giá và nhóm thu
        phí dùng khi tính phí ca mổ.
      </p>
      <p className="mb-4 mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Lưu ý: đây là danh mục hạng mục phí chung toàn hệ thống (cùng nguồn với danh mục thu phí của
        portal quản trị bệnh viện), chưa phải mẫu phí riêng của từng ca mổ. Mẫu phí mổ nội bộ
        (SysChargeTemplate) vẫn chưa có API — xem panel chặn bên dưới. Chỉ đọc: thêm/sửa hạng mục
        phí chưa mở (chờ mở khóa ghi dữ liệu). Tên hạng mục hiển thị nguyên văn như hệ thống gốc.
      </p>
      <ChargeItemSearch />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Mẫu phí mổ nội bộ chưa tải được"
        endpoint="DB OR nội bộ — SysChargeItemDmnService.ChargeTemplate_GetGridJson (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint mẫu phí vào OR.API 5331."
      />
    </Shell>
  );
}
