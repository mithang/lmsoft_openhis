import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cay-loai-mau-benh-an — Cây loại mẫu bệnh án (dot-60 #7, GetQcBllxMbTree).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter. Chỉ đọc.
 * Endpoint gốc không nhận param (Data="" theo mẫu SysItemController) — đã probe
 * PASS, trả bllxmbRecord 6 dòng.
 */
export default async function BllxTreePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cây loại mẫu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các loại mẫu bệnh án dùng khi lập/chấm bệnh án (Y lệnh đơn, Văn bản chăm sóc, Vào/ra viện,
        Văn bản khác, Trang đầu bệnh án, Hồ sơ diễn biến bệnh). Dữ liệu thật từ WebAPI.Manage (cổng
        8016) qua app-token AuthCenter — tổ chức demo, chỉ đọc, không ghi.
      </p>
      <ManageBrowse
        apiPath="/api/qc/cay-loai-mau-benh-an"
        defaultParams={{}}
        fields={[]}
        columns={[
          { key: 'bllxmc', label: 'Tên loại mẫu', field: 'bllxmc' },
          { key: 'bllx', label: 'Mã loại (bllx)', field: 'bllx' },
          { key: 'ly', label: 'Nguồn (ly)', field: 'ly' },
          { key: 'isroot', label: 'Là gốc', field: 'isroot', map: { '1': 'Gốc', '0': '—' } },
        ]}
        details={[
          { key: 'bllxmc', label: 'Tên loại mẫu', field: 'bllxmc' },
          { key: 'bllx', label: 'Mã loại (bllx)', field: 'bllx' },
          { key: 'Id', label: 'Id', field: 'Id' },
          { key: 'OrganizeId', label: 'Tổ chức', field: 'OrganizeId' },
          { key: 'parentId', label: 'Nút cha (parentId)', field: 'parentId' },
          { key: 'isroot', label: 'Là gốc (isroot)', field: 'isroot' },
          { key: 'ly', label: 'Nguồn (ly)', field: 'ly' },
        ]}
        rowKeyFields={['Id']}
        caption="Cây loại mẫu bệnh án"
        emptyTitle="Không tìm thấy loại mẫu bệnh án nào"
        emptyDescription="Chưa có loại mẫu bệnh án nào trong tổ chức demo."
        searchLabel="Tải lại danh sách"
      />
    </Shell>
  );
}
