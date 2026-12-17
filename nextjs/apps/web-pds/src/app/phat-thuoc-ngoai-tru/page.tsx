import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { OutpatientPharmacyClient } from '@/components/OutpatientPharmacyClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /phat-thuoc-ngoai-tru — Phát thuốc ngoại trú (dot-163).
 * Gốc .NET: OutPatientPharmacyController — WaitingDispenseMedicineQuery /
 * GetfyMainInfoList / GetfyDetailInfoList / GetcfInfoBycfnm /
 * GetpyParListBycfnm qua SiteSettAPIHelper → Sett.API
 * api/OutpatientPharmacy/* (nay đã port vào Sett.API, đọc thật mz_cf).
 * Ghi Updatefyzt chờ quyết token/F-API-01: backend trả FAIL rõ
 * OUTPATIENT_PHARMACY_WRITE_NOT_APPROVED, trang hiển thị nguyên trạng.
 */
export default async function DispenseOutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phát thuốc ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đơn thuốc ngoại trú đã quyết toán, hàng chờ xếp/phát và chi tiết thuốc trong đơn — dữ liệu
        thật từ Sett.API OutpatientPharmacy qua BFF. Ghi trạng thái phát (Updatefyzt) đang chờ
        quyết token/F-API-01 nên chưa ghi được; trang ghi rõ ở mục chi tiết đơn.
      </p>

      <OutpatientPharmacyClient />

      <div data-testid="drug-usage-link-panel" className="mt-6 rounded-lg border border-teal-200 bg-teal-50 p-4">
        <p className="text-sm font-medium text-teal-900">
          Tra cứu cách dùng thuốc (từ điển danh mục, dữ liệu thật — dùng được ngay)
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Gõ tên cách dùng (ví dụ “Sac truoc”) để xem cách dùng và dạng bào chế đi kèm, rồi bấm “Chép
          mã” để chép mã <code>yfCode</code> vào ô nhập. Chỉ là từ điển tham chiếu — không phải đơn
          thuốc của bệnh nhân, không liều/tác dụng phụ, không thay thế màn hình phát thuốc ở trên.
        </p>
        <Link prefetch={false}
          href="/tra-cuu-cach-dung-thuoc"
          className="mt-2 inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Mở tra cứu cách dùng thuốc
        </Link>
      </div>
    </Shell>
  );
}
