import type { Metadata } from 'next';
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
 * Tên văn bản là dữ liệu gốc (còn tiếng Trung) — hiển thị đúng như hệ thống gốc trả.
 */
export const metadata: Metadata = {
  title: 'Xem trước hồ sơ — MRQC | Viet HIS',
};

export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const sp = await searchParams;
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước hồ sơ</h1>
      <p className="mt-1 text-sm text-slate-600">
        {XEM_TRUOC_LIMIT_NOTE} Dữ liệu thật từ hệ thống gốc, kết nối bằng quyền truy cập của hệ thống — chỉ đọc, không ghi. Tên văn bản là dữ liệu gốc, có thể còn tiếng Trung — hiển thị đúng như hệ thống gốc trả.
      </p>
      <p className="mt-2 text-sm">
        <Link prefetch={false} href={XEM_TRUOC_TREE_HREF} className="inline-flex min-h-[44px] items-center font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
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
            label: 'Số nhập viện',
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
        caption="Cây văn bản bệnh án"
        emptyTitle="Không tìm thấy văn bản bệnh án nào"
        emptyDescription="Không có văn bản bệnh án nào trong dữ liệu trả về cho số nhập viện đã tìm. Kiểm tra lại số nhập viện."
        searchLabel="Tìm cây bệnh án"
      />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa xem được toàn văn hồ sơ"
        endpoint={`Xem trước hồ sơ — cây văn bản ở trên từ ${XEM_TRUOC_TREE_ENDPOINT}`}
        unlock={XEM_TRUOC_FULL_PREVIEW_UNLOCK}
      />
    </Shell>
  );
}
