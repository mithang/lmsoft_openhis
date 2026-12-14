import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { HangMucTypes } from '@/components/HangMucTypes';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hang-muc — Bảo trì hạng mục kiểm soát chất lượng (SysItem/Index + Form).
 * dot-129 #142: cây loại mẫu bệnh án thật (6 loại + 14 mẫu, BFF sẵn có
 * /api/qc/cay-loai-mau qua app-token — research-17 probe PASS, thay stub
 * BLOCKED-JWT cũ đã lỗi thời) + link cây đầy đủ /cay-loai-mau-benh-an.
 * Danh sách/chi tiết/lưu/xóa hạng mục chấm điểm: vẫn BLOCKED-NO-API
 * (#35–38, DB MRQC nội bộ) — chặn trung thực, không hạng mục giả.
 */
export default async function ItemsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảo trì hạng mục kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây loại mẫu bệnh án thật từ WebAPI.Manage (cổng 8016) qua app-token — chỉ đọc. Danh sách
        hạng mục chấm điểm theo từng loại mẫu (thứ tự Px, chỉ zt = 1 mới dùng khi chấm) vẫn nằm ở
        DB MRQC nội bộ, chưa có API đọc.
      </p>
      <HangMucTypes />
      <div className="mt-4">
        <BlockedPanel
          kind="BLOCKED-NO-API"
          title="Chưa tải được hạng mục chấm điểm"
          endpoint="DB MRQC nội bộ — QcItemData (GetZkxmList / GetItemMXData, chỉ MRQC Web 5220 đọc được)"
          unlock="Chạy lại MRQC Web 5220 hoặc thêm endpoint hạng mục vào MRQC.API."
        />
      </div>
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
