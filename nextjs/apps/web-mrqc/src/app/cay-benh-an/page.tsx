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
export default async function CenterBlwsTreePage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const sp = await searchParams;
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cây bệnh án bệnh nhân trung tâm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây văn bản bệnh án của một bệnh nhân theo số nhập viện (zyh): nhóm loại mẫu (gốc) và văn bản
        đã lập. Dữ liệu thật từ WebAPI.Manage (cổng 8016) qua app-token AuthCenter — tổ chức demo, chỉ
        đọc, không ghi. Tên văn bản là dữ liệu gốc, còn tiếng Trung (vd. &quot;181437入院记录&quot;) — hiển
        thị đúng như API trả.
      </p>
      <ManageBrowse
        apiPath="/api/qc/cay-benh-an"
        defaultParams={{ zyh: sp.zyh ?? '01000' }}
        fields={[
          {
            name: 'zyh',
            label: 'Số nhập viện (zyh)',
            placeholder: 'vd. 01000',
          },
        ]}
        columns={[
          { key: 'Blmc', label: 'Tên văn bản / nhóm', field: 'Blmc', indentIfNotRoot: 'IsRoot' },
          { key: 'Bllx', label: 'Loại mẫu', field: 'Bllx' },
          { key: 'Zyh', label: 'Số nhập viện', field: 'Zyh' },
          { key: 'Docname', label: 'Người lập', field: 'Docname' },
          { key: 'Blrq', label: 'Ngày lập', field: 'Blrq' },
        ]}
        details={[
          { key: 'Blmc', label: 'Tên văn bản', field: 'Blmc' },
          { key: 'Bllx', label: 'Loại mẫu (Bllx)', field: 'Bllx' },
          { key: 'IsRoot', label: 'Là gốc', field: 'IsRoot', map: { '1': 'Gốc', '0': 'Văn bản' } },
          { key: 'Zyh', label: 'Số nhập viện (zyh)', field: 'Zyh' },
          { key: 'BlId', label: 'Mã văn bản (BlId)', field: 'BlId' },
          { key: 'MbId', label: 'Mã mẫu (MbId)', field: 'MbId' },
          { key: 'Doccode', label: 'Mã người lập', field: 'Doccode' },
          { key: 'Docname', label: 'Người lập', field: 'Docname' },
          { key: 'Blrq', label: 'Ngày lập', field: 'Blrq' },
          { key: 'Mblj', label: 'Đường dẫn file (Mblj)', field: 'Mblj' },
          { key: 'Blzt', label: 'Trạng thái (Blzt)', field: 'Blzt' },
        ]}
        rowKeyFields={['Id']}
        caption="Cây bệnh án"
        emptyTitle="Không tìm thấy văn bản bệnh án nào"
        emptyDescription="Bệnh nhân này chưa có văn bản bệnh án, hoặc số nhập viện (zyh) không đúng. Thử zyh=01000 (BN demo)."
        searchLabel="Tìm cây bệnh án"
      />
    </Shell>
  );
}
