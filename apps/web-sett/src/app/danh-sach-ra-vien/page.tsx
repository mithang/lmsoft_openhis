import { Shell } from '@/components/Shell';
import { DischargeList } from '@/components/DischargeList';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-sach-ra-vien — Danh sách ra viện, tính năng #45 (nghiên cứu đợt 5
 * §3 #45). Liệt kê BN nội trú đã xuất viện (lọc zybz=3 client-side sau khi
 * lấy danh sách nội trú) — mỗi dòng hiện tên + số nội trú (zyh) + ngày
 * vào/ra + số ngày nằm + khu/giường; bấm một dòng thì sang tóm tắt đợt nằm
 * viện #7. Dùng ở quầy ra viện để đối chiếu BN đã ra.
 *
 * Dữ liệu THẬT qua BFF ĐÃ WIRE /api/sett/in-hos-patients (không tham số,
 * Sett.API 7002, không cần JWT); không endpoint mới, không endpoint ghi,
 * không sửa BFF. Probe live 2026-12-12 ~17:26 ICT: paradata rỗng trả code
 * 10000, đúng 1 dòng (zyh 01000, zybz "3", cyrq 2024-10-24, ryrq
 * 2024-10-16, zyts 8, bqmc "Khu 1 Khoa Noi", cw "01"). Trang này trước đây
 * là placeholder BLOCKED-NO-API (PatientOutOfHosList chỉ Sett Web 5221 đọc
 * được) — nay thay bằng dữ liệu thật qua Sett.API, bỏ panel chặn.
 *
 * Bản nội bộ cho điều dưỡng/trưởng ca quầy ra viện + thu ngân đối soát
 * (session nhân viên qua requireOperator). Bản công khai cho bệnh nhân tự
 * xem cần quyết riêng về xác thực khách — chưa có quyết nên không làm ở đây.
 * Đây là danh sách hành chính đã xuất viện — KHÔNG có khối công nợ ra viện
 * (chờ dòng tiền thật như #4), KHÔNG có lọc ngày (snapshot, không phải "ra
 * viện hôm nay"), tên BN demo còn tiếng Trung — hiển thị thô, ghi rõ chưa
 * dịch (như #37).
 */
export default async function DanhSachRaVienPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách ra viện</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bệnh nhân nội trú đã xuất viện (mã zybz=3) — dùng ở quầy ra viện để đối chiếu bệnh nhân đã ra, và cho thu
        ngân đối soát trước giờ quyết toán. Bấm tên một bệnh nhân để xem tóm tắt đợt nằm viện của bệnh nhân đó.
      </p>
      <DischargeList />
    </Shell>
  );
}
