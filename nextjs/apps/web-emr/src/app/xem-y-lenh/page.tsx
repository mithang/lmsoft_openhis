import { Shell } from '@/components/Shell';
import { DoctorAdviceView } from '@/components/DoctorAdviceView';
import { PrintDataView } from '@/components/PrintDataView';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /xem-y-lenh — Xem y lệnh (dot-134 #147).
 * Phần xem được: y lệnh thật chỉ-đọc qua WebAPI.Manage 8016
 * GetDoctorAdviceRecore (mẫu MRQC /y-lenh dot-60 / CIS y lệnh nội trú —
 * trùng chức năng hai portal đó, đây là cầu nối cho EMR).
 * dot-162: print-data YzPreView gốc đã nối thật qua EMR.API
 * GetPrintCqyz/GetPrintLsyz/GetInpatInfo/GetPrintHljl (bảng dữ liệu in
 * bên dưới); chỉ bản xem DCWriter vẫn HARD-BAN (ghi chú thu gọn).
 */
export default async function YzPreViewPage() {
  const operator = await requireOperator();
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

      <h2 className="mt-8 text-lg font-bold text-slate-900">Dữ liệu in y lệnh / điều dưỡng (YzPreView)</h2>
      <p className="mt-1 text-sm text-slate-600">
        Dữ liệu in thật từ EMR.API: y lệnh dài hạn (GetPrintCqyz), y lệnh lâm thời
        (GetPrintLsyz), thông tin bệnh nhân nội trú (GetInpatInfo), phiếu điều dưỡng
        (GetPrintHljl) theo số nhập viện.
      </p>
      <PrintDataView />
      <p className="mt-4 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700">
        Ghi chú: bản xem trước qua DCSoft DCWriter (MoreHandleDCWriterServicePage, Windows-only)
        vẫn không hỗ trợ trong phiên bản này (HARD-BAN) — bảng trên là dữ liệu in gốc, không phải
        bản dựng DCWriter.
      </p>
    </Shell>
  );
}
