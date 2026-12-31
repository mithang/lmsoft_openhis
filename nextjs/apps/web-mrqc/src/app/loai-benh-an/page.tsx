import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /loai-benh-an — Loại bệnh án (dot-64 #86a, MedicalbllxRecord).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter. Chỉ đọc.
 * Endpoint gốc không nhận param (Data="" vì MedicalTypeItemRequest rỗng) —
 * đã probe PASS, trả bllxRecord 6 dòng (bl_bllx zt=1, tổ chức demo). Cả 6
 * loại đều là gốc (IsRoot=1, ParentId null) — đúng dữ liệu gốc, không phải
 * lỗi cây.
 */
export const metadata: Metadata = {
  title: 'Loại bệnh án — MRQC | Viet HIS',
};

export default async function BllxPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Loại bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các loại bệnh án dùng khi lập/chấm bệnh án theo dữ liệu hệ thống gốc trả về. Dữ liệu thật từ hệ thống gốc, kết nối bằng quyền truy cập của hệ thống — chỉ đọc, không ghi.
      </p>
      <ManageBrowse
        apiPath="/api/qc/loai-benh-an"
        defaultParams={{}}
        fields={[]}
        columns={[
          { key: 'Bllxmc', label: 'Tên loại', field: 'Bllxmc' },
          { key: 'Bllx', label: 'Mã loại', field: 'Bllx' },
          { key: 'IsRoot', label: 'Vị trí trong cây', field: 'IsRoot', map: { '1': 'Loại gốc', '0': 'Không phải loại gốc' } },
        ]}
        details={[
          { key: 'Bllxmc', label: 'Tên loại', field: 'Bllxmc' },
          { key: 'Bllx', label: 'Mã loại', field: 'Bllx' },
          { key: 'IsRoot', label: 'Vị trí trong cây', field: 'IsRoot', map: { '1': 'Loại gốc', '0': 'Không phải loại gốc' } },
        ]}
        rowKeyFields={['Id']}
        caption="Loại bệnh án"
        emptyTitle="Không tìm thấy loại bệnh án nào"
        emptyDescription="Chưa có loại bệnh án nào trong dữ liệu trả về."
        searchLabel="Tải lại danh sách"
        clientSearchFields={['Bllxmc', 'Bllx']}
        clientSearchLabel="Tìm kiếm loại bệnh án (tên hoặc mã)"
      />
    </Shell>
  );
}
