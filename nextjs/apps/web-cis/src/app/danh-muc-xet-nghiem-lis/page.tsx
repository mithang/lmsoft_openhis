import { Shell } from '@/components/Shell';
import { DictionaryLookup } from '@/components/DictionaryLookup';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-xet-nghiem-lis — Danh mục hạng mục xét nghiệm LIS có giá
 * (dot-102 #99a). BFF /api/lis-pacs/lis-fee-item ← WebAPI.Manage 8016
 * POST api/lis/LisFeeItemQuery (app-token AuthCenter 8015, AppId His.NextJS),
 * view V_Lis_FeeItem (InterfaceDb), 20 dòng thật đã probe lại ở probe-gate
 * dot-102. Chỉ đọc.
 *
 * GIỚI HẠN (ghi rõ): đây là danh mục xét nghiệm CÓ GIÁ đầu tiên lấy được
 * thật — chỉ 20 hạng mục LIS, KHÔNG phải toàn bộ danh mục xét nghiệm của
 * bệnh viện; giá là giá LIS, ghi rõ nguồn. Tên giữ nguyên văn (có cả
 * tiếng Anh lẫn tiếng Trung). #99b HisFeeItemQuery DỪNG (V_HIS_FEE_ITEM
 * 0 dòng) — không có trang cho nó.
 */
export default async function DanhMucXetNghiemLisPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục hạng mục xét nghiệm LIS có giá</h1>
      <p className="mt-1 text-sm text-slate-600">
        20 hạng mục xét nghiệm LIS có giá thật từ WebAPI.Manage 8016 qua BFF, chỉ đọc, 15 dòng/trang. Giá là giá
        LIS (nguồn V_Lis_FeeItem), không phải toàn bộ danh mục xét nghiệm của bệnh viện.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Tên hạng mục giữ nguyên văn như dữ liệu gốc (có cả tiếng Anh lẫn tiếng Trung).
      </p>
      <div className="mt-4">
        <DictionaryLookup
          endpoint="/api/lis-pacs/lis-fee-item"
          testIdPrefix="danh-muc-xet-nghiem-lis"
          placeholder="Ví dụ: Hemoglobin, hoặc Chuc nang than"
          columns={[
            { key: 'code', header: 'Mã hạng mục (code)' },
            { key: 'name', header: 'Tên hạng mục (name)' },
            { key: 'money', header: 'Giá LIS (money)', kind: 'money' },
          ]}
        />
      </div>
    </Shell>
  );
}
