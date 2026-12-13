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
export default async function BllxPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Loại bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các loại bệnh án dùng khi lập/chấm bệnh án (Y lệnh đơn, Văn bản chăm sóc, Vào/ra viện Ghi
        chép, Văn bản khác, Trang đầu bệnh án, Hồ sơ diễn biến bệnh). Dữ liệu thật từ WebAPI.Manage
        (cổng 8016) qua app-token AuthCenter — tổ chức demo, chỉ đọc, không ghi.
      </p>
      <ManageBrowse
        apiPath="/api/qc/loai-benh-an"
        defaultParams={{}}
        fields={[]}
        columns={[
          { key: 'Bllxmc', label: 'Tên loại', field: 'Bllxmc' },
          { key: 'Bllx', label: 'Mã loại (bllx)', field: 'Bllx' },
          { key: 'IsRoot', label: 'Là gốc', field: 'IsRoot', map: { '1': 'Gốc', '0': '—' } },
        ]}
        details={[
          { key: 'Bllxmc', label: 'Tên loại', field: 'Bllxmc' },
          { key: 'Bllx', label: 'Mã loại (bllx)', field: 'Bllx' },
          { key: 'Id', label: 'Id', field: 'Id' },
          { key: 'OrganizeId', label: 'Tổ chức', field: 'OrganizeId' },
          { key: 'ParentId', label: 'Loại cha (ParentId)', field: 'ParentId' },
          { key: 'IsRoot', label: 'Là gốc (IsRoot)', field: 'IsRoot', map: { '1': 'Gốc', '0': '—' } },
        ]}
        rowKeyFields={['Id']}
        caption="Loại bệnh án"
        emptyTitle="Không tìm thấy loại bệnh án nào"
        emptyDescription="Chưa có loại bệnh án nào trong tổ chức demo."
        searchLabel="Tải lại danh sách"
        clientSearchFields={['Bllxmc', 'Bllx']}
        clientSearchLabel="Tìm kiếm loại bệnh án (tên hoặc mã)"
      />
    </Shell>
  );
}
