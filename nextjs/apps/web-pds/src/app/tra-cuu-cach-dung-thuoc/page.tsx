import { Shell } from '@/components/Shell';
import { DrugUsageDictionary } from '@/components/DrugUsageDictionary';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-cach-dung-thuoc — Tra cứu cách dùng thuốc, TỪ ĐIỂN DANH MỤC
 * (tính năng #26, dot-17 — tái dùng mẫu web-sett #8).
 * Dữ liệu THẬT qua BFF đã có /api/drug-usage + /api/drug-formulations
 * (BaseAPI AllowAnonymous GetMediUsageList 43 dòng + GetDrugFormulationUsageList 36 dòng).
 * Đây KHÔNG phải đơn thuốc của bệnh nhân: không có liều cụ thể, không tác dụng
 * phụ/lưu ý, không refill, không cảnh báo tương tác. Tên dạng bào chế (jxCode)
 * không có nguồn đọc công khai nên hiển thị mã thô.
 * Panel tra cứu tham chiếu đặt cạnh màn hình phát thuốc — không thay thế màn
 * hình phát thuốc của PDS (vốn BLOCKED-JWT/NO-API).
 */
export default async function TraCuuCachDungThuocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu cách dùng thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển danh mục cách dùng thuốc và dạng bào chế dùng kèm — để dược sĩ tra cứu ngay lúc phát
        thuốc, không cần mở sang cổng khác. Đây là danh mục chung,{' '}
        <strong>không phải đơn thuốc của một bệnh nhân</strong>: không có liều cụ thể cho từng người,
        không có tác dụng phụ/lưu ý, không có chức năng xin cấp lại thuốc (refill), không có cảnh
        báo tương tác thuốc.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Dược sĩ gõ tên cách dùng (ví dụ “Sac truoc”) để xem cách dùng và dạng bào chế đi kèm, rồi bấm
        “Chép mã” để chép mã <code>yfCode</code> vào ô nhập — chỉ chép trên máy này, không ghi vào cơ
        sở dữ liệu. Màn hình phát thuốc ngoại trú / nội trú vẫn bị chặn như cũ (xem trang phát thuốc).
      </p>
      <div className="mt-4">
        <DrugUsageDictionary />
      </div>
    </Shell>
  );
}
