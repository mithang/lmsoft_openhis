import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';
import {
  XEM_TRUOC_DEFAULT_ZYH,
  XEM_TRUOC_FULL_PREVIEW_UNLOCK,
  XEM_TRUOC_LIMIT_NOTE,
  XEM_TRUOC_TREE_BFF,
  XEM_TRUOC_TREE_ENDPOINT,
  XEM_TRUOC_TREE_HREF,
} from '@/lib/ho-so-xem-truoc';

export const dynamic = 'force-dynamic';

/**
 * /ho-so/xem-truoc — Xem trước hồ sơ (dot-135 #148, trang cầu nối research-18).
 * Stub cũ BLOCKED-JWT đã lỗi thời: MedicalCenterBlwsTree đã wire thật ở
 * /cay-benh-an (dot-60). Trang này hiển thị cây văn bản bệnh án thật qua
 * cùng BFF/component, link sang /cay-benh-an, và giữ BlockedPanel trung
 * thực cho phần xem-trước TOÀN VĂN (PreView/DCWriter) chưa có API đọc.
 * Tên văn bản là dữ liệu gốc (còn tiếng Trung) — hiển thị đúng như API trả.
 */
export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const sp = await searchParams;
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước hồ sơ</h1>
      <p className="mt-1 text-sm text-slate-600">
        {XEM_TRUOC_LIMIT_NOTE} Dữ liệu thật từ WebAPI.Manage (cổng 8016) qua app-token AuthCenter — tổ
        chức demo, chỉ đọc, không ghi. Tên văn bản là dữ liệu gốc, còn tiếng Trung (vd.
        &quot;181437入院记录&quot;) — hiển thị đúng như API trả.
      </p>
      <p className="mt-2 text-sm">
        <Link prefetch={false} href={XEM_TRUOC_TREE_HREF} className="font-medium text-teal-700 underline">
          Mở trang Cây bệnh án bệnh nhân trung tâm
        </Link>{' '}
        <span className="text-slate-600">(cùng dữ liệu, trang chính của cây bệnh án)</span>
      </p>
      <ManageBrowse
        apiPath={XEM_TRUOC_TREE_BFF}
        defaultParams={{ zyh: sp.zyh ?? XEM_TRUOC_DEFAULT_ZYH }}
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
        caption="Cây văn bản bệnh án"
        emptyTitle="Không tìm thấy văn bản bệnh án nào"
        emptyDescription="Bệnh nhân này chưa có văn bản bệnh án, hoặc số nhập viện (zyh) không đúng. Thử zyh=01000 (BN demo)."
        searchLabel="Tìm cây bệnh án"
      />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa xem được toàn văn hồ sơ"
        endpoint={`MedicalCenter/PreView (MRQC Web 5220) — cây văn bản ở trên qua ${XEM_TRUOC_TREE_ENDPOINT}`}
        unlock={XEM_TRUOC_FULL_PREVIEW_UNLOCK}
      />
    </Shell>
  );
}
