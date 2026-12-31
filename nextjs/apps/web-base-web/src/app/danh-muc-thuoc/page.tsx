import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { ServerPagedBrowse } from '@/components/ServerPagedBrowse';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../du-lieu-co-ban/PremiumCatalogHero';
import { PremiumGuideStrip } from './PremiumGuideStrip';

export const metadata: Metadata = {
  title: 'Danh mục thuốc | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-thuoc — Danh mục thuốc thật (dot-62 #81).
 * Dữ liệu thật từ WebAPI.Manage 8016 `GetMedicinePage` qua app-token AuthCenter
 * Tìm theo tên/mã (keyword), phân trang server,
 * bấm 1 dòng → trang chi tiết `/danh-muc-thuoc/[ypCode]`. Chỉ đọc.
 */
export default async function MedicineListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Danh mục thuốc"
        title="Danh mục thuốc"
        intro={
          <>
            Danh mục thuốc thật từ hệ thống gốc, số lượng hiển thị theo dữ liệu thật tại thời
            điểm tải (có giá bán lẻ, giá sỉ và mã BHYT trong dữ liệu; không có giá trúng thầu
            nên không hiển thị). Tên nhà sản xuất còn tiếng Trung gốc trong dữ liệu trả về —
            hiển thị đúng như dữ liệu gốc, không tự dịch.
          </>
        }
        note="Phần ghi ở mục quản trị bên dưới."
      />
      <PremiumCatalogCard label="Danh sách thuốc">
        <PremiumGuideStrip
          steps={[
            'Tìm theo tên hoặc mã thuốc, hoặc lọc theo nhóm thuốc.',
            'Bấm một dòng để xem chi tiết thuốc.',
            'Thêm, sửa, đổi trạng thái ở mục quản trị phía dưới.',
          ]}
          emptyHint="Nếu bảng trống, hãy xóa từ khóa tìm kiếm rồi tìm lại. Nếu hiện lỗi tải dữ liệu, bấm Thử lại trong khung lỗi; lỗi còn lặp lại thì báo quản trị hệ thống kèm mã thuốc đang tìm."
        />
        <ServerPagedBrowse
        apiPath="/api/danh-muc/thuoc"
        defaultParams={{ keyword: '' }}
        fields={[
          {
            name: 'keyword',
            label: 'Tìm theo tên mã thuốc',
            placeholder: 'Ví dụ: Aspirin, 00001904-1…',
          },
          {
            name: 'code',
            label: 'Lọc theo nhóm thuốc',
            placeholder: 'Ví dụ: 01 — để trống = tất cả',
          },
        ]}
        columns={[
          { key: 'ypCode', label: 'Mã thuốc', field: 'ypCode' },
          { key: 'ypmc', label: 'Tên thuốc', field: 'ypmc' },
          { key: 'jx', label: 'Dạng bào chế', field: 'jx' },
          { key: 'jl', label: 'Hàm lượng', fields: ['jl', 'jldw'] },
          { key: 'ypgg', label: 'Quy cách', field: 'ypgg' },
          { key: 'lsj', label: 'Giá bán lẻ', field: 'lsj' },
          { key: 'ybdm', label: 'Mã BHYT', field: 'ybdm' },
          { key: 'zt', label: 'Trạng thái', field: 'zt', map: { '1': 'Đang dùng', '0': 'Vô hiệu' } },
        ]}
        rowKeyField="ypCode"
        detailHrefPrefix="/danh-muc-thuoc/"
        pageSize={15}
        caption="Danh sách thuốc"
        emptyTitle="Không tìm thấy thuốc nào"
        emptyDescription="Thử tìm bằng từ khóa khác hoặc xóa điều kiện lọc rồi tìm lại."
        searchLabel="Tìm thuốc"
        />
      </PremiumCatalogCard>
      <PremiumCatalogCard label="Quản trị danh mục thuốc">
        <BaseCrudClient config={{ title: "Quản trị danh mục thuốc", description: "Đọc/ghi dữ liệu thật, đúng thao tác của hệ thống gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicine_GetGridJson', idField: 'ypId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', searchFields: [{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }, { name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', options: [{ value: '', label: 'Tất cả' }], codeSelector: { action: 'SysMedicineClassification_GetListSelectJson', valueFields: ['ypflCode'], labelFields: ['ypflmc'] } }], fields: [{ name: 'ypCode', label: 'Mã thuốc' , required: true}, { name: 'ypmc', label: 'Tên thuốc' , required: true}, { name: 'spm', label: 'Tên thương mại', hideInTable: true }, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'ypmc' }, { name: 'jx', label: 'Dạng bào chế', type: 'select', required: true, codeSelector: { action: 'SysMedicineFormulation_GetListSelectJson', valueFields: ['jxCode'], labelFields: ['jxmc'] } }, { name: 'bzdw', label: 'Đơn vị đóng gói' , required: true, placeholder: 'Đơn vị kho thuốc'}, { name: 'lsj', label: 'Giá bán lẻ', type: 'number', step: 'any' , required: true, blurDecimals: 4, displayDecimals: 4}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'dlCode', label: 'Nhóm lớn', type: 'select', required: true, codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }, { name: 'sfdlMc', label: 'Tên nhóm phí', hideInForm: true }, { name: 'ypflMc', label: 'Tên phân loại thuốc', hideInForm: true }, { name: 'ypgg', label: 'Quy cách thuốc', required: true }, { name: 'ycmc', label: 'Tên nhà sản xuất' }, { name: 'jxmc', label: 'Tên dạng bào chế', hideInForm: true }, { name: 'jldw', label: 'Đơn vị liều', required: true }, { name: 'jl', label: 'Hệ số chuyển đổi liều', type: 'number', required: true }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }], valueLabels: { '1': 'Có', '0': 'Không' } }, { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }], valueLabels: { '0': 'Được thanh toán', '1': 'Tự trả', '2': 'Tự trả theo loại', '3': 'Tự túc hoàn toàn', '4': 'Loại A', '5': 'Loại B', '6': 'Loại C' } }, { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', allowNegative: true }, { name: 'zycldw', label: 'Đơn vị nội trú', required: true, placeholder: 'Đơn vị nội trú' }, { name: 'zycls', label: 'Số lượng lẻ nội trú', type: 'number', step: '1', required: true, positiveInteger: 'Hệ số chuyển đổi nội trú phải lớn hơn 0 số nguyên!', placeholder: 'Hệ số chuyển đổi nội trú' }, { name: 'mzcldw', label: 'Đơn vị ngoại trú', required: true, placeholder: 'Đơn vị ngoại trú' }, { name: 'mzcls', label: 'Số lượng lẻ ngoại trú', type: 'number', step: '1', required: true, positiveInteger: 'Hệ số chuyển đổi ngoại trú phải lớn hơn 0 số nguyên!', placeholder: 'Hệ số chuyển đổi ngoại trú' }, { name: 'djdw', label: 'Đơn vị định giá', hideInForm: true }, { name: 'ypbzdm', label: 'Mã đóng gói thuốc', hideInForm: true }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', hideInForm: true, valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Khác' } }, { name: 'cxjje', label: 'Giá trần BHYT', type: 'number', step: 'any', decimalOnly: true, valueLabels: { '0': '0.00', '': '0.00' } }, { name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', hideInTable: true, codeSelector: { action: 'SysMedicineClassification_GetListSelectJson', valueFields: ['ypflCode'], labelFields: ['ypflmc'] } }, { name: 'pzwh', label: 'Số đăng ký', hideInTable: true }, { name: 'mrjl', label: 'Liều dùng mặc định', type: 'number', step: 'any', hideInTable: true }, { name: 'mrpc', label: 'Tần suất mặc định', type: 'select', hideInTable: true, codeSelector: { action: 'SysMedicine_GetPcSelectJson', valueFields: ['id'], labelFields: ['text'] } }, { name: 'mryf', label: 'Cách dùng mặc định', type: 'select', hideInTable: true, codeSelector: { action: 'SysMedicine_GetUsageFloat', valueFields: ['yfCode'], labelFields: ['yfmc'] } }, { name: 'gjybdm', label: 'Mã BHYT quốc gia', hideInTable: true }, { name: 'gjybmc', label: 'Tên BHYT quốc gia', hideInTable: true }, { name: 'ybdm', label: 'Mã BHYT tỉnh', hideInTable: true }, { name: 'ybgg', label: 'Quy cách BHYT', hideInTable: true }, { name: 'kcyjz', label: 'Giá trị cảnh báo tồn kho', type: 'number', step: '1', hideInTable: true, placeholder: 'Đặt giá trị theo đơn vị nhỏ nhất' }, { name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }, { name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', blurDecimals: 4, hideInTable: true }, { name: 'zxdw', label: 'Đơn vị nhỏ nhất', hideInTable: true }, { name: 'bzs', label: 'Hệ số chuyển đổi kho thuốc', type: 'number', step: '1', required: true, positiveInteger: 'Hệ số chuyển đổi kho thuốc phải lớn hơn 0 số nguyên!', hideInTable: true, placeholder: 'Hệ số chuyển đổi kho thuốc' }, { name: 'dcxl', label: 'Giới hạn một lần', type: 'number', step: 'any', decimalOnly: true, hideInTable: true }, { name: 'mbxl', label: 'Giới hạn bệnh mạn tính', type: 'number', step: 'any', decimalOnly: true, hideInTable: true }, { name: 'zbbz', label: 'Hình thức đấu thầu', type: 'select', hideInTable: true, codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'MedicineTenderMethod' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'yptssx', label: 'Thuộc tính thuốc', type: 'select', hideInTable: true, codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'XT_YP_TSSX' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' }] }, { name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' }, { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' }] }, { name: 'tsypbz', label: 'Cờ thuốc đặc biệt', type: 'select', hideInTable: true, codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'tsypbz' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true, valueLabels: { '0': '0 — Chưa đồng bộ BHYT', '1': '1 — Đã đồng bộ BHYT', '2': '2 — Chưa có mã BHYT' } }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicine_GetFormJson', submitAction: 'SysMedicine_SubmitForm', note: "Tải lên BHYT ngoài không mở ở cổng mới — giữ chặn." }} />
      </PremiumCatalogCard>
    </Shell>
  );
}
