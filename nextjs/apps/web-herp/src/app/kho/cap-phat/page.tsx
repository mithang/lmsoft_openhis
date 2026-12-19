import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import {
  APPLY_BILL_COLUMNS, APPLY_BILL_DETAIL_COLUMNS, APPLY_OUT_STOCK_PROCESSES,
  APPLY_OUT_STOCK_PROCESS_OPTIONS, APPLY_SLBM_OPTIONS_ACTION_BY_TYPE,
  APPLY_TYPE_OPTIONS, herpApplyOutStockSearchDates,
} from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/** kho/cap-phat — Cấp phát cho khoa (dot-146 dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1672 đúng ApplyOutStock.cshtml gốc (trang duy nhất gọi
  // ApplyBillInfoQueryV2): applyProcesses cố định
  // AuditApproved,Distributing,PartialCompletion (2,4,5) — trước
  // '1,2,3,4,5' hiện cả Chờ xử lý/Không duyệt; startTime hôm nay
  // -1 tháng, endTime hôm nay+1 giờ (ô date + BFF cuối ngày) —
  // trước fixed 2020..2030 với ô ngày trống; ddl Trạng thái lĩnh
  // chỉ 2,4,5 + Tất cả, ddl Loại phiếu EnumApplyType + Tất cả,
  // '' gốc đổi thành 0 (fixedParams 0, ô rỗng không ghi đè).
  // dot-1686: selector Khoa lĩnh slbm đúng gốc — applyType '1'
  // nạp cây khoa (BFF WarehouseDeptTree = GetDeptmentSelecotrTree),
  // '2' nạp cây kho (WarehouseTypeTree = GetPatientTreeSelectJson
  // kho Enable), '' Tất cả chỉ còn Tất cả; backend ApplyBillQueryV2
  // lọc rkbmId == slbm. Đổi loại phiếu reset slbm như gốc.
  const { oneMonthAgo, today } = herpApplyOutStockSearchDates();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Cấp phát cho khoa', description: 'Xin lĩnh + kho cấp phát — đúng bản gốc.',
        action: 'ApplyBillQueryV2',
        fixedParams: { applyProcesses: APPLY_OUT_STOCK_PROCESSES, applyType: '0', applyProcess: '0' },
        columns: APPLY_BILL_COLUMNS, detailColumns: APPLY_BILL_DETAIL_COLUMNS,
        searchFields: [
          { name: 'pdh', label: 'Số phiếu lĩnh', placeholder: 'Vui lòng nhập Số phiếu lĩnh' },
          { name: 'applyProcess', label: 'Trạng thái lĩnh', type: 'select', optionsEmptyLabel: 'Tất cả', options: APPLY_OUT_STOCK_PROCESS_OPTIONS },
          { name: 'applyType', label: 'Loại phiếu', type: 'select', optionsEmptyLabel: 'Tất cả', options: APPLY_TYPE_OPTIONS },
          { name: 'slbm', label: 'Khoa lĩnh', type: 'select', optionsEmptyLabel: 'Tất cả', optionsDependsOn: 'applyType', optionsActionByParentValue: APPLY_SLBM_OPTIONS_ACTION_BY_TYPE, optionsValueKey: 'id', optionsTextKey: 'text' },
          { name: 'kssj', label: 'Ngày đăng ký', type: 'date', defaultValue: oneMonthAgo },
          { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today },
        ],
        detailAction: 'ApplyBillDetailBySldh', detailParam: 'sldId', idField: 'sldh',
        toolbarActions: [{ label: 'Sinh số phiếu lĩnh', action: 'NewKsSldh' }],
      }} />
    </Shell>
  );
}
