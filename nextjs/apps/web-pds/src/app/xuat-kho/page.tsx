import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /xuat-kho — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật).
 * dot-1603: panel danh sách trước đây chỉ gửi rkbm (kho nhận, lại
 * defaultFirstOption) mà thiếu yfbmCode kho hiện tại — API
 * GetDirectDeliveryDrugsList(p, req.yfbmCode, req.rkbm) + SQL
 * direct_delivery_batch_search WHERE kcxx.yfbmCode=@yfbmCode nên
 * yfbmCode null khiến danh sách trống luôn. Gốc DirectDeliveryBatch:
 * kho hiện tại = CurrentYfbm phiên, nhà thuốc đích lybm bắt buộc chọn
 * (btn_search chặn khi trống) rồi postData {rkbm}. Nay yfbmCode
 * defaultFirstOption như kho hiện tại, rkbm không mặc định (phải chọn
 * đích). Cột kcsl/pc cũ trống luôn vì SQL tổng hợp theo thuốc không
 * select kcsl/pc (chỉ ypdm/ypmc/dlmc/gg/ycmc/slStr/lsj/lsze/dw/
 * lsjdjdw) — thay bằng gg/ycmc/slStr/lsjdjdw/lsze như lưới gốc.
 * dot-1622: rkbm đích trước đây dùng YFBM_OPTIONS (kho user được gán,
 * gồm cả kho hiện tại) trong khi gốc GetTargetDept chỉ nạp nhà thuốc
 * CẤP DƯỚI kho hiện tại qua GetTheLowerYfbmCodeList(keyword,
 * CurrentYfbm) — SQL xt_yp_fypz ykCode=@yfbmCode, keyword phải gửi ''
 * (null -> LIKE '%'+null+'%' = null, rỗng luôn). Nay filter + field
 * rkbm nạp lower-list phụ thuộc yfbmCode đã chọn. fyfs panel dưới
 * trước đây nhập tay mã, gốc bindSelect GetCrkfs?crkbz=1
 * (crkfsCode/crkfsmc) — nay select đúng endpoint đó. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xuất kho trực tiếp</h1>
      <p className="mt-1 text-sm text-slate-600">Xuất kho thật qua bản gốc + bản gốc; danh sách thuốc chờ xuất trực tiếp theo kho nhận.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStorage/GetDirectDeliveryDrugsList', paged: true,
        columns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'ycmc', header: 'Nhà sản xuất' },
          { key: 'slStr', header: 'Số lượng', align: 'right' },
          { key: 'lsjdjdw', header: 'Đơn giá lẻ', align: 'right' },
          { key: 'lsze', header: 'Tổng tiền bán lẻ', align: 'right' },
        ],
        rowKey: 'ypdm', filters: [
          { name: 'yfbmCode', label: 'Kho hiện tại', ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'rkbm', label: 'Nhà thuốc đích', optionsEndpoint: '/api/DrugStorage/GetTheLowerYfbmCodeList', optionsParams: { keyword: '' }, optionsParamsFromFilter: { yfbmCode: 'yfbmCode' }, idField: 'yfbmCode', textField: 'yfbmmc', emptyOptionsLabel: 'Chưa có nhà thuốc cấp dưới kho hiện tại' },
        ],
        // dot-1612: gốc DirectDeliveryBatch chỉ chọn kho đích, API
        // GetDirectDeliveryDrugsList không đọc keyword -> ẩn ô tìm chết
        // (dot-1603 mới ghi placeholder "Không lọc theo từ khóa").
        hideSearch: true,
        emptyTitle: 'Chưa có thuốc chờ xuất trực tiếp',
        note: 'Chọn nhà thuốc đích để xem thuốc xuất trực tiếp từ kho hiện tại (gốc DirectDeliveryBatch bắt buộc chọn đích trước khi tra).',
      }} />
      <StockActionPanel config={{ title: 'Tạo phiếu xuất kho', endpoint: '/api/DrugStorage/SaveOutStorageInfo',
        confirmText: 'Ghi phiếu xuất kho và trừ tồn kho?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'crkdj', label: 'Thông tin đầu phiếu', type: 'json', required: true, placeholder: '{"Pdh":"...","Ckbm":"...","Crkfsdm":"...","gysCode":"..."}' },
          { name: 'crkdjmx', label: 'Chi tiết thuốc', type: 'json', required: true, placeholder: '[{"Ypdm":"...","Sl":1,"Ph":"...","Fph":"...","pc":"...","yxq":"2030-01-01","Rkzhyz":1,"Ckzhyz":1,"Zje":0}]' },
        ] }} />
      <StockActionPanel config={{ title: 'Xuất trực tiếp hàng loạt', endpoint: '/api/DrugStorage/DirectDeliveryBatchSubmit',
        confirmText: 'Xuất trực tiếp các thuốc đã chọn?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'rkbm', label: 'Nhà thuốc đích', type: 'select', required: true, optionsEndpoint: '/api/DrugStorage/GetTheLowerYfbmCodeList', optionsParams: { keyword: '' }, optionsParamsFromField: { yfbmCode: 'yfbmCode' }, idField: 'yfbmCode', textField: 'yfbmmc', emptyOptionsLabel: 'Chưa có nhà thuốc cấp dưới kho hiện tại' },
          { name: 'ypCodes', label: 'Mã thuốc (cách nhau dấu phẩy)', required: true },
          { name: 'djh', label: 'Số chứng từ', required: true },
          { name: 'fyfs', label: 'Cách phát thuốc', type: 'select', required: true, optionsEndpoint: '/api/DrugStorage/GetCrkfs', optionsParams: { crkbz: '1' }, idField: 'crkfsCode', textField: 'crkfsmc', emptyOptionsLabel: 'Chưa có phương thức phát' },
        ] }} />
      <StockActionPanel config={{ title: 'Xuất trực tiếp theo chứng từ', endpoint: '/api/OutOrInStored/SubmitDeliveryDirect',
        confirmText: 'Ghi xuất trực tiếp theo chứng từ này?',
        fields: [ { name: 'yfbmCode', label: 'Kho hiện tại', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'djInfoDTO', label: 'Thông tin chứng từ', type: 'json', required: true, placeholder: '{"djh":"...","djlx":2,"fyfs":"...","rkbm":"...","ckbm":"...","mx":[{"ypdm":"...","sl":1,"ph":"...","pc":"...","ckzhyz":1,"rkzhyz":1}]}' },
        ] }} />
    </Shell>
  );
}
