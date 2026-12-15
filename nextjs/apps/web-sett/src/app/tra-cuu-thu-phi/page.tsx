import { Shell } from '@/components/Shell';
import { BillUnpaidLookup } from '@/components/BillUnpaidLookup';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-thu-phi — Tra cứu thu phí ngoại trú.
 * Gốc .NET: OutpatientChargeQueryController.
 *
 * Dữ liệu THẬT qua 2 BFF đã wire (BookingESB Y028 + Y029, Sett.API 7002,
 * CHỈ ĐỌC — user duyệt 2026-12-12 ~16:53 ICT, dot-34): nhập mzh -> Y028
 * liệt kê đơn thuốc chưa thanh toán -> bấm 1 đơn -> Y029 chi tiết từng hạng
 * mục; hoặc nhập thẳng mã đơn (cfnm) để xem chi tiết. Thanh toán chưa mở
 * (sett-write bị chặn #1) — trang chỉ tra cứu.
 * Demo TRỐNG THẬT ở Y028 (4 đơn thuốc đều đã thu phí) nhưng Y029 có dữ
 * liệu thật (PresId=100000 -> 1 dòng) — xem booking-esb-probe-report.md.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ mzh?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const initialMzh = typeof sp.mzh === 'string' ? sp.mzh : '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu thu phí ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu đơn thuốc ngoại trú chưa thanh toán và chi tiết từng hạng mục (mã thuốc, đơn giá, số lượng, thành
        tiền, đơn vị) qua Sett.API — chỉ tra cứu, chưa mở thanh toán.
      </p>
      <BillUnpaidLookup initialMzh={initialMzh} />
      <SettParityPanel sections={[
        { title: 'BusinessManage — đăng ký + thu phí (mz_gh/mz_js)', action: 'BusinessManage_SelectRegChargeQuery', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mzh/blh)' }],
          columns: [{ key: 'mzh', label: 'Mã khám' }, { key: 'xm', label: 'Họ tên' }, { key: 'ks', label: 'Khoa' }, { key: 'ghzt', label: 'Trạng thái ĐK' }, { key: 'jsnm', label: 'Quyết toán' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'fph', label: 'Hóa đơn' }] },
        { title: 'Chi tiết quyết toán theo jsnm', action: 'BusinessManage_GetRecordsByJsnm',
          fields: [{ name: 'jsnm', label: 'Mã quyết toán (jsnm)' }],
          columns: [{ key: 'jsmxnm', label: 'Dòng' }, { key: 'sl', label: 'SL' }, { key: 'jyje', label: 'Số tiền' }] },
              // dot-158 phần 5: OutpatientChargeQuery/QueryForSettle/Settlement đọc
        { title: 'Quyết toán ngoại trú (LoadMzjsRecords)', action: 'OutpatientChargeQuery_LoadMzjsRecords', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Họ tên/số HĐ/jsnm' }],
          columns: [{ key: 'jsnm', label: 'QT' }, { key: 'xm', label: 'Bệnh nhân' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }, { key: 'fph', label: 'Hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }] },
        { title: 'Đăng ký chưa quyết toán (QueryForSettle)', action: 'QueryForSettle_QueryForJs',
          fields: [{ name: 'keyword', label: 'Họ tên/mzh' }],
          columns: [{ key: 'mzh', label: 'Số khám' }, { key: 'xm', label: 'Bệnh nhân' }, { key: 'ks', label: 'Khoa' }, { key: 'ys', label: 'Bác sĩ' }, { key: 'ghrq', label: 'Ngày khám' }] },
        { title: 'Đăng ký đã hủy/từ chối (DenyReg)', action: 'QueryForSettle_DenyReg',
          fields: [{ name: 'keyword', label: 'Họ tên/mzh' }],
          columns: [{ key: 'mzh', label: 'Số khám' }, { key: 'xm', label: 'Bệnh nhân' }, { key: 'ks', label: 'Khoa' }, { key: 'ghzt', label: 'Trạng thái' }, { key: 'ghrq', label: 'Ngày khám' }] },
        { title: 'Tra cứu tự phí (SelectZFRegChargeQuery)', action: 'OutpatientChargeQuery_SelectZFRegChargeQuery',
          fields: [{ name: 'keyword', label: 'Họ tên/mzh' }, { name: 'brxz', label: 'Loại BN (mặc định 0)' }],
          columns: [{ key: 'mzh', label: 'Số khám' }, { key: 'xm', label: 'Bệnh nhân' }, { key: 'jsnm', label: 'QT' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'fph', label: 'Hóa đơn' }] },
      ]} />
    </Shell>
  );
}
