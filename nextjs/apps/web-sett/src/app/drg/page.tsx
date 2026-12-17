import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">DRG / JG — danh sách upload</h1>
      <p className="mt-1 text-sm text-slate-600">DRGUpload gốc: đọc danh sách drg_upload thật. Tải lên DRG/JG/BHYT gốc chưa triển khai/thiếu tích hợp cơ quan giám định — nút tải lên trả lỗi rõ, không giả lập.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách DRG đã upload', action: 'DRG_GetUploadList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (zyh/tên)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }, { key: 'brxm', label: 'Họ tên' }, { key: 'ksmc', label: 'Khoa' }, { key: 'ysmc', label: 'Bác sĩ' }, { key: 'jsqd_scrq', label: 'Ngày upload' }] },
        { title: 'Tải lên DRG (gốc chưa triển khai)', action: 'DRG_Upload',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }], submitLabel: 'Tải lên DRG' },
      ]} />
    </Shell>
  );
}
