'use client';

import { useState } from 'react';
import { ManageBrowse } from './ManageBrowse';

/**
 * 2 tab thông báo qua NoticeJob (dot-104 #101) — mỗi tab là 1 ManageBrowse
 * chỉ-đọc với đúng BFF route của nó (không nút ghi, không nút đánh dấu đã đọc).
 *
 * - "Chờ xử lý" → GET /api/qc/thong-bao/cho-xu-ly (NoticeStu=Wait=9).
 * - "Chưa đọc" → GET /api/qc/thong-bao/chua-doc (NoticeStu=Send=1, quá 1 giờ).
 *
 * Tab chưa active không mount nên không fetch thừa; chuyển tab mount lại và
 * tải lại dữ liệu thật. Số đếm mỗi tab hiện trong dòng đếm của ManageBrowse;
 * badge sidebar đọc cùng route "chua-doc" nên số không lệch.
 *
 * Map trạng thái/nhóm theo đúng enum vendor (BaseEnum.cs): NoticeStu 0=Chưa
 * gửi, 1=Đã gửi, 2=Đã đọc, 9=Chờ xử lý; GroupYwlx 0=Chung, 1=Ngoại trú,
 * 2=Nằm viện; QueueExecType 1=Ngay lập tức, 2=Trì hoãn, 3=Định kỳ;
 * RecipientType 1=Người dùng, 2=Nhóm người dùng. `px` là thứ tự sắp xếp
 * của vendor (cột "Ưu tiên (px)"), không phải mức độ nghiêm trọng.
 */
const NOTICE_STU_MAP: Record<string, string> = {
  '0': 'Chưa gửi',
  '1': 'Đã gửi',
  '2': 'Đã đọc',
  '9': 'Chờ xử lý',
};
const GROUP_YWLX_MAP: Record<string, string> = { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nằm viện' };
const QUEUE_EXEC_MAP: Record<string, string> = {
  '1': 'Ngay lập tức',
  '2': 'Trì hoãn',
  '3': 'Định kỳ',
};
const RECIPIENT_TYPE_MAP: Record<string, string> = { '1': 'Người dùng', '2': 'Nhóm người dùng' };

const COLUMNS = [
  { key: 'Title', label: 'Tiêu đề', field: 'Title' },
  { key: 'SendFrom', label: 'Người gửi', field: 'SendFrom' },
  { key: 'Recipient', label: 'Người nhận', field: 'Recipient' },
  { key: 'NoticeStu', label: 'Trạng thái', field: 'NoticeStu', map: NOTICE_STU_MAP },
  { key: 'px', label: 'Ưu tiên (px)', field: 'px' },
  { key: 'LastModifyTime', label: 'Cập nhật lần cuối', field: 'LastModifyTime' },
];

const DETAILS = [
  { key: 'Title', label: 'Tiêu đề (Title)', field: 'Title' },
  { key: 'Content', label: 'Nội dung (Content)', field: 'Content' },
  { key: 'SendFrom', label: 'Người gửi (SendFrom)', field: 'SendFrom' },
  { key: 'Recipient', label: 'Người nhận (Recipient)', field: 'Recipient' },
  { key: 'RecipientType', label: 'Loại người nhận', field: 'RecipientType', map: RECIPIENT_TYPE_MAP },
  { key: 'NoticeStu', label: 'Trạng thái (NoticeStu)', field: 'NoticeStu', map: NOTICE_STU_MAP },
  { key: 'GroupYwlx', label: 'Nhóm nghiệp vụ (GroupYwlx)', field: 'GroupYwlx', map: GROUP_YWLX_MAP },
  { key: 'QueueExecType', label: 'Kiểu thực thi', field: 'QueueExecType', map: QUEUE_EXEC_MAP },
  { key: 'px', label: 'Ưu tiên (px)', field: 'px' },
  { key: 'NoticeId', label: 'Mã tin (NoticeId)', field: 'NoticeId' },
  { key: 'NoticeGroupId', label: 'Mã nhóm tin (NoticeGroupId)', field: 'NoticeGroupId' },
  { key: 'AppId', label: 'Ứng dụng (AppId)', field: 'AppId' },
  { key: 'OpenPath', label: 'Đường dẫn mở (OpenPath)', field: 'OpenPath' },
  { key: 'CreateTime', label: 'Tạo lúc (CreateTime)', field: 'CreateTime' },
  { key: 'LastModifyTime', label: 'Cập nhật lần cuối (LastModifyTime)', field: 'LastModifyTime' },
  { key: 'CreatorCode', label: 'Người tạo (CreatorCode)', field: 'CreatorCode' },
];

type Tab = 'cho-xu-ly' | 'chua-doc';

export function NoticeTabs() {
  const [tab, setTab] = useState<Tab>('chua-doc');
  return (
    <div className="mt-4" data-testid="notice-tabs">
      <div role="tablist" aria-label="Thông báo chưa đọc / chờ xử lý" className="flex flex-wrap gap-1">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'chua-doc'}
          data-testid="notice-tab-chua-doc"
          onClick={() => setTab('chua-doc')}
          className={`min-h-[44px] rounded-md px-4 py-2 text-sm font-medium ${tab === 'chua-doc' ? 'bg-teal-700 text-white' : 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100'}`}
        >
          Chưa đọc
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cho-xu-ly'}
          data-testid="notice-tab-cho-xu-ly"
          onClick={() => setTab('cho-xu-ly')}
          className={`min-h-[44px] rounded-md px-4 py-2 text-sm font-medium ${tab === 'cho-xu-ly' ? 'bg-teal-700 text-white' : 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100'}`}
        >
          Chờ xử lý
        </button>
      </div>
      {tab === 'chua-doc' ? (
        <ManageBrowse
          apiPath="/api/qc/thong-bao/chua-doc"
          defaultParams={{}}
          fields={[]}
          columns={COLUMNS}
          details={DETAILS}
          rowKeyFields={['Id', 'NoticeId']}
          caption="Tin đã gửi chưa đọc"
          emptyTitle="Không có tin chưa đọc"
          emptyDescription="Bảng Msg_NoticeQueue trên bản demo đang có 0 dòng nên chưa có tin nào đã gửi quá 1 giờ mà chưa đọc. Đây là dữ liệu thật, không phải lỗi tải — khi có tin mới, bảng sẽ hiện tại đây."
          searchLabel="Tải lại danh sách"
          clientSearchFields={['Title', 'Content', 'SendFrom', 'Recipient']}
          clientSearchLabel="Tìm trong tin chưa đọc đã tải"
        />
      ) : (
        <ManageBrowse
          apiPath="/api/qc/thong-bao/cho-xu-ly"
          defaultParams={{}}
          fields={[]}
          columns={COLUMNS}
          details={DETAILS}
          rowKeyFields={['Id', 'NoticeId']}
          caption="Tin chờ xử lý"
          emptyTitle="Không có tin chờ xử lý"
          emptyDescription="Bảng Msg_NoticeQueue trên bản demo đang có 0 dòng nên chưa có tin nào đang chờ xử lý. Đây là dữ liệu thật, không phải lỗi tải — khi job thông báo tạo tin chờ xử lý, bảng sẽ hiện tại đây."
          searchLabel="Tải lại danh sách"
          clientSearchFields={['Title', 'Content', 'SendFrom', 'Recipient']}
          clientSearchLabel="Tìm trong tin chờ xử lý đã tải"
        />
      )}
    </div>
  );
}
