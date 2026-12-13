import { Shell } from '@/components/Shell';
import { DictionaryLookup } from '@/components/DictionaryLookup';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-dien-chan-doan — Từ điển chẩn đoán ICD-10 (dot-102 #98).
 * BFF /api/lis-pacs/his-diagnose ← WebAPI.Manage 8016
 * POST api/lis/HisDiagnoseQuery (app-token AuthCenter 8015, AppId His.NextJS),
 * view V_HIS_DIAGNOSE (Base DB), 37.781 dòng thật đã probe lại ở probe-gate
 * dot-102. Chỉ đọc; không nút thêm/sửa mã (ghi — chờ quyết #1).
 *
 * LƯU Ý DỮ LIỆU (ghi rõ, không suy ra):
 * - Tên chẩn đoán tiếng Trung giữ nguyên văn, không dịch.
 * - Cột ZDDM_ICD10 của API bằng đúng ZDDM ở cả 37.781 dòng — KHÔNG phải
 *   bảng map sang mã ICD-10 quốc tế, nên trang chỉ hiện mã gốc ZDDM + tên.
 * - Từ điển lẫn 2.193 mã hội chứng Đông y (mã ZY/ZZ, vd ZYXH20) — hiện
 *   đúng mã gốc, không tách Đông y/Tây y (endpoint không phân biệt).
 * - Chiến lược cache: endpoint không có tham số tìm kiếm/phân trang, trả
 *   toàn bộ danh sách mỗi lần gọi (file JSON 5,0 MB); BFF cache full list
 *   trong bộ nhớ tối đa 60 giây, lọc + phân trang ở server, trình duyệt
 *   chỉ nhận 15 dòng/trang (xem lib/manage-api.ts getCachedFullList).
 */
export default async function TuDienChanDoanPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển chẩn đoán ICD-10</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu mã chẩn đoán theo mã hoặc tên — 37.781 mã thật từ WebAPI.Manage 8016 qua BFF, chỉ đọc, 15
        dòng/trang. Tên chẩn đoán tiếng Trung giữ nguyên văn như dữ liệu gốc.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Lưu ý: cột mã ICD-10 của API (ZDDM_ICD10) bằng đúng mã gốc ZDDM ở cả 37.781 dòng, không phải bảng map sang
        ICD-10 quốc tế; từ điển có lẫn mã hội chứng Đông y (ZY*/ZZ*), hiện đúng mã gốc.
      </p>
      <div className="mt-4">
        <DictionaryLookup
          endpoint="/api/lis-pacs/his-diagnose"
          testIdPrefix="tu-dien-chan-doan"
          placeholder="Ví dụ: A00.000, hoặc tên chẩn đoán"
          columns={[
            { key: 'ZDDM', header: 'Mã chẩn đoán (ZDDM)' },
            { key: 'ZDMC', header: 'Tên chẩn đoán (ZDMC)' },
          ]}
        />
      </div>
    </Shell>
  );
}
