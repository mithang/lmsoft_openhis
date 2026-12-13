import type { ReactNode } from 'react';
import { AppTable } from '@his-next/ui-web';
import { Shell } from './Shell';
import { BlockedPanel } from './BlockedPanel';
import { BlockedActionForm } from './BlockedActionForm';
import type { BlockKind } from '@/lib/blocked';

export interface MasterField {
  name: string;
  label: string;
  placeholder?: string;
}

/**
 * Trang shell danh mục dùng chung cho các controller quản trị của Base HOSP (60 class).
 * Mỗi controller .NET có cùng mẫu: Index (grid jqGrid) + Form (thêm/sửa) +
 * GetGridJson/GetFormJson/SubmitForm/DeleteForm đọc repository/domain service
 * trực tiếp trong Base HOSP 5233 (BLOCKED-NO-API) — nên trang hiển thị:
 * bảng rỗng với lý do thật + form đúng trường gốc, submit chỉ hiện trạng thái
 * chặn (không ghi giả). Không bịa dòng dữ liệu nào.
 */
export function MasterDataPage({
  userCode,
  title,
  intro,
  controller,
  kind,
  endpoint,
  unlock,
  fields,
  submitLabel,
  gridCaption,
  children,
  formNote,
}: {
  userCode: string;
  title: string;
  intro: string;
  controller: string;
  kind: BlockKind;
  endpoint: string;
  unlock?: string;
  fields: MasterField[];
  submitLabel: string;
  gridCaption: string;
  children?: ReactNode;
  /** Ghi chú thay cho câu mặc định về Form — dùng khi controller gốc không có Form.cshtml. */
  formNote?: string;
}) {
  return (
    <Shell userCode={userCode}>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-600">{intro}</p>
      <BlockedPanel kind={kind} title="Chưa tải được danh sách" endpoint={endpoint} unlock={unlock} />
      <div className="mt-4 overflow-x-auto">
        <AppTable
          caption={gridCaption}
          columns={[
            { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
            { key: 'endpoint', header: 'Endpoint gốc', render: (r) => r.endpoint },
            { key: 'status', header: 'Trạng thái', render: (r) => r.status },
          ]}
          rows={[{ name: title, endpoint: `${controller}/GetGridJson`, status: 'Chưa kết nối được — chờ thêm endpoint (BLOCKED-NO-API)' }]}
          emptyTitle="Chưa có dữ liệu — danh sách gốc chưa tải được"
        />
      </div>
      <BlockedActionForm
        fields={fields}
        submitLabel={submitLabel}
        kind={kind}
        endpoint={endpoint}
        unlock={unlock}
        hint={formNote ?? `Form thêm/sửa gốc (${controller}/Form) có đúng các trường trên; nút lưu ở portal mới chỉ hiện trạng thái chặn, không ghi giả.`}
      />
      {children}
    </Shell>
  );
}
