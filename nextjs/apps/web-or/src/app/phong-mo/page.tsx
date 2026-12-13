import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /phong-mo — Phòng mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RoomPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phòng mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục phòng mổ (OpRoom): phòng mổ của bệnh viện và trạng thái sử dụng theo ca. Lịch phòng theo khung giờ xem ở trang Sắp xếp ca mổ — phòng đang có ca mổ không được xếp trùng.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — CommonDmnService.GetRoomlist (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint phòng mổ vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường danh mục gốc. Bấm “Lưu phòng mổ” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[
          { name: 'roomname', label: 'Tên phòng mổ', placeholder: 'Tên phòng mổ' },
          { name: 'roomcode', label: 'Mã phòng mổ', placeholder: 'Mã phòng mổ' },
        ]}
        submitLabel='Lưu phòng mổ'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — CommonDmnService.GetRoomlist (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint phòng mổ vào OR.API 5331.'
      />

    </Shell>
  );
}
