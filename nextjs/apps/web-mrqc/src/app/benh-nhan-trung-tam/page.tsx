import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /benh-nhan-trung-tam — DS bệnh nhân trung tâm (dot-60 #1, MedicalCenter/Index GetPatList).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter. Chỉ đọc.
 * Mặc định: brbz=1 (đang nằm viện), khoảng ngày probe 2024-10-01 → 2024-12-31;
 * org demo hiện có 1 BN nội trú (zyh=01000).
 */
export const metadata: Metadata = {
  title: 'Danh sách bệnh nhân trung tâm — MRQC | Viet HIS',
};

export default async function CenterPatientsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách bệnh nhân trung tâm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bệnh nhân trung tâm kiểm soát chất lượng (đang nằm viện / xuất viện / ngoại trú) theo khoảng ngày
        nhập viện. Dữ liệu thật từ hệ thống gốc, kết nối bằng quyền truy cập của hệ thống — chỉ đọc, không ghi.
      </p>
      <ManageBrowse
        apiPath="/api/qc/benh-nhan-trung-tam"
        defaultParams={{ brbz: '1', ksrq: '2024-10-01', jsrq: '2024-12-31', srz: '' }}
        fields={[
          {
            name: 'brbz',
            label: 'Loại bệnh nhân',
            options: [
              { value: '1', label: '1 — Đang nằm viện' },
              { value: '2', label: '2 — Xuất viện' },
              { value: '3', label: '3 — Ngoại trú' },
            ],
          },
          { name: 'ksrq', label: 'Từ ngày', type: 'date' },
          { name: 'jsrq', label: 'Đến ngày', type: 'date' },
          {
            name: 'srz',
            label: 'Từ khóa tìm kiếm',
            placeholder: 'Số nhập viện / tên bệnh nhân…', // dot-2044: '...' -> '…' như placeholder còn lại
          },
        ]}
        columns={[
          { key: 'Xm', label: 'Họ tên', field: 'Xm' },
          { key: 'Zyh', label: 'Số nhập viện', field: 'Zyh' },
          { key: 'DeptName', label: 'Khoa', field: 'DeptName' },
          { key: 'Bed', label: 'Giường', fields: ['BedCode', 'BedName'] },
          { key: 'Ryrq', label: 'Ngày nhập viện', field: 'Ryrq' },
          { key: 'Fylb', label: 'Loại phí', field: 'Fylb' },
        ]}
        details={[
          { key: 'Xm', label: 'Họ tên', field: 'Xm' },
          { key: 'Zyh', label: 'Số nhập viện', field: 'Zyh' },
          { key: 'Sex', label: 'Mã giới tính', field: 'Sex' },
          { key: 'Age', label: 'Tuổi', field: 'Age' },
          { key: 'Dept', label: 'Khoa', fields: ['DeptName', 'DeptCode'] },
          { key: 'Bed', label: 'Giường', fields: ['BedCode', 'BedName'] },
          { key: 'Ryrq', label: 'Ngày nhập viện', field: 'Ryrq' },
          { key: 'Cyrq', label: 'Ngày xuất viện', field: 'Cyrq' },
          { key: 'Fylb', label: 'Loại phí', field: 'Fylb' },
          { key: 'TotalFee', label: 'Tổng phí', field: 'TotalFee' },
          { key: 'Sfzh', label: 'Số CMND/CCCD', field: 'Sfzh' },
          { key: 'HealthCardNo', label: 'Số thẻ BHYT', field: 'HealthCardNo' },
          { key: 'RyysGh', label: 'Mã bác sĩ nhập viện', field: 'RyysGh' },
          { key: 'Bazt', label: 'Trạng thái bệnh án', field: 'Bazt' },
        ]}
        rowKeyFields={['Zyh']}
        caption="Danh sách bệnh nhân trung tâm"
        emptyTitle="Không tìm thấy bệnh nhân nào"
        emptyDescription="Không có bệnh nhân nào khớp loại bệnh nhân, khoảng ngày và từ khóa đã tìm trong dữ liệu trả về. Thử nới khoảng ngày hoặc đổi loại bệnh nhân."
        searchLabel="Tìm bệnh nhân"
      />
    </Shell>
  );
}
