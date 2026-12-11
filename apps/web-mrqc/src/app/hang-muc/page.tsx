import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hang-muc — Bảo trì hạng mục kiểm soát chất lượng (SysItem/Index + Form).
 * Cây loại mẫu: BLOCKED-JWT (#34, central MedicalbllxTreeRecord);
 * danh sách/chi tiết/lưu/xóa hạng mục: BLOCKED-NO-API (#35–38, repo QC nội bộ).
 */
export default async function ItemsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảo trì hạng mục kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây loại mẫu bệnh án và danh sách hạng mục chấm điểm theo từng loại mẫu (sắp xếp theo thứ tự
        hiển thị Px). Chỉ hạng mục đang hiệu lực (zt = 1) mới được dùng khi chấm điểm.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được hạng mục kiểm soát"
        endpoint="DB MRQC nội bộ — QcItemData (GetZkxmList / GetItemMXData, chỉ MRQC Web 5220 đọc được); cây loại mẫu qua central api/MedicalBl/MedicalbllxTreeRecord (BLOCKED-JWT)"
        unlock="Danh sách local: chạy lại MRQC Web 5220 hoặc thêm endpoint MRQC.API; cây loại mẫu thêm cần JWT."
      />
      <div className="mt-4">
        <AppTable
          caption="Hạng mục kiểm soát chất lượng"
          columns={[
            { key: 'name', header: 'Tên hạng mục', render: () => '—' },
            { key: 'bllx', header: 'Loại mẫu bệnh án', render: () => '—' },
            { key: 'px', header: 'Thứ tự', render: () => '—' },
            { key: 'zt', header: 'Hiệu lực', render: () => '—' },
          ]}
          rows={[]}
          emptyTitle="Chưa có hạng mục để hiển thị"
          emptyDescription="Hạng mục thật chỉ tải được khi mở khóa (BLOCKED-NO-API) — hiện chưa có dòng dữ liệu nào."
        />
      </div>
      <BlockedActionForm
        hint="Thêm/sửa hạng mục: nhập đúng các trường gốc. Bấm lưu khi chưa mở khóa chỉ hiện trạng thái chặn — không ghi hạng mục giả vào DB."
        fields={[
          { name: 'Name', label: 'Tên hạng mục', placeholder: 'Tên hạng mục kiểm soát' },
          { name: 'BlmbId', label: 'Loại mẫu bệnh án (BlmbId)', placeholder: 'Mã loại mẫu' },
          { name: 'Px', label: 'Thứ tự hiển thị (Px)', placeholder: 'vd. 1' },
        ]}
        submitLabel="Lưu hạng mục"
        kind="BLOCKED-NO-API"
        endpoint="DB MRQC nội bộ — QcBlzkDmnService.SubmitForm"
        unlock="Chạy lại MRQC Web 5220 (quyết RAM/shed) hoặc thêm endpoint QC vào MRQC.API 5320."
      />
    </Shell>
  );
}
