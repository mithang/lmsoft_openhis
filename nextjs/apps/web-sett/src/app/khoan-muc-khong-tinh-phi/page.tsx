import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khoản mục không tính phí / giờ kỹ thuật viên</h1>
      <p className="mt-1 text-sm text-slate-600">TherapeutistManage gốc: giờ làm kỹ thuật viên thật từ TB_Sync_TreatmentServiceRecord (demo có thể trống thật); phí nội trú đọc kèm để đối chiếu.</p>
      <SettParityPanel sections={[
        { title: 'Giờ kỹ thuật viên', action: 'Therapeutist_GetStaffHourList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mã NV)' }],
          columns: [{ key: 'therapistId', label: 'Mã NV' }, { key: 'therapistName', label: 'Kỹ thuật viên' }, { key: 'soBanGhi', label: 'Số bản ghi' }, { key: 'tongPhut', label: 'Tổng phút' }, { key: 'tongDonVi', label: 'Tổng đơn vị' }] },
        { title: 'Phí nội trú đối chiếu', action: 'NonTreatment_SelectList',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'nguon', label: 'Nguồn' }, { key: 'sfxm', label: 'Hạng mục' }, { key: 'dl', label: 'Đại loại' }, { key: 'sl', label: 'SL' }, { key: 'price', label: 'Đơn giá' }] },
      ]} />
    </Shell>
  );
}
