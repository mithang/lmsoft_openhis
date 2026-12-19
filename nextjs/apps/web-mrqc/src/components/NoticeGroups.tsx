'use client';

import { ManageBrowse } from './ManageBrowse';
import { GROUP_YWLX_LABELS } from '@/lib/notice-group';

/**
 * Danh sách nhóm thông báo MRQC thật (dot-122 #134) — ManageBrowse chỉ-đọc
 * qua BFF /api/qc/thong-bao/nhom (MsgQueue/GetNoticeGroup). Dùng chung cho
 * /tin-nhan và /thong-bao. Không nút gửi/sửa nhóm (ghi #1 chờ quyết).
 * NoticeRange hiện mã thô (chưa có tài liệu enum, không bịa nhãn).
 */
const COLUMNS = [
  { key: 'GroupTag', label: 'Mã nhóm', field: 'GroupTag' },
  { key: 'GroupName', label: 'Tên nhóm', field: 'GroupName' },
  { key: 'GroupDesc', label: 'Mô tả', field: 'GroupDesc' },
  { key: 'GroupYwlx', label: 'Nhóm nghiệp vụ', field: 'GroupYwlx', map: GROUP_YWLX_LABELS },
  { key: 'NoticeRange', label: 'Phạm vi', field: 'NoticeRange' },
  { key: 'AppId', label: 'Ứng dụng', field: 'AppId' },
];

const DETAILS = [
  ...COLUMNS,
  { key: 'DefaultTitle', label: 'Tiêu đề mặc định', field: 'DefaultTitle' },
  { key: 'DefaultContent', label: 'Mẫu nội dung', field: 'DefaultContent' },
  { key: 'DefaultContentData', label: 'Dữ liệu mẫu', field: 'DefaultContentData' },
  { key: 'DefaultOpenPath', label: 'Đường dẫn mở', field: 'DefaultOpenPath' },
  { key: 'CreateTime', label: 'Tạo lúc', field: 'CreateTime' },
  { key: 'CreatorCode', label: 'Người tạo', field: 'CreatorCode' },
  { key: 'zt', label: 'Trạng thái', field: 'zt', map: { '1': 'Đang dùng', '0': 'Ngừng dùng' } },
];

export function NoticeGroups() {
  return (
    <div className="mt-4" data-testid="notice-groups">
      <ManageBrowse
        apiPath="/api/qc/thong-bao/nhom"
        defaultParams={{}}
        fields={[]}
        columns={COLUMNS}
        details={DETAILS}
        rowKeyFields={['GroupTag']}
        caption="Nhóm thông báo kiểm soát chất lượng"
        emptyTitle="Chưa có nhóm thông báo"
        emptyDescription="Hệ thống chưa cấu hình nhóm thông báo nào cho tổ chức này."
        searchLabel="Tải lại"
        clientSearchFields={['GroupTag', 'GroupName', 'GroupDesc']}
        clientSearchLabel="Tìm nhóm thông báo"
      />
    </div>
  );
}
