import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cay-benh-an — Cây bệnh án bệnh nhân trung tâm (dot-60 #3, GetMedicalCenterBlTree).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter. Chỉ đọc.
 * Mặc định zyh=01000 (đã probe PASS: 6 gốc + 1 văn bản "181437入院记录").
 * Lưu ý dữ liệu: tên văn bản còn tiếng Trung gốc trong dữ liệu demo — hiển thị
 * đúng như API trả, không tự dịch/sửa.
 */
export const metadata: Metadata = {
  title: 'Cây bệnh án bệnh nhân trung tâm — MRQC | Viet HIS',
};

export default async function CenterBlwsTreePage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const sp = await searchParams;
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cây bệnh án bệnh nhân trung tâm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây văn bản bệnh án của một bệnh nhân theo số nhập viện: nhóm loại mẫu (gốc) và văn bản
        đã lập. Dữ liệu thật từ hệ thống gốc, kết nối bằng quyền truy cập của hệ thống — chỉ đọc, không ghi. Tên văn bản là dữ liệu gốc, có thể còn tiếng Trung — hiển
        thị đúng như hệ thống gốc trả.
      </p>
      <ManageBrowse
        apiPath="/api/qc/cay-benh-an"
        defaultParams={{ zyh: sp.zyh ?? '01000' }}
        fields={[
          {
            name: 'zyh',
            label: 'Số nhập viện',
            code: true,
            placeholder: 'Ví dụ: 01000',
          },
        ]}
        columns={[
          { key: 'Blmc', label: 'Tên văn bản / nhóm', field: 'Blmc', indentIfNotRoot: 'IsRoot' },
          { key: 'Bllx', label: 'Mã loại mẫu', field: 'Bllx' },
          { key: 'Zyh', label: 'Số nhập viện', field: 'Zyh' },
          { key: 'Docname', label: 'Người lập', field: 'Docname' },
          { key: 'Blrq', label: 'Ngày lập', field: 'Blrq' },
        ]}
        details={[
          { key: 'Blmc', label: 'Tên văn bản', field: 'Blmc' },
          { key: 'Bllx', label: 'Mã loại mẫu', field: 'Bllx' },
          { key: 'IsRoot', label: 'Vị trí trong cây', field: 'IsRoot', map: { '1': 'Gốc', '0': 'Văn bản' } },
          { key: 'Zyh', label: 'Số nhập viện', field: 'Zyh' },
          { key: 'Doccode', label: 'Mã người lập', field: 'Doccode' },
          { key: 'Docname', label: 'Người lập', field: 'Docname' },
          { key: 'Blrq', label: 'Ngày lập', field: 'Blrq' },
          { key: 'Mblj', label: 'Đường dẫn tập tin', field: 'Mblj' },
          { key: 'Blzt', label: 'Mã trạng thái văn bản', field: 'Blzt' },
        ]}
        rowKeyFields={['Id']}
        caption="Cây bệnh án"
        emptyTitle="Không tìm thấy văn bản bệnh án nào"
        emptyDescription="Không có văn bản bệnh án nào trong dữ liệu trả về cho số nhập viện đã tìm. Kiểm tra lại số nhập viện."
        searchLabel="Tìm cây bệnh án"
      />
    </Shell>
  );
}
