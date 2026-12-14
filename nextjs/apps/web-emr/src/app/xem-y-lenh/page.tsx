import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { DoctorAdviceView } from '@/components/DoctorAdviceView';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /xem-y-lenh — Xem y lệnh (dot-134 #147).
 * Phần xem được: y lệnh thật chỉ-đọc qua WebAPI.Manage 8016
 * GetDoctorAdviceRecore (mẫu MRQC /y-lenh dot-60 / CIS y lệnh nội trú —
 * trùng chức năng hai portal đó, đây là cầu nối cho EMR).
 * Phần vẫn chặn: xem-trước/ghi chép EMR nội bộ (YzPreView, DCWriter
 * HARD-BAN) BLOCKED-NO-API — giữ BlockedPanel bên dưới, không nút giả.
 */
export default async function YzPreViewPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-orders');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem y lệnh</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách y lệnh của một bệnh nhân theo số nhập viện (zyh) và loại y lệnh (yzlx). Dữ liệu
        thật từ WebAPI.Manage (cổng 8016) qua app-token AuthCenter — tổ chức demo, chỉ đọc, không
        ghi. Chức năng này trùng với trang y lệnh của MRQC/CIS; EMR dùng chung nguồn dữ liệu đó.
      </p>
      <p className="mt-1 text-sm text-amber-800">
        Lưu ý dữ liệu gốc: loại y lệnh hiển thị &quot;Dài h?n&quot; là mojibake từ API (ký tự
        &quot;ạ&quot; đã bị thay bằng &quot;?&quot; ngay trong JSON trả về), tên thuốc còn tiếng
        Trung gốc (vd. 藿香正气软胶囊) — hiển thị đúng như API trả, không tự dịch.
      </p>
      <DoctorAdviceView />

      <h2 className="mt-8 text-lg font-bold text-slate-900">Xem trước / ghi chép EMR nội bộ</h2>
      <p className="mt-1 text-sm text-slate-600">
        Xem trước y lệnh nội trú (YzPreView): y lệnh dài hạn (GetZyCqYzData), y lệnh tạm thời
        (GetZyLsYzData), thông tin nhập viện (GetInpatInfo), dữ liệu điều dưỡng (GetHljldData).
        Bản xem qua DCWriter (MoreHandleDCWriterServicePage) là HARD-BAN.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu ghi chép EMR nội bộ"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
    </Shell>
  );
}
