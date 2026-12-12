import { Shell } from '@/components/Shell';
import { InHosList } from '@/components/InHosList';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-sach-noi-tru — Danh sách bệnh nhân nội trú.
 * Gốc .NET: PatientInHosListController.
 *
 * Tính năng #49 (nghiên cứu đợt 6 §3 #49): danh sách nội trú THẬT qua BFF
 * đã wire GET /api/sett/in-hos-patients (không tham số, Sett.API 7002
 * POST api/PatientAnon/InHosPatientQuery, không cần JWT) — thay placeholder
 * BLOCKED-NO-API cũ. Lọc trạng thái client-side (Tất cả / Đang nằm / Đã
 * xuất viện, zybz=3 đã ra, còn lại đang nằm), bấm tên thì sang tóm tắt đợt
 * nằm viện #7 (deep-link `?zyh=`).
 *
 * GIỚI HẠN THẬT: demo chỉ 1 BN nội trú (đã xuất viện) nên lọc "Đang nằm"
 * rỗng thật trên demo; không có lọc ngày — snapshot "trong dữ liệu", không
 * phải "đang nằm hôm nay"; tên BN demo còn tiếng Trung — hiển thị thô.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách bệnh nhân nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bệnh nhân đang nằm viện và đã xuất viện theo khu/buồng (PatientInHosList) — dữ liệu thật từ Sett.API, lọc
        theo trạng thái. Bấm tên một bệnh nhân để xem tóm tắt đợt nằm viện của bệnh nhân đó.
      </p>
      <InHosList />
    </Shell>
  );
}
