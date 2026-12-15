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
          fields: [{ name: 'ngay', label: 'Ngày (yyyy-MM-dd)' }],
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
      ]} />
    </Shell>
  );
}
