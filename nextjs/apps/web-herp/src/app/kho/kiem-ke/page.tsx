import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { INVENTORY_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/**
 * kho/kiem-ke — Kiểm kê kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc).
 * dot-1429: InventoryQueryList đòi param.pdId>0 lồng trong
 * InventorySearchDTO (pdId/pdsj/keyWord/wzzt/lb/kcxs) — kssj/jssj phẳng
 * cũ bị bỏ, lưới luôn rỗng. Gốc InventoryQuery/InventoryAction chọn
 * phiếu ở ddlRQ (GetPdsj: value pdId, text pdsj) + txtSRM keyWord;
 * Cancel/EndInventory gửi pdId của phiếu đã chọn, không phải của dòng
 * (VInventoryInfoEntity không có pdId). BFF bọc pdId/keyWord vào param;
 * warehouseId giữ phẳng ở request base; dot-1540 chọn kho từ
 * CurrentUserKfList (kfId/kfName như ddlkfbm gốc, tự chọn kho đầu
 * = kho hiện tại gốc) thay nhập GUID tay, đổi kho nạp lại pdId của
 * đúng kho (optionsDependsOn), Start/Cancel/End gửi warehouseId đã
 * chọn (optional: trống backend tự lấy kho đầu như gốc).
 * dot-1431: pdId không nhập tay nữa — select nạp InventoryDates
 * (Herp.API bọc GetPdsj(currentKf, OrganizeId), trả {pdId,pdsj} mới
 * nhất trước), value pdId/text pdsj như ddlRQ bindSelect gốc, tự chọn
 * phiếu đầu + tải lưới; nút toolbar 'Ngày kiểm kê' workaround bỏ.
 * Chưa chọn phiếu (danh sách rỗng/lỗi nạp) thì Cancel/End vẫn bị chặn
 * trống như dot-1429, không gửi pdId=0.
 * dot-1440: autoCarryDown đúng gốc InventoryAction — checkbox
 * #autoCarryDown checked sẵn, nhãn 'Tự động kết chuyển:', F3 kết thúc
 * gửi {pdId: ddlRQ đã chọn, autoCarryDown: checked ? '1' : '0'}
 * (InventoryPdRequest{pdId long, autoCarryDown string}; backend
 * EndInventory chỉ CarryOverProduct khi '1'.Equals(autoCarryDown)),
 * checked thì confirm riêng 'Xác nhận tự động tạo kết chuyển?'.
 * FE cũ cố định '=0' nên không bao giờ tự kết chuyển như mặc định
 * gốc. Checkbox nằm ở thanh tìm kiếm nhưng excludeFromSearch (không
 * gửi kèm InventoryQueryList), chỉ nuôi payload EndInventory qua
 * paramsFromSearch; bỏ chọn gửi '0' chuỗi, không ép số.
 * dot-1761: Start/Cancel/End xong nạp lại select pdId
 * (refreshSearchSelect, GetPdsj + btn_search gốc) — Start chọn
 * phiếu mới từ ack inventory.pdId/pdsj (null khi treo phiếu thì
 * giữ phiếu đang chọn), Cancel phiếu đang chọn biến mất thì
 * chọn phiếu đầu còn lại, End giữ phiếu còn trong danh sách;
 * lưới tải lại trang 1 theo phiếu chọn lại thay search cũ.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kiểm kê kho', description: 'Bắt đầu/lưu/hủy/kết thúc kiểm kê, truy vấn phiếu kiểm kê — đúng bản gốc.',
        action: 'InventoryQueryList', columns: INVENTORY_COLUMNS,
        searchFields: [{ name: 'warehouseId', label: 'Kho', type: 'select', optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName', optionsEmptyLabel: 'Kho hiện tại (mặc định)', optionsAutoSelectFirst: true }, { name: 'pdId', label: 'Ngày kiểm kê', type: 'select', optionsAction: 'InventoryDates', optionsValueKey: 'pdId', optionsTextKey: 'pdsj', optionsEmptyLabel: '— Chọn phiếu kiểm kê —', optionsAutoSelectFirst: true, optionsDependsOn: 'warehouseId' }, { name: 'keyWord', label: 'Từ khóa vật tư', placeholder: 'Tên vật tư/Phiên âm' }, { name: 'autoCarryDown', label: 'Tự động kết chuyển', type: 'checkbox', defaultValue: '1', uncheckedValue: '0', excludeFromSearch: true }],
        toolbarActions: [{ label: 'Bắt đầu kiểm kê', action: 'StartInventory', paramsFromSearchOptional: { warehouseId: 'warehouseId' }, confirm: 'Bắt đầu đợt kiểm kê mới?', refreshSearchSelect: { field: 'pdId', ackKey: 'inventory', ackValueKey: 'pdId', ackTextKey: 'pdsj' } }],
        rowActions: [
          { label: 'Hủy kiểm kê', action: 'CancelInventory', paramsFromSearch: { pdId: 'pdId' }, paramsFromSearchOptional: { warehouseId: 'warehouseId' }, numberParams: ['pdId'], confirm: 'Hủy phiếu kiểm kê này?', refreshSearchSelect: { field: 'pdId' } },
          { label: 'Kết thúc kiểm kê', action: 'EndInventory', paramsFromSearch: { pdId: 'pdId', autoCarryDown: 'autoCarryDown' }, paramsFromSearchOptional: { warehouseId: 'warehouseId' }, numberParams: ['pdId'], confirm: 'Kết thúc kiểm kê?', confirmFromSearch: { field: 'autoCarryDown', value: '1', message: 'Xác nhận tự động tạo kết chuyển?' }, refreshSearchSelect: { field: 'pdId' } },
        ],
      }} />
    </Shell>
  );
}
