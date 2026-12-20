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
 * dot-1835: 3 panel dưới bổ sung cột audit gốc Dictionaries còn thiếu
 * sau zt (syyy/Fypz đủ CreatorCode 'Người tạo'/CreateTime 'Thời gian
 * tạo'/LastModifierCode 'Người sửa cuối'/LastModifyTime 'Thời gian
 * sửa cuối' vì SQL GetPagintionList + entity select/đủ field; KsFypz
 * chỉ CreatorCode/CreateTime vì SQL/entity không có LastModifier* —
 * cần sửa backend riêng, không bịa cột rỗng như quay-thuoc dot-1826).
 * dot-1850: align đúng gốc Dictionaries — px syyy bỏ align right
 * (gốc align 'left'), zt cả 3 panel align 'center' (gốc center).
 */
export default async function DictionariesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển dùng chung</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển dùng chung phục vụ các biểu mẫu nghiệp vụ: tra cứu theo loại từ điển (mã hệ thống hiển thị
        nguyên văn, ví dụ XT_YP_TSSX) rồi xem các mục con gồm tên, mã và trạng thái. Dữ liệu thật từ
        BaseAPI qua máy chủ, chỉ đọc — thêm/sửa mục từ điển chưa mở.
      </p>
      <SysDictionary />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Nguyên nhân lãi/lỗ thuốc</h2>
      <p className="mt-1 text-sm text-slate-600">Danh mục nguyên nhân lãi/lỗ (gốc) — thêm/sửa/xóa thật qua PDS.API. Xóa là xóa cứng như bản gốc.</p>
      <ParityPanel config={{
        listEndpoint: '/api/Dictionaries/GetPagintionGridJson', paged: true,
        columns: [
          { key: 'syyy', header: 'Nguyên nhân lãi/lỗ' },
          { key: 'sybz', header: 'Cờ thừa thiếu', labels: { '0': 'Báo hỏng', '1': 'Báo thừa' } },
          { key: 'px', header: 'Sắp xếp' },
          { key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
          { key: 'CreatorCode', header: 'Người tạo' },
          { key: 'CreateTime', header: 'Thời gian tạo' },
          { key: 'LastModifierCode', header: 'Người sửa cuối' },
          { key: 'LastModifyTime', header: 'Thời gian sửa cuối' },
        ],
        rowKey: 'syyyId',
        formFields: [
          { name: 'syyy', label: 'Nguyên nhân lãi/lỗ', required: true },
          { name: 'sybz', label: 'Cờ thừa thiếu', type: 'select', required: true, options: [{ value: '0', label: 'Báo hỏng' }, { value: '1', label: 'Báo thừa' }] },
          { name: 'px', label: 'Sắp xếp', type: 'number', step: '1' },
          { name: 'zt', label: 'Hiệu lực', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/Dictionaries/SubmitSyyyForm',
        keyParam: 'keyValue', keyField: 'syyyId',
        deleteEndpoint: '/api/Dictionaries/DeleteSyyyForm',
        deleteLabel: 'Xóa cứng nguyên nhân lãi/lỗ này như bản gốc?',
        searchPlaceholder: 'Nguyên nhân lãi/lỗ',
      }} />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Cấu hình phát thuốc kho → nhà thuốc</h2>
      {/* dot-1612: SQL GetPagintionList select b.yfbmmc as ykCode /
          c.yfbmmc as yfCode (TÊN, không phải mã; gốc FypzIndex header
          "Kho thuốc"/"Nhà thuốc", placeholder "Kho thuốc/Nhà thuốc",
          keyword LIKE cả hai tên). Sửa phải nạp GetFypzFormJson như gốc
          FypzForm (mã thật) — prefill từ dòng lưới sẽ gửi tên thành mã.
          dot-1630: options tách cấp yjbmjb như gốc FypzForm (ykCode
          GetCodeSelectJson yjbmjb=1 kho thuốc, yfCode yjbmjb=2 nhà
          thuốc; SQL GetCodeName lọc xt_yfbm.yjbmjb=@yjbmjb) — trước đây
          cả hai dùng GetYFYKCodeSelectJson (không lọc cấp) nên chọn
          được nhà thuốc làm kho thuốc và ngược lại. */}
      <ParityPanel config={{
        listEndpoint: '/api/Dictionaries/GetFypzPagintionGridJson', paged: true,
        columns: [
          { key: 'ykCode', header: 'Kho thuốc' }, { key: 'yfCode', header: 'Nhà thuốc' },
          { key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
          { key: 'CreatorCode', header: 'Người tạo' },
          { key: 'CreateTime', header: 'Thời gian tạo' },
          { key: 'LastModifierCode', header: 'Người sửa cuối' },
          { key: 'LastModifyTime', header: 'Thời gian sửa cuối' },
        ],
        rowKey: 'Id',
        formEndpoint: '/api/Dictionaries/GetFypzFormJson', formKeyParam: 'keyValue',
        searchPlaceholder: 'Kho thuốc/Nhà thuốc',
        formFields: [
          { name: 'ykCode', label: 'Kho thuốc', required: true, optionsEndpoint: '/api/Dictionaries/GetCodeSelectJson', optionsParams: { yjbmjb: '1' } },
          { name: 'yfCode', label: 'Nhà thuốc', required: true, optionsEndpoint: '/api/Dictionaries/GetCodeSelectJson', optionsParams: { yjbmjb: '2' } },
          { name: 'zt', label: 'Hiệu lực', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/Dictionaries/SubmitFypzForm',
        keyParam: 'keyValue', keyField: 'Id',
        deleteEndpoint: '/api/Dictionaries/DeleteFypzForm',
        deleteLabel: 'Xóa cứng cấu hình phát thuốc này như bản gốc?',
      }} />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Cấu hình phát thuốc cho khoa</h2>
      {/* dot-1612: SQL select c.Name as ksCode / b.yfbmmc as yfCode
          (TÊN; gốc KsFypzIndex header "Nhà thuốc"/"Khoa"). Keyword SQL
          chỉ LIKE tên nhà thuốc (b.yfbmmc) dù placeholder gốc ghi
          "Nhà thuốc/Khoa" -> placeholder ghi đúng phạm vi thật. Sửa nạp
          GetKsFypzFormJson (mã thật) như gốc KsFypzForm. dot-1630:
          yfCode GetCodeSelectJson yjbmjb=2 và ksCode
          GetKsCodeSelectJson yjbmjb=2 đúng gốc KsFypzForm (trước đây
          yfCode không lọc cấp, ksCode gửi yjbmjb=0). dot-1846: thứ tự cột lưới + field form yfCode 'Nhà thuốc' trước ksCode 'Khoa' đúng colModel KsFypzIndex và formTitle KsFypzForm; trước FE khoa trước nhà thuốc lệch gốc. */}
      <ParityPanel config={{
        listEndpoint: '/api/Dictionaries/GetKsFypzGridJson', paged: true,
        columns: [
          { key: 'yfCode', header: 'Nhà thuốc' }, { key: 'ksCode', header: 'Khoa' },
          { key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
          { key: 'CreatorCode', header: 'Người tạo' },
          { key: 'CreateTime', header: 'Thời gian tạo' },
        ],
        rowKey: 'Id',
        formEndpoint: '/api/Dictionaries/GetKsFypzFormJson', formKeyParam: 'keyValue',
        searchPlaceholder: 'Tên nhà thuốc',
        formFields: [
          { name: 'yfCode', label: 'Nhà thuốc', required: true, optionsEndpoint: '/api/Dictionaries/GetCodeSelectJson', optionsParams: { yjbmjb: '2' } },
          { name: 'ksCode', label: 'Khoa', required: true, optionsEndpoint: '/api/Dictionaries/GetKsCodeSelectJson', optionsParams: { yjbmjb: '2' } },
          { name: 'zt', label: 'Hiệu lực', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/Dictionaries/SubmitKsFypzForm',
        keyParam: 'keyValue', keyField: 'Id',
        deleteEndpoint: '/api/Dictionaries/DeleteKsFypzForm',
        deleteLabel: 'Xóa cứng cấu hình phát thuốc cho khoa này như bản gốc?',
      }} />
    </Shell>
  );
}
