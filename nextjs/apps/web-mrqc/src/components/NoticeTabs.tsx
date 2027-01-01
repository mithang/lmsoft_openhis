'use client';

import { useEffect, useRef, useState } from 'react';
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
 * của vendor (cột "Ưu tiên"), không phải mức độ nghiêm trọng.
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
  { key: 'px', label: 'Ưu tiên', field: 'px' },
  { key: 'LastModifyTime', label: 'Cập nhật lần cuối', field: 'LastModifyTime' },
];

const DETAILS = [
  { key: 'Title', label: 'Tiêu đề', field: 'Title' },
  { key: 'Content', label: 'Nội dung', field: 'Content' },
  { key: 'SendFrom', label: 'Người gửi', field: 'SendFrom' },
  { key: 'Recipient', label: 'Người nhận', field: 'Recipient' },
  { key: 'RecipientType', label: 'Loại người nhận', field: 'RecipientType', map: RECIPIENT_TYPE_MAP },
  { key: 'NoticeStu', label: 'Trạng thái', field: 'NoticeStu', map: NOTICE_STU_MAP },
  { key: 'GroupYwlx', label: 'Nhóm nghiệp vụ', field: 'GroupYwlx', map: GROUP_YWLX_MAP },
  { key: 'QueueExecType', label: 'Kiểu thực thi', field: 'QueueExecType', map: QUEUE_EXEC_MAP },
  { key: 'px', label: 'Ưu tiên', field: 'px' },
  { key: 'CreateTime', label: 'Tạo lúc', field: 'CreateTime' },
  { key: 'LastModifyTime', label: 'Cập nhật lần cuối', field: 'LastModifyTime' },
  { key: 'CreatorCode', label: 'Người tạo', field: 'CreatorCode' },
];

type Tab = 'cho-xu-ly' | 'chua-doc';

export function NoticeTabs() {
  const [tab, setTab] = useState<Tab>('chua-doc');
  // MRQC r57 S3: panel tab cũ tháo khỏi DOM khi chuyển tab — kích
  // hoạt tab kia bằng trình đọc màn hình/giọng nói (focus không
  // chuyển vào nút tab) trong lúc focus đang ở ô tìm kiếm/nút
  // Xem/nút Thử lại/tabpanel của panel cũ thì phần tử đang giữ
  // focus bị tháo và focus rơi về body. Ghi nhận trường hợp đó
  // trước khi chuyển, vẽ xong đưa focus về nút tab vừa chọn;
  // focus ở ngoài vùng này hoặc đang ở nút tab thì không cướp.
  const rescueFocusRef = useRef<Tab | null>(null);
  const selectTab = (next: Tab) => {
    if (next === tab) return;
    const ae = document.activeElement;
    if (
      ae instanceof HTMLElement &&
      ae.closest('[data-testid="notice-tabs"]') !== null &&
      ae.getAttribute('role') !== 'tab'
    ) {
      rescueFocusRef.current = next;
    }
    setTab(next);
  };
  useEffect(() => {
    if (rescueFocusRef.current === tab) {
      rescueFocusRef.current = null;
      document.getElementById(`notice-tab-${tab}`)?.focus();
    }
  }, [tab]);
  // dot-1629: tab có id/aria-controls + vùng tabpanel tương ứng, phím
  // mũi tên/Home/End chuyển tab theo mẫu ARIA tabs (trước đây chỉ có
  // role=tab/aria-selected trơ, trình đọc màn hình không biết vùng nội dung).
  // MRQC r15 S3: chỉ tab active khai aria-controls — tabpanel của tab
  // kia không mount (khỏi tải thừa) nên khai sẽ trỏ tới id vắng mặt.
  // MRQC r45 S3: tính tab kế tiếp từ nút đang giữ focus, không
  // phải state tab đang chọn — kích hoạt bằng trình đọc màn
  // hình/giọng nói có thể không chuyển focus, focus còn ở tab cũ
  // thì mũi tên phải đi từ chính tab đó (mẫu ARIA tabs).
  const onTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const order: Tab[] = ['chua-doc', 'cho-xu-ly'];
    const focused: Tab = e.currentTarget.id === 'notice-tab-cho-xu-ly' ? 'cho-xu-ly' : 'chua-doc';
    const idx = order.indexOf(focused);
    let next: Tab | null = null;
    if (e.key === 'ArrowRight') next = order[(idx + 1) % order.length];
    else if (e.key === 'ArrowLeft') next = order[(idx - 1 + order.length) % order.length];
    else if (e.key === 'Home') next = order[0];
    else if (e.key === 'End') next = order[order.length - 1];
    if (!next) return;
    e.preventDefault();
    selectTab(next);
    document.getElementById(`notice-tab-${next}`)?.focus();
  };
  return (
    <div className="mt-4 min-w-0 max-w-full" data-testid="notice-tabs">
      <div role="tablist" aria-label="Thông báo chưa đọc / chờ xử lý" className="flex min-w-0 max-w-full flex-wrap gap-1">
        <button
          type="button"
          role="tab"
          id="notice-tab-chua-doc"
          aria-controls={tab === 'chua-doc' ? 'notice-panel-chua-doc' : undefined}
          aria-selected={tab === 'chua-doc'}
          tabIndex={tab === 'chua-doc' ? 0 : -1}
          data-testid="notice-tab-chua-doc"
          onClick={() => selectTab('chua-doc')}
          onKeyDown={onTabKeyDown}
          className={`min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${tab === 'chua-doc' ? 'bg-[#003087] text-white' : 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100'} min-w-[44px]`}
        >
          Chưa đọc
        </button>
        <button
          type="button"
          role="tab"
          id="notice-tab-cho-xu-ly"
          aria-controls={tab === 'cho-xu-ly' ? 'notice-panel-cho-xu-ly' : undefined}
          aria-selected={tab === 'cho-xu-ly'}
          tabIndex={tab === 'cho-xu-ly' ? 0 : -1}
          data-testid="notice-tab-cho-xu-ly"
          onClick={() => selectTab('cho-xu-ly')}
          onKeyDown={onTabKeyDown}
          className={`min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${tab === 'cho-xu-ly' ? 'bg-[#003087] text-white' : 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100'} min-w-[44px]`}
        >
          Chờ xử lý
        </button>
      </div>
      {/* MRQC r45 S3: vùng status luôn mounted ngoài hai tabpanel
          bị tháo/lắp khi chuyển tab — vùng đếm của ManageBrowse
          mới mount kèm chữ "Đang tải…" và dòng đếm chung chung,
          hai tab cùng số dòng thì không thông báo nào cho biết
          đang xem tab nào khi kích hoạt không đưa focus vào tab. */}
      <p role="status" className="sr-only">{`Đang xem tab ${tab === 'chua-doc' ? 'Chưa đọc' : 'Chờ xử lý'}`}</p>
      {tab === 'chua-doc' ? (
        <div role="tabpanel" id="notice-panel-chua-doc" aria-labelledby="notice-tab-chua-doc" tabIndex={0} className="min-w-0 max-w-full focus-visible:outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#003087]">
        <ManageBrowse
          apiPath="/api/qc/thong-bao/chua-doc"
          defaultParams={{}}
          fields={[]}
          columns={COLUMNS}
          details={DETAILS}
          rowKeyFields={['Id', 'NoticeId']}
          caption="Tin đã gửi chưa đọc"
          emptyTitle="Không có tin chưa đọc"
          emptyDescription="Hiện không có tin đã gửi quá 1 giờ mà chưa đọc. Nếu tải lỗi, trang hiện lỗi kèm nút thử lại thay vì danh sách trống."
          searchLabel="Tải lại danh sách tin chưa đọc"
          clientSearchFields={['Title', 'Content', 'SendFrom', 'Recipient']}
          clientSearchLabel="Tìm trong tin chưa đọc đã tải"
        />
        </div>
      ) : (
        <div role="tabpanel" id="notice-panel-cho-xu-ly" aria-labelledby="notice-tab-cho-xu-ly" tabIndex={0} className="min-w-0 max-w-full focus-visible:outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#003087]">
        <ManageBrowse
          apiPath="/api/qc/thong-bao/cho-xu-ly"
          defaultParams={{}}
          fields={[]}
          columns={COLUMNS}
          details={DETAILS}
          rowKeyFields={['Id', 'NoticeId']}
          caption="Tin chờ xử lý"
          emptyTitle="Không có tin chờ xử lý"
          emptyDescription="Hiện không có tin đang chờ xử lý ngay. Nếu tải lỗi, trang hiện lỗi kèm nút thử lại thay vì danh sách trống."
          searchLabel="Tải lại danh sách tin chờ xử lý"
          clientSearchFields={['Title', 'Content', 'SendFrom', 'Recipient']}
          clientSearchLabel="Tìm trong tin chờ xử lý đã tải"
        />
        </div>
      )}
    </div>
  );
}
