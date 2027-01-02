import type { Metadata } from 'next';
import { formatLocalDate } from '@/lib/local-date';
import { ContentLink } from '@/components/ContentLink';
import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { NoticeGroups } from '@/components/NoticeGroups';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /thong-bao — Hộp tin nhắn (MedicalCenter/MessageQuery gốc, dot-143):
 * tin đã gửi thật qua MsgQueue/NoticeQuery + nhóm thông báo thật.
 * Tin chưa đọc/chờ xử lý xem ở /thong-bao-chua-doc.
 */
export const metadata: Metadata = {
  title: 'Hộp tin nhắn — MRQC | Viet HIS',
};

export default async function MessageBoxPage() {
  const operator = await requireOperator();
  // dot-1599 (residual dot-1242): tháng mặc định theo ngày ICT qua
  // formatLocalDate (dot-1996, lib/local-date), không theo múi giờ máy
  // chủ — quanh nửa đêm đầu tháng ICT, giờ máy chủ UTC còn ở tháng trước.
  const ym = formatLocalDate().slice(0, 7);
  const [year, month] = ym.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const ksrq = `${ym}-01`;
  const jsrq = `${ym}-${String(lastDay).padStart(2, '0')}`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hộp tin nhắn</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tin kiểm soát chất lượng đã gửi theo trạng thái và khoảng ngày — dữ liệu thật từ
        hệ thống gốc, kết nối bằng quyền truy cập của hệ thống. Tin chưa đọc /
        chờ xử lý:{' '}
        <ContentLink className="inline-flex min-h-[44px] items-center font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere]" href="/thong-bao-chua-doc">
          Thông báo chưa đọc
        </ContentLink>
        .
      </p>
      <ManageBrowse
        apiPath="/api/qc/thong-bao/da-gui"
        defaultParams={{ status: '', ksrq, jsrq }}
        fields={[
          {
            name: 'status',
            label: 'Trạng thái tin',
            options: [
              { value: '', label: 'Tất cả' },
              { value: '0', label: 'Chưa gửi' },
              { value: '1', label: 'Đã gửi' },
              { value: '2', label: 'Đã đọc' },
              { value: '9', label: 'Chờ xử lý' },
            ],
          },
          { name: 'ksrq', label: 'Từ ngày', type: 'date' },
          { name: 'jsrq', label: 'Đến ngày', type: 'date' },
        ]}
        columns={[
          { key: 'Title', label: 'Tiêu đề', field: 'Title' },
          { key: 'Group', label: 'Nhóm', fields: ['GroupName', 'GroupTag'] },
          { key: 'SendFrom', label: 'Người gửi', field: 'SendFrom' },
          { key: 'Recipient', label: 'Người nhận', field: 'Recipient' },
          {
            key: 'NoticeStu',
            label: 'Trạng thái',
            field: 'NoticeStu',
            map: { '0': 'Chưa gửi', '1': 'Đã gửi', '2': 'Đã đọc', '9': 'Chờ xử lý' },
          },
        ]}
        details={[
          { key: 'Title', label: 'Tiêu đề', field: 'Title' },
          { key: 'Content', label: 'Nội dung', field: 'Content' },
          { key: 'Group', label: 'Nhóm', fields: ['GroupName', 'GroupTag'] },
          { key: 'SendFrom', label: 'Người gửi', field: 'SendFrom' },
          { key: 'Recipient', label: 'Người nhận', field: 'Recipient' },
          {
            key: 'NoticeStu',
            label: 'Trạng thái',
            field: 'NoticeStu',
            map: { '0': 'Chưa gửi', '1': 'Đã gửi', '2': 'Đã đọc', '9': 'Chờ xử lý' },
          },
          { key: 'CreateTime', label: 'Thời gian tạo', field: 'CreateTime' },
        ]}
        rowKeyFields={['NoticeId', 'Title', 'Recipient']}
        caption="Tin kiểm soát chất lượng đã gửi"
        emptyTitle="Chưa có tin nào"
        emptyDescription="Không có tin kiểm soát chất lượng nào khớp trạng thái và khoảng ngày đã tìm trong dữ liệu trả về. Gửi tin mới ở trang Tin nhắn kiểm soát chất lượng."
        searchLabel="Tìm tin"
      />
      <h2 className="mt-6 text-lg font-semibold text-slate-900">Nhóm thông báo đã cấu hình</h2>
      <NoticeGroups />
    </Shell>
  );
}
