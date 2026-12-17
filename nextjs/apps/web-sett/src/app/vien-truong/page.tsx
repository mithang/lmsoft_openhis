import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Viện trưởng — chỉ số điều hành</h1>
      <p className="mt-1 text-sm text-slate-600">DeanInquiry gốc: tổng hợp ngày, doanh thu theo khoa/bác sĩ, doanh thu theo ngày — thật từ mz_gh/mz_js/zy_brjbxx/zy_js.</p>
      <SettParityPanel sections={[
        { title: 'Tổng hợp điều hành', action: 'DeanInquiry_GetDailySummary', autoLoad: true,
          fields: [{ name: 'ngay', label: 'Ngày', type: 'date' }],
          columns: [{ key: 'dangKyKham', label: 'Đăng ký khám' }, { key: 'quyetToanNgoaiTru', label: 'QT ngoại trú' }, { key: 'doanhThuNgoaiTru', label: 'Doanh thu NT' }, { key: 'benhNhanNoiTru', label: 'BN nội trú' }, { key: 'quyetToanNoiTru', label: 'QT nội trú' }, { key: 'doanhThuNoiTru', label: 'Doanh thu nội trú' }] },
        { title: 'Doanh thu theo khoa', action: 'DeanInquiry_GetDeptRanking', autoLoad: true,
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ks', label: 'Khoa' }, { key: 'jsCount', label: 'Số quyết toán' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }] },
        { title: 'Xếp hạng bác sĩ ngoại trú', action: 'DeanInquiry_GetDoctorRanking', autoLoad: true,
          fields: [],
          columns: [{ key: 'ys', label: 'Bác sĩ' }, { key: 'luotKham', label: 'Lượt khám' }, { key: 'zje', label: 'Doanh thu' }] },
        { title: 'Doanh thu theo ngày', action: 'Report_GetRevenueByDay',
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ngay', label: 'Ngày' }, { key: 'jsCount', label: 'Số quyết toán' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }] },
              // dot-158 phần 5: DeanInquiry phân tích (domain gốc stub, tổng hợp thật mz_*/zy_*)
        { title: 'Hôm nay (DailyUpdates)', action: 'DailyUpdates_GetJrdt', autoLoad: true,
          fields: [{ name: 'ngay', label: 'Ngày', type: 'date' }],
          columns: [{ key: 'ngay', label: 'Ngày' }, { key: 'dangKyKham', label: 'Đăng ký khám' }, { key: 'donThuoc', label: 'Đơn thuốc' }, { key: 'doanhThuNgoaiTru', label: 'Doanh thu NT' }, { key: 'benhNhanNoiTru', label: 'BN nội trú' }] },
        { title: 'Tỷ lệ lấp đầy giường', action: 'DailyUpdates_GetZyzcl', autoLoad: true, fields: [],
          columns: [{ key: 'tongGiuong', label: 'Tổng giường' }, { key: 'benhNhanNoiTru', label: 'BN nội trú' }, { key: 'tyLeLapDay', label: 'Tỷ lệ lấp đầy' }] },
        { title: 'Xếp hạng bác sĩ ngoại trú (BusinessRanking)', action: 'BusinessRanking_GetMzysgzl', autoLoad: true,
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ys', label: 'Bác sĩ' }, { key: 'ks', label: 'Khoa' }, { key: 'luotKham', label: 'Lượt khám' }, { key: 'phiDangKy', label: 'Phí đăng ký' }] },
        { title: 'Doanh thu khoa ngoại trú', action: 'BusinessRanking_GetMzkssr',
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ks', label: 'Khoa' }, { key: 'jsCount', label: 'Số QT' }, { key: 'zje', label: 'Doanh thu' }, { key: 'xjzf', label: 'Tiền mặt' }] },
        { title: 'Doanh thu khoa nội trú', action: 'BusinessRanking_GetZyywks',
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ks', label: 'Khoa' }, { key: 'benhNhan', label: 'Bệnh nhân' }, { key: 'jsCount', label: 'Số QT' }, { key: 'zje', label: 'Doanh thu' }] },
        { title: 'Truy xuất thuốc (DrugTracking)', action: 'DrugTracking_GetDrugTracking', autoLoad: true,
          fields: [{ name: 'type', label: 'Loại (trống=ngoại trú, zy=nội trú)' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'yp', label: 'Thuốc (yp)' }, { key: 'dl', label: 'Đại loại' }, { key: 'dongPhi', label: 'Dòng phí' }, { key: 'tongSl', label: 'Tổng SL' }, { key: 'zje', label: 'Thành tiền' }] },
        { title: 'Truy xuất vật tư/hạng mục nội trú (ConsumableTracking)', action: 'ConsumableTracking_Consumablestatistics',
          fields: [], columns: [{ key: 'sfxm', label: 'Hạng mục' }, { key: 'dl', label: 'Đại loại' }, { key: 'dongPhi', label: 'Dòng phí' }, { key: 'tongSl', label: 'Tổng SL' }, { key: 'zje', label: 'Thành tiền' }] },
        { title: 'Khối lượng khoa ngoại trú', action: 'OutpatientWorkload_GetMzksgzl',
          fields: [{ name: 'ksrq', label: 'Từ ngày', type: 'date' }, { name: 'jsrq', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ks', label: 'Khoa' }, { key: 'luotKham', label: 'Lượt khám' }, { key: 'phiDangKy', label: 'Phí đăng ký' }] },
        { title: 'Phân tích chi phí ngoại trú theo đại loại', action: 'OutpatientCostAnalysis_GetMzfyflfx',
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'dl', label: 'Đại loại' }, { key: 'dongPhi', label: 'Dòng phí' }, { key: 'zje', label: 'Thành tiền' }] },
        { title: 'Chi phí bình quân bệnh nhân theo tháng', action: 'OutpatientCostAnalysis_GetHzrjfyfx',
          fields: [], columns: [{ key: 'thang', label: 'Tháng' }, { key: 'jsCount', label: 'Số QT' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'binhQuanBenhNhan', label: 'Bình quân/BN' }] },
        { title: 'Tổng hợp nội trú (InpatientCostAnalysis)', action: 'InpatientCostAnalysis_GetTitleData', autoLoad: true,
          fields: [], columns: [{ key: 'jsCount', label: 'Số QT' }, { key: 'zje', label: 'Doanh thu' }, { key: 'binhQuan', label: 'Bình quân' }, { key: 'benhNhanNoiTru', label: 'BN nội trú' }] },
        { title: 'Xu hướng doanh thu theo tháng (OutpatientBenefits)', action: 'OutpatientBenefits_GetLsqs',
          fields: [], columns: [{ key: 'thang', label: 'Tháng' }, { key: 'zje', label: 'Doanh thu' }, { key: 'thangTruoc', label: 'Tháng trước' }] },
      ]} />
    </Shell>
  );
}
