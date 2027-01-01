'use client';

import { ManageBrowse } from './ManageBrowse';
import { GROUP_YWLX_LABELS } from '@/lib/notice-group';

/**
 * Danh sách nhóm thông báo MRQC thật (dot-122 #134) — ManageBrowse chỉ-đọc
 * qua BFF /api/qc/thong-bao/nhom (MsgQueue/GetNoticeGroup). Dùng chung cho
 * /tin-nhan và /thong-bao. Không nút gửi/sửa nhóm (ghi #1 chờ quyết).
 * NoticeRange hiện mã thô (chưa có tài liệu enum, không bịa nhãn).
 * dot-1451: AppId/DefaultContentData/DefaultOpenPath là cấu hình kỹ thuật
 * (web .NET gốc không hiển thị danh sách nhóm; backend ghi AppId từ envelope,
 * DefaultContentData là JSON liên kết, DefaultOpenPath là đường dẫn chuyển)
 * nên ẩn khỏi cột/chi tiết; payload BFF, rowKey và logic giữ nguyên.
 */
const COLUMNS = [
  { key: 'GroupTag', label: 'Mã nhóm', field: 'GroupTag' },
  { key: 'GroupName', label: 'Tên nhóm', field: 'GroupName' },
  { key: 'GroupDesc', label: 'Mô tả', field: 'GroupDesc' },
  { key: 'GroupYwlx', label: 'Nhóm nghiệp vụ', field: 'GroupYwlx', map: GROUP_YWLX_LABELS },
  { key: 'NoticeRange', label: 'Phạm vi', field: 'NoticeRange' },
];

const DETAILS = [
  ...COLUMNS,
  { key: 'DefaultTitle', label: 'Tiêu đề mặc định', field: 'DefaultTitle' },
  { key: 'DefaultContent', label: 'Mẫu nội dung', field: 'DefaultContent' },
  { key: 'CreateTime', label: 'Tạo lúc', field: 'CreateTime' },
  { key: 'CreatorCode', label: 'Người tạo', field: 'CreatorCode' },
  { key: 'zt', label: 'Trạng thái', field: 'zt', map: { '1': 'Đang dùng', '0': 'Ngừng dùng' } },
];

export function NoticeGroups() {
  return (
    <div className="mt-4 min-w-0 max-w-full" data-testid="notice-groups">
      <ManageBrowse
        apiPath="/api/qc/thong-bao/nhom"
        defaultParams={{}}
        fields={[]}
        columns={COLUMNS}
        details={DETAILS}
        rowKeyFields={['GroupTag']}
        caption="Nhóm thông báo kiểm soát chất lượng"
        emptyTitle="Chưa có nhóm thông báo"
        emptyDescription="Chưa có nhóm thông báo nào trong dữ liệu trả về cho tổ chức này. Nếu tải lỗi, trang hiện lỗi kèm nút thử lại thay vì danh sách trống."
        searchLabel="Tải lại danh sách nhóm thông báo"
        clientSearchFields={['GroupTag', 'GroupName', 'GroupDesc']}
        clientSearchLabel="Tìm nhóm thông báo"
      />
    </div>
  );
}
