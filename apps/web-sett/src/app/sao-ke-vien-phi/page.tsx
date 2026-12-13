import { Shell } from '@/components/Shell';
import { ItemizedStatement } from '@/components/ItemizedStatement';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /sao-ke-vien-phi — Sao kê chi tiết viện phí (itemized statement), tính
 * năng #9 (nghiên cứu 2026-12-12 §3 #9). ROUTE MỚI: bảng sao kê từng đơn
 * hàng — ngày, mã đơn, từng dòng phí (dịch vụ/thuốc, số lượng, đơn giá,
 * thành tiền), tổng cộng, trạng thái đã/chưa trả; bấm 1 đơn -> chi tiết
 * từng dòng phí; nút in trình duyệt trên dữ liệu thật.
 * Dữ liệu THẬT qua CHỈ 2 BFF đã wire (OrderQuery + OrderDetailQuery,
 * Sett.API 7002, không cần JWT).
 *
 * BỔ SUNG dot-34 — mục "Đơn thuốc chưa thanh toán" (BookingESB Y028/Y029,
 * CHỈ ĐỌC — user duyệt 2026-12-12 ~16:53 ICT): sau khi tra cứu sao kê theo
 * số khám bệnh (visitNo), trang tự tra thêm đơn thuốc chưa thu phí của lần
 * khám đó + chi tiết từng hạng mục theo mã đơn. Demo rỗng thật ở cả 2 mục
 * (0 đơn hàng + 0 đơn chưa thanh toán).
 *
 * Bản nội bộ cho lễ tân/thu ngân/bác sĩ (session nhân viên qua
 * requireOperator). Bản công khai cho bệnh nhân tự xem cần quyết riêng về
 * xác thực khách — chưa có quyết nên không làm ở đây.
 * Demo chưa có đơn hàng nào (probe 2026-12-12: VisitNo/CardNo đều 40004)
 * nên sao kê trên demo RỖNG THẬT — hiển thị đúng trạng thái rỗng + giải
 * thích, không bịa đơn mẫu. Schema passthrough nên bảng render key/value
 * động như dot-6, không hardcode tên cột tiền; tổng tiền/trạng thái đã trả
 * chỉ hiện khi có dữ liệu thật. KHÔNG có nút "Thanh toán" (sett-write bị
 * chặn #1); lịch sử đã thu tiền không có endpoint đọc nên không hiển thị.
 */
export default async function SaoKeVienPhiPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const initialVisitNo = typeof sp.code === 'string' ? sp.code : '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sao kê chi tiết viện phí</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bảng sao kê từng đơn hàng — ngày, mã đơn, từng dòng phí, tổng cộng, trạng thái đã/chưa trả. Bấm một đơn để xem
        chi tiết từng dòng phí; in sao kê bằng trình duyệt trên dữ liệu thật. Chỉ xem sao kê: thanh toán chưa được mở
        (xem trạng thái chặn thật ở cuối trang).
      </p>
      <ItemizedStatement initialVisitNo={initialVisitNo} />
    </Shell>
  );
}
