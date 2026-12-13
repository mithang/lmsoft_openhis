import { Shell } from '@/components/Shell';
import { RoundingList } from '@/components/RoundingList';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-sach-noi-tru — Danh sách đi buồng nội trú (dot-110 #121).
 * Gốc .NET: InpatientListController (15 action: Inpatient, MedicalorderQuery, InHosFee, InHosMedReturn…)
 *
 * Chỉ phần DANH SÁCH được lấp bằng dữ liệu thật: BFF mới
 * /api/cis/danh-sach-noi-tru = Sett.API 7002 `InHosPatientQuery` không
 * tham số (tokenless) + số y lệnh dài hạn theo từng zyh (dot-101).
 * Bấm tên BN -> hồ sơ 360° #116; bấm "Xem y lệnh" -> y lệnh nội trú
 * của BN đó (tab Dài hạn). Lọc theo trạng thái + khu/buồng, chỉ đọc.
 * 15 action còn lại của controller gốc (phí, hoàn phí, trả thuốc, in
 * ấn…) vẫn chặn — xem panel "Giới hạn thật" trong RoundingList.
 */
export default async function DanhSachNoiTruPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách đi buồng nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Một dòng cho mỗi bệnh nhân nội trú: tên, tuổi, khu/buồng, giường, ngày nhập viện, số ngày nằm, trạng thái
        và số y lệnh dài hạn đang có. Bấm tên một bệnh nhân để mở hồ sơ 360° của bệnh nhân đó, bấm “Xem y lệnh” để
        xem y lệnh dài hạn trước khi đi buồng.
      </p>
      <RoundingList />
    </Shell>
  );
}
