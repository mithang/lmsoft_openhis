import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /danh-muc-he-thong — dot-150 parity SysMedicineController. dot-1661: filter gốc SysMedicine/Index (zt Tất cả/0 Không hiệu lực/1 Hiệu lực mặc định Tất cả + phân loại thuốc ypflCode chọn từ GetListSelectJson, rỗng bỏ lọc) trước đây thiếu hẳn nên không lọc được thuốc đã tắt/theo phân loại dù API GridRequest + SQL GetPaginationList đọc cả hai (zt/ypflCode rỗng bỏ lọc); placeholder theo gốc/SQL keyword LIKE ypCode/ypmc/gjybdm/ybdm/py. dot-1665: bổ sung cột hiển thị gốc SysMedicine/Index mà SQL GetPaginationList select thật (ybdm/gjybmc/gjybdm/zfxz formatter 0..6/bzdw/mzcls/mzcldw/zycls/zycldw/djdw/zfbl/sfdlMc/ycmc/ypbzdm/mzzybz formatter 0 Dùng chung/1 Ngoại trú/2 Nội trú/khác Khác/cxjje/CreateTime) trước đây FE chỉ có 6 cột nên không đối chiếu được BHYT/tự trả/đơn vị lẻ; không thêm cột hidden gốc (xnhybdm/spm/py/isSynch). dot-1687: SQL GetPaginationList nay select x.CreatorCode/x.LastModifierCode/x.LastModifyTime/x.px (entity xt_yp + VO đã có field, px ghi modelyp.px) nên gắn 4 cột gốc Người tạo/Sửa cuối/Thời gian sửa cuối/Sắp xếp quanh CreateTime. dot-1673: cxjje=0 hiện '0.00' đúng formatter gốc SysMedicine/Index (cxjje==0||null -> "0.00") qua labels opt-in; null vẫn '—' không bịa số 0 cho dữ liệu thiếu, khác gốc có chủ đích đã ghi từ dot-1665. dot-1858: align đúng colModel SysMedicine/Index — lsj/mzcls/zycls/zfbl/cxjje bỏ align right (gốc 'left'), zt align 'center' (gốc center); ypgg/audit center vốn đúng gốc giữ nguyên. dot-1864: header zt 'Hiệu lực' đúng label colModel SysMedicine/Index (trước 'Trạng thái') + label form zt 'Hiệu lực' đúng checkbox SysMedicineAdd (formTitle 'Tùy chọn:' + checkbox 'Hiệu lực'); labels Đang dùng/Đã tắt giữ theo precedent toggle gốc kho-duoc/tu-dien/quay-thuoc, filter 'Trạng thái hiệu lực' vốn đúng gốc giữ nguyên. dot-1927: label form/header đúng formTitle SysMedicineAdd + colModel SysMedicine/Index — zxdw 'Đơn vị nhỏ nhất', py 'Chữ đầu phiên âm', ypgg 'Quy cách thuốc', ycmc 'Tên nhà máy dược', jl 'Hệ số chuyển đổi liều', zycldw/mzcldw 'Đơn vị lẻ nội/ngoại trú' (trước 'Đơn vị nhỏ'/'Chữ đầu mã vần'/'Quy cách'/'Nhà sản xuất'/'Liều lượng'/'Đơn vị tháo lẻ…'). dot-1949: placeholder form bzdw 'Đơn vị kho thuốc'/zycldw 'Đơn vị nội trú'/mzcldw 'Đơn vị ngoại trú' đúng SysMedicineAdd:303/255/279 (input required cùng id/name, trước FE không placeholder; zycls/mzcls/bzs gốc có placeholder nhưng FE không có field hệ số nên không thêm). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thuốc hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục thuốc hệ thống — dữ liệu thật từ API gốc, sửa thuốc đúng validation gốc. Danh mục tra cứu nhanh vẫn ở trang danh mục thuốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/SysMedicine/GetGridJson', paged: true,
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' },
          { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'ybdm', header: 'Mã BHYT' },
          { key: 'gjybmc', header: 'Tên BHYT quốc gia' },
          { key: 'gjybdm', header: 'Mã BHYT quốc gia' },
          { key: 'ypgg', header: 'Quy cách thuốc', align: 'center' },
          { key: 'zxdw', header: 'Đơn vị nhỏ nhất' },
          { key: 'zfxz', header: 'Tính chất tự trả', labels: {
            '0': 'Được thanh toán', '1': 'Tự trả', '2': 'Tự trả theo loại',
            '3': 'Tự túc hoàn toàn', '4': 'Hạng A', '5': 'Hạng B', '6': 'Hạng C',
          } },
          { key: 'lsj', header: 'Giá bán lẻ' },
          { key: 'bzdw', header: 'Đơn vị đóng gói' },
          { key: 'mzcls', header: 'Số lẻ ngoại trú' },
          { key: 'mzcldw', header: 'Đơn vị lẻ ngoại trú' },
          { key: 'zycls', header: 'Số lẻ nội trú' },
          { key: 'zycldw', header: 'Đơn vị lẻ nội trú' },
          { key: 'djdw', header: 'Đơn vị định giá' },
          { key: 'zfbl', header: 'Tỷ lệ tự trả' },
          { key: 'sfdlMc', header: 'Nhóm lớn' },
          { key: 'ycmc', header: 'Tên nhà máy dược' },
          { key: 'ypbzdm', header: 'Mã đóng gói thuốc' },
          { key: 'mzzybz', header: 'Cờ ngoại trú/nội trú', labels: {
            '0': 'Dùng chung', '1': 'Ngoại trú', '2': 'Nội trú',
          }, defaultLabel: 'Khác' },
          { key: 'cxjje', header: 'Giá trần BHYT', labels: { '0': '0.00' } },
          { key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
          { key: 'CreatorCode', header: 'Người tạo' },
          { key: 'CreateTime', header: 'Thời gian tạo' },
          { key: 'LastModifierCode', header: 'Sửa cuối', align: 'center' },
          { key: 'LastModifyTime', header: 'Thời gian sửa cuối', align: 'center' },
          { key: 'px', header: 'Sắp xếp' },
        ],
        rowKey: 'ypId',
        formFields: [
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'ypmc', label: 'Tên thuốc', required: true },
          { name: 'py', label: 'Chữ đầu phiên âm', required: true },
          { name: 'dlCode', label: 'Nhóm lớn', required: true },
          { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [
            { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' },
            { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' },
          ] },
          { name: 'djdw', label: 'Đơn vị định giá', required: true },
          { name: 'bzdw', label: 'Đơn vị đóng gói', required: true, placeholder: 'Đơn vị kho thuốc' },
          { name: 'zxdw', label: 'Đơn vị nhỏ nhất', required: true },
          { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [
            { value: '1', label: 'Có' }, { value: '0', label: 'Không' },
          ] },
          { name: 'ypgg', label: 'Quy cách thuốc', required: true },
          { name: 'ycmc', label: 'Tên nhà máy dược', required: true },
          { name: 'jxmc', label: 'Dạng bào chế', required: true },
          { name: 'jldw', label: 'Đơn vị liều', required: true },
          { name: 'jl', label: 'Hệ số chuyển đổi liều', type: 'number', required: true },
          { name: 'lsj', label: 'Giá bán lẻ', type: 'number', required: true },
          { name: 'zycldw', label: 'Đơn vị lẻ nội trú', required: true, placeholder: 'Đơn vị nội trú' },
          { name: 'mzcldw', label: 'Đơn vị lẻ ngoại trú', required: true, placeholder: 'Đơn vị ngoại trú' },
          { name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, options: [
            { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' },
          ] },
          { name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, options: [
            { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' },
            { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' },
          ] },
          { name: 'zt', label: 'Hiệu lực', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/SysMedicine/submitForm', entityParam: 'model',
        formEndpoint: '/api/SysMedicine/GetFormJson', formKeyParam: 'keyValue',
        keyParam: 'keyValue', keyField: 'ypId',
        filters: [
          { name: 'zt', label: 'Trạng thái hiệu lực', options: [
            { value: '', label: 'Tất cả' }, { value: '0', label: 'Không hiệu lực' },
            { value: '1', label: 'Hiệu lực' },
          ] },
          { name: 'ypflCode', label: 'Phân loại thuốc',
            optionsEndpoint: '/api/SysMedicine/GetListSelectJson',
            idField: 'ypflCode', textField: 'ypflmc',
            emptyOptionLabel: 'Tất cả phân loại', emptyOptionsLabel: 'Chưa có phân loại thuốc' },
        ],
        searchPlaceholder: 'Tên/Mã/Chữ đầu phiên âm',
        note: 'Sửa thuốc giữ nguyên ủy quyền kho hiện có trừ khi chọn lại kho ở bản gốc; biểu mẫu này không đổi ủy quyền kho.',
      }} />
    </Shell>
  );
}
