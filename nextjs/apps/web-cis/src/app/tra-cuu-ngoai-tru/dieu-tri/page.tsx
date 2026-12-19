import { Shell } from '@/components/Shell';
import {
  hasConflictingQueryValue,
  unambiguousQueryValue,
} from '@/lib/text-normalize'; // dot-1696: param lặp mâu thuẫn không tự tra; dot-1732: cảnh báo thay bỏ im lặng
import { DuplicateParamWarning } from '@/components/DuplicateParamWarning';
import { TreatmentInfoSearch } from '@/components/TreatmentInfoSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-ngoai-tru/dieu-tri — Thông tin điều trị ngoại trú (dot-76 E4).
 * Tra cứu 1 lượt khám theo số khám bệnh (mzh) qua BFF /api/cis/treatment-info
 * ← CIS.API 5334 `PatientTreatmentInfoQuery` (token GUID tài khoản dịch vụ).
 * Chỉ đọc; không nút giữ chỗ hẹn / cập nhật đơn thuốc.
 * Deep-link (dot-108): `?mzh=` từ trang Hồ sơ bệnh nhân 360° — có tham số
 * thì tự tra cứu ngay khi mở trang.
 */
export default async function DieuTriPage({
  searchParams,
}: {
  searchParams: Promise<{ mzh?: string | string[] }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin điều trị ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu thông tin một lượt khám ngoại trú theo số khám bệnh. Dữ liệu thật từ API gốc 5334 qua máy chủ,
        chỉ đọc. Số giấy tờ không hiển thị.
      </p>
      <div className="mt-4">
        <DuplicateParamWarning
          labels={[
            ...(hasConflictingQueryValue(sp.mzh) ? ['số khám bệnh'] : []),
          ]}
        />
        <TreatmentInfoSearch initialMzh={unambiguousQueryValue(sp.mzh)} />
      </div>
    </Shell>
  );
}
