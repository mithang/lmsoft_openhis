import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { HerpUpload } from '@/components/HerpUpload';
import { requireOperator } from '@/lib/require-operator';
import { PRODUCT_UNIT_COLUMNS, ZT_LABELS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** vat-tu — Danh mục vật tư (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Danh mục vật tư',
        description: 'Tra cứu, thêm/sửa/xóa vật tư, kiểm tra trùng mã, thêm/sửa/xóa đơn vị khả dụng — đúng bản gốc.',
        action: 'ProductList',
        searchFields: [{ name: 'keyWord', label: 'Từ khóa (mã/tên/py)' }, { name: 'lb', label: 'Loại', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text' }, { name: 'zt', label: 'Trạng thái', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Ngừng dùng' }] }],
        columns: [{ key: 'productCode', label: 'Mã vật tư' }, { key: 'name', label: 'Tên vật tư' }, { key: 'py', label: 'Mã tra nhanh' }, { key: 'gg', label: 'Quy cách' }, { key: 'brand', label: 'Nhãn hiệu' }, { key: 'supplierName', label: 'Nhà cung cấp' }, { key: 'jj', label: 'Giá nhập' }, { key: 'lsj', label: 'Giá bán lẻ' }, { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }],
        submitAction: 'ProductSubmit',
        // dot-1589 form đúng Product/Form gốc: typeId select
        // GetPatientTreeSelectJson ('' ==Vui lòng chọn==), minUnit
        // select GetProductUnitSelectJson Id/name ('' =Vui lòng
        // chọn=); dot-1632 supplierId floating GetProducers đúng
        // gốc (ô hiện supplierName, hidden Id, keyword = chữ gõ,
        // chọn dòng ghi cả supplierId + supplierName) thay select
        // Producers nạp toàn bộ dot-1589;
        // bổ sung ô gốc còn thiếu zxqds/zfxz(EnumZFXZv2 1/4/5/6)/
        // zfbl/ybdm/gjybdm/hcgjybdm/zblb/hslb/kcyjz (entity nhận đủ).
        // productCode giữ nguyên (dot-1310 BLOCKED không mở lại).
        formFields: [
          { name: 'name', label: 'Tên vật tư', required: true }, { name: 'py', label: 'Phiên âm đầu', required: true },
          { name: 'typeId', label: 'Loại', type: 'select', required: true, optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==' },
          { name: 'minUnit', label: 'Đơn vị nhỏ nhất', type: 'select', required: true, optionsAction: 'UnitSelect', optionsValueKey: 'Id', optionsTextKey: 'name', optionsEmptyLabel: '=Vui lòng chọn=' },
          { name: 'jj', label: 'Giá nhập', type: 'number', required: true }, { name: 'lsj', label: 'Giá bán lẻ', type: 'number', required: true },
          { name: 'productCode', label: 'Mã vật tư', required: true },
          { name: 'supplierId', label: 'Nhà sản xuất', producerSelector: true, derivedTextField: 'supplierName' },
          { name: 'brand', label: 'Thương hiệu' }, { name: 'zxqds', label: 'Số lượng đặt tối thiểu', type: 'number', integer: true },
          { name: 'zczh', label: 'Số giấy đăng ký' }, { name: 'gg', label: 'Kiểu mẫu, quy cách' },
          { name: 'sffy', label: 'Có tái sử dụng không', type: 'checkbox', defaultValue: '0' }, { name: 'sfgt', label: 'Có theo ca mổ không', type: 'checkbox', defaultValue: '0' }, { name: 'sflkc', label: 'Có tồn kho bằng 0 không', type: 'checkbox', defaultValue: '0' },
          { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', optionsEmptyLabel: '==Vui lòng chọn==', options: [{ value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] },
          { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number' }, { name: 'ybdm', label: 'Mã bảo hiểm y tế tỉnh' },
          { name: 'gjybdm', label: 'Mã bảo hiểm y tế quốc gia' }, { name: 'hcgjybdm', label: 'Mã chi tiết (Mua hàng)' },
          { name: 'zblb', label: 'Loại sổ sách' }, { name: 'hslb', label: 'Loại hạch toán' }, { name: 'kcyjz', label: 'Ngưỡng cảnh báo tồn kho', type: 'number', integer: true },
          { name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' }, { name: 'iswzsame', label: 'Vật tư y tế tiêu hao', type: 'checkbox', defaultValue: '0' },
          { name: 'imageUrl', label: 'Đường dẫn ảnh' },
        ],
        deleteAction: 'ProductDelete',
        // dot-1620 tab Đơn vị khả dụng Product/Form gốc: lưới
        // GetProductUnitGridJson = rel entity (Id/unit/unitId/
        // zhyz) -> ProductUnitList (ProductUnits distinct dwmc
        // không Id, không sửa/xóa được); form unitId select
        // GetProductUnitSelectJson Id/name ('' ==Vui lòng chọn==)
        // + zhyz, Xóa/Xác nhận, sửa btn_edit nạp dòng, Xóa
        // DeleteProductUnit relId. Gốc SubmitUnit kiểm nhầm
        // #contactName/#telphone (copy Supplier, không tồn tại
        // ở Product/Form) nên câu chặn không bao giờ chạy; Next
        // kiểm đúng unitId/zhyz với nguyên văn câu gốc.
        // Tab Thêm đơn vị gốc trùng trang vat-tu/don-vi
        // (UnitSubmit name/remark/zt) nên không dựng lại ở đây.
        detailAction: 'ProductUnitList', detailParam: 'productId', detailColumns: PRODUCT_UNIT_COLUMNS,
        detailTitle: 'Đơn vị khả dụng', detailTitleField: 'name',
        detailForm: {
          title: 'Đơn vị khả dụng', submitAction: 'ProductUnitSubmit',
          entityKey: 'rel', parentParam: 'keyWord', cleanLabel: 'Xóa',
          parentRequiredMessage: 'Vui lòng gửi thông tin cơ bản của vật tư trước rồi mới sửa đơn vị vật tư',
          fields: [
            { name: 'unitId', label: 'Đơn vị', type: 'select', required: true, optionsAction: 'UnitSelect', optionsValueKey: 'Id', optionsTextKey: 'name', optionsEmptyLabel: '==Vui lòng chọn==', derivedTextField: 'unitName', derivedRowField: 'unit', requiredMessage: 'Đơn vịlà bắt buộc' },
            { name: 'zhyz', label: 'Hệ số chuyển đổi', type: 'number', required: true, requiredMessage: 'Hệ số chuyển đổi là bắt buộc' },
          ],
        },
        detailRowActions: [{ label: 'Xóa', action: 'ProductUnitDelete', params: { relId: 'Id' } }],
        toolbarActions: [{ label: 'Sinh mã vật tư', action: 'ProductCode' }],
      }} />
      <HerpUpload kind="product" title="Tải ảnh vật tư" accept=".jpg,.bmp,.png" hint="Đúng bản gốc: ảnh jpg/bmp/png, tối đa 5MB. Đường dẫn trả về dán vào trường imageUrl của vật tư." />
    </Shell>
  );
}
