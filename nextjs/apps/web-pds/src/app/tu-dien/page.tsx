import { Shell } from '@/components/Shell';
import { SysDictionary } from '@/components/SysDictionary';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-dien — Từ điển dùng chung (dot-121 #133, lấp stub DictionariesController
 * DB PDS nội bộ). Bảng loại/mục chỉ-đọc qua BFF /api/tu-dien ← BaseAPI
 * `POST api/system/GetItemDetailsList` (app-token His.NextJS, probe-gate
 * 2026-12-14: 72 loại / 388 mục, OrganizeType 7, XT_YP_TSSX 5, DoctorTitle 9).
 * Giới hạn trung thực: tên loại là mã hệ thống (OrganizeType, XT_YP_TSSX…)
 * hiển thị nguyên văn — mẫu Base Web sys-items không có nhãn Việt nên không
 * tự dịch; tên mục hiển thị đúng như hệ thống gốc trả về. Chỉ đọc; thêm/sửa
 * mục từ điển là ghi, chờ quyết #1 — không nút giả.
 */
export default async function DictionariesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển dùng chung</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển dùng chung phục vụ các form nghiệp vụ: tra cứu theo loại từ điển (mã hệ thống hiển thị
        nguyên văn, ví dụ XT_YP_TSSX) rồi xem các mục con gồm tên, mã và trạng thái. Dữ liệu thật từ
        BaseAPI qua BFF, chỉ đọc — thêm/sửa mục từ điển chưa mở.
      </p>
      <SysDictionary />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Lý do lãi / lỗ thuốc</h2>
      <p className="mt-1 text-sm text-slate-600">Danh mục lý do lãi/lỗ (DictionariesController gốc) — thêm/sửa/xóa thật qua PDS.API. Xóa là xóa cứng như bản gốc.</p>
      <ParityPanel config={{
        listEndpoint: '/api/Dictionaries/GetPagintionGridJson', paged: true,
        columns: [
          { key: 'syyy', header: 'Lý do lãi/lỗ' },
          { key: 'sybz', header: 'Loại', labels: { '0': 'Lỗ', '1': 'Lãi' } },
          { key: 'px', header: 'Thứ tự', align: 'right' },
          { key: 'zt', header: 'Trạng thái', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
        ],
        rowKey: 'syyyId',
        formFields: [
          { name: 'syyy', label: 'Lý do lãi/lỗ', required: true },
          { name: 'sybz', label: 'Loại lãi/lỗ', type: 'select', required: true, options: [{ value: '0', label: 'Lỗ' }, { value: '1', label: 'Lãi' }] },
          { name: 'px', label: 'Thứ tự', type: 'number' },
          { name: 'zt', label: 'Trạng thái', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/Dictionaries/SubmitSyyyForm',
        keyParam: 'keyValue', keyField: 'syyyId',
        deleteEndpoint: '/api/Dictionaries/DeleteSyyyForm',
        deleteLabel: 'Xóa cứng lý do lãi/lỗ này như bản gốc?',
        searchPlaceholder: 'Lý do lãi/lỗ',
      }} />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Cấu hình phát thuốc kho → nhà thuốc</h2>
      <ParityPanel config={{
        listEndpoint: '/api/Dictionaries/GetFypzPagintionGridJson', paged: true,
        columns: [
          { key: 'ykCode', header: 'Mã kho thuốc' }, { key: 'yfCode', header: 'Mã nhà thuốc' },
          { key: 'zt', header: 'Trạng thái', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
        ],
        rowKey: 'Id',
        formFields: [
          { name: 'ykCode', label: 'Kho thuốc', required: true, optionsEndpoint: '/api/Dictionaries/GetYFYKCodeSelectJson' },
          { name: 'yfCode', label: 'Nhà thuốc', required: true, optionsEndpoint: '/api/Dictionaries/GetYFYKCodeSelectJson' },
          { name: 'zt', label: 'Trạng thái', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/Dictionaries/SubmitFypzForm',
        keyParam: 'keyValue', keyField: 'Id',
        deleteEndpoint: '/api/Dictionaries/DeleteFypzForm',
        deleteLabel: 'Xóa cứng cấu hình phát thuốc này như bản gốc?',
      }} />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Cấu hình phát thuốc cho khoa</h2>
      <ParityPanel config={{
        listEndpoint: '/api/Dictionaries/GetKsFypzGridJson', paged: true,
        columns: [
          { key: 'ksCode', header: 'Mã khoa' }, { key: 'yfCode', header: 'Mã nhà thuốc' },
          { key: 'zt', header: 'Trạng thái', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
        ],
        rowKey: 'Id',
        formFields: [
          { name: 'ksCode', label: 'Khoa', required: true, optionsEndpoint: '/api/Dictionaries/GetKsCodeSelectJson', optionsParams: { yjbmjb: '0' } },
          { name: 'yfCode', label: 'Nhà thuốc', required: true, optionsEndpoint: '/api/Dictionaries/GetYFYKCodeSelectJson' },
          { name: 'zt', label: 'Trạng thái', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/Dictionaries/SubmitKsFypzForm',
        keyParam: 'keyValue', keyField: 'Id',
        deleteEndpoint: '/api/Dictionaries/DeleteKsFypzForm',
        deleteLabel: 'Xóa cứng cấu hình phát thuốc cho khoa này như bản gốc?',
      }} />
    </Shell>
  );
}
