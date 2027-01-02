import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /can-lam-sang — Đơn xét nghiệm/kiểm tra (MedicalCenter/
 * GetInspectionExaminationRecore gốc, dot-143). Dữ liệu thật từ
 * WebAPI.Manage 8016 qua app-token. reportType jy=xét nghiệm, jc=kiểm tra;
 * mzzybz zy=nội trú (jzh là số nhập viện), mz=ngoại trú (jzh là mã khám).
 */
export const metadata: Metadata = {
  title: 'Cận lâm sàng — MRQC | Viet HIS',
};

export default async function InspectionExamPage({
  searchParams,
}: {
  searchParams: Promise<{ jzh?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cận lâm sàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đơn xét nghiệm / kiểm tra của bệnh nhân theo số nhập viện hoặc mã khám. Dữ liệu thật từ
        hệ thống gốc, kết nối bằng quyền truy cập của hệ thống — chỉ đọc.
      </p>
      <ManageBrowse
        apiPath="/api/qc/can-lam-sang"
        defaultParams={{ jzh: sp.jzh ?? '01000', reportType: 'jy', mzzybz: 'zy', ksrq: '2024-01-01', jsrq: '2026-12-31' }}
        fields={[
          { name: 'jzh', label: 'Số nhập viện / mã khám', placeholder: 'Ví dụ: 01000', code: true },
          {
            name: 'reportType',
            label: 'Loại đơn',
            options: [
              { value: 'jy', label: 'Xét nghiệm' },
              { value: 'jc', label: 'Kiểm tra' },
            ],
          },
          {
            name: 'mzzybz',
            label: 'Nội/ngoại trú',
            options: [
              { value: 'zy', label: 'Nội trú' },
              { value: 'mz', label: 'Ngoại trú' },
            ],
          },
          { name: 'ksrq', label: 'Từ ngày', type: 'date' },
          { name: 'jsrq', label: 'Đến ngày', type: 'date' },
        ]}
        columns={[
          { key: 'Sqxm', label: 'Hạng mục chỉ định', field: 'Sqxm' },
          { key: 'Sqys', label: 'Bác sĩ chỉ định', field: 'Sqys' },
          { key: 'Sqsj', label: 'Thời gian chỉ định', field: 'Sqsj' },
          { key: 'SyncStatus', label: 'Trạng thái đồng bộ', field: 'SyncStatus' },
          { key: 'Sqdh', label: 'Số đơn', field: 'Sqdh' },
        ]}
        details={[
          { key: 'Xm', label: 'Họ tên', field: 'Xm' },
          { key: 'Sqxm', label: 'Hạng mục chỉ định', field: 'Sqxm' },
          { key: 'Sqys', label: 'Bác sĩ chỉ định', field: 'Sqys' },
          { key: 'Sqdh', label: 'Số đơn', field: 'Sqdh' },
          { key: 'Lissqdh', label: 'Số đơn hệ thống xét nghiệm (LIS)', field: 'Lissqdh' },
          { key: 'Sqsj', label: 'Thời gian chỉ định', field: 'Sqsj' },
          { key: 'Bgrq', label: 'Ngày báo cáo', field: 'Bgrq' },
          { key: 'SyncStatus', label: 'Trạng thái đồng bộ', field: 'SyncStatus' },
        ]}
        rowKeyFields={['Sqdh', 'Sqxm']}
        caption="Danh sách đơn cận lâm sàng"
        emptyTitle="Không tìm thấy đơn cận lâm sàng nào"
        emptyDescription="Không có đơn cận lâm sàng nào khớp số nhập viện/mã khám, loại đơn và khoảng ngày đã tìm trong dữ liệu trả về. Kiểm tra lại số nhập viện/mã khám hoặc đổi loại đơn, khoảng ngày."
        searchLabel="Tìm cận lâm sàng"
      />
    </Shell>
  );
}
