import { Shell } from '@/components/Shell';
import { DictionaryLookup } from '@/components/DictionaryLookup';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-dien-thu-thuat — Từ điển thủ thuật / phẫu thuật (dot-102 #98).
 * BFF /api/lis-pacs/his-operation ← WebAPI.Manage 8016
 * POST api/lis/HisOperationQuery (app-token AuthCenter 8015, AppId His.NextJS),
 * view V_HIS_OPERATION (Base DB), 13.470 dòng thật đã probe lại ở probe-gate
 * dot-102. Chỉ đọc; không nút thêm/sửa mã (ghi — chờ quyết #1).
 *
 * LƯU Ý DỮ LIỆU (ghi rõ, không suy ra):
 * - Mã dạng ICD-9-CM (vd 27.2401); tên thủ thuật tiếng Trung giữ nguyên
 *   văn, không dịch. Cấp phẫu thuật SSJB = 1 ở toàn bộ 13.470 dòng demo.
 * - Chiến lược cache: endpoint không có tham số tìm kiếm/phân trang, trả
 *   toàn bộ danh sách mỗi lần gọi (file JSON 2,1 MB); BFF cache full list
 *   trong bộ nhớ tối đa 60 giây, lọc + phân trang ở server, trình duyệt
 *   chỉ nhận 15 dòng/trang (xem lib/manage-api.ts getCachedFullList).
 */
export default async function TuDienThuThuatPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển thủ thuật</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu thủ thuật / phẫu thuật theo mã hoặc tên — 13.470 mã thật từ WebAPI.Manage 8016 qua BFF, chỉ đọc,
        15 dòng/trang. Tên thủ thuật tiếng Trung giữ nguyên văn như dữ liệu gốc.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Mã dạng ICD-9-CM (ví dụ 27.2401); cấp phẫu thuật (SSJB) bằng 1 ở toàn bộ các dòng demo.
      </p>
      <div className="mt-4">
        <DictionaryLookup
          endpoint="/api/lis-pacs/his-operation"
          testIdPrefix="tu-dien-thu-thuat"
          placeholder="Ví dụ: 27.2401, hoặc tên thủ thuật"
          columns={[
            { key: 'SSDM', header: 'Mã thủ thuật (SSDM)' },
            { key: 'SSMC', header: 'Tên thủ thuật (SSMC)' },
            { key: 'SSJB', header: 'Cấp phẫu thuật (SSJB)' },
          ]}
        />
      </div>
    </Shell>
  );
}
