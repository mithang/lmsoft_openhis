import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-benh-an — Mẫu bệnh án (dot-64 #86a, MedicalblmbRecord).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter. Chỉ đọc.
 * Endpoint gốc không nhận param (Data="" vì MedicalTypeItemRequest rỗng) —
 * đã probe PASS, trả blmbRecord 14 dòng (bl_mblb zt=1, tổ chức demo).
 * Mblj là đường dẫn template gốc (còn tiếng Trung, vd \File\Template\住院文书\...),
 * hiển thị đúng như API trả — không dịch, không suy ra file thật.
 */
export default async function BlmbPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các mẫu bệnh án của tổ chức demo (mã mẫu, tên mẫu, loại bệnh án chứa mẫu). Dữ liệu thật từ
        WebAPI.Manage (cổng 8016) qua app-token AuthCenter — chỉ đọc, không ghi. Đường dẫn mẫu
        (Mblj) là dữ liệu gốc từ hệ thống cũ, hiển thị nguyên văn.
      </p>
      <ManageBrowse
        apiPath="/api/qc/mau-benh-an"
        defaultParams={{}}
        fields={[]}
        columns={[
          { key: 'Mbmc', label: 'Tên mẫu', field: 'Mbmc' },
          { key: 'Mbbm', label: 'Mã mẫu (mbbm)', field: 'Mbbm' },
          { key: 'Bllxmc', label: 'Loại bệnh án', field: 'Bllxmc' },
          { key: 'Bllx', label: 'Mã loại (bllx)', field: 'Bllx' },
        ]}
        details={[
          { key: 'Mbmc', label: 'Tên mẫu', field: 'Mbmc' },
          { key: 'Mbbm', label: 'Mã mẫu (mbbm)', field: 'Mbbm' },
          { key: 'Bllxmc', label: 'Loại bệnh án', field: 'Bllxmc' },
          { key: 'Bllx', label: 'Mã loại (bllx)', field: 'Bllx' },
          { key: 'BllxId', label: 'Id loại (BllxId)', field: 'BllxId' },
          { key: 'Mblj', label: 'Đường dẫn mẫu (Mblj)', field: 'Mblj' },
          { key: 'Id', label: 'Id', field: 'Id' },
          { key: 'OrganizeId', label: 'Tổ chức', field: 'OrganizeId' },
        ]}
        rowKeyFields={['Id']}
        caption="Mẫu bệnh án"
        emptyTitle="Không tìm thấy mẫu bệnh án nào"
        emptyDescription="Chưa có mẫu bệnh án nào trong tổ chức demo."
        searchLabel="Tải lại danh sách"
        clientSearchFields={['Mbmc', 'Mbbm']}
        clientSearchLabel="Tìm kiếm mẫu bệnh án (tên hoặc mã mẫu)"
        clientFilter={{ field: 'Bllx', labelField: 'Bllxmc', label: 'Lọc theo loại bệnh án' }}
      />
    </Shell>
  );
}
