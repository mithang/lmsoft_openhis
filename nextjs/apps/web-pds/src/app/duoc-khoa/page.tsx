import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/**
 * /duoc-khoa — Dược khoa / Kho thuốc khoa (dot-162).
 * Gốc .NET: PharmacyDrugStorageController — tồn tổng theo kho
 * (SelectStockTotal) + tồn chi tiết theo lô (SelectStockDetail) thật qua
 * PDS.API parity, thay panel chặn cũ.
 * dot-1603: panel SelectStockTotal bỏ filter yfbmCode chết (API không
 * truyền req.yfbmCode, service lấy Constants.CurrentYfbm của phiên —
 * cùng lớp kiem-ke dot-1588); panel chi tiết theo lô vẫn chọn kho vì
 * SelectStockDetail nhận yfbmCode thật.
 */
export default async function PharmacyDrugStoragePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dược khoa / Kho thuốc khoa</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tồn kho thuốc tại kho/khoa thật từ API gốc (bọc PharmacyDrugStorage gốc): tổng tồn theo thuốc
        và chi tiết theo lô/hạn dùng. Kiểm kê tại 
        <Link prefetch={false} href="/kiem-ke" className="font-semibold text-teal-700 underline">Kiểm kê kho</Link>, lĩnh
        thuốc tại <Link prefetch={false} href="/linh-thuoc" className="font-semibold text-teal-700 underline">Lĩnh thuốc</Link>,
        tra tồn toàn viện tại 
        <Link prefetch={false} href="/ton-kho" className="font-semibold text-teal-700 underline">Tồn kho thuốc</Link>.
      </p>
      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectStockTotal', paged: true,
        listParams: { sidx: 'ypCode', sord: 'asc' },
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'deptName', header: 'Kho / bộ phận' },
          { key: 'Kcslstr', header: 'Tồn', align: 'right' }, { key: 'ycmc', header: 'Nhà sản xuất' },
        ],
        rowKey: 'ypCode',
        searchPlaceholder: 'Mã/tên thuốc', searchParam: 'inputCode',
        emptyTitle: 'Chưa có tồn kho ở kho hiện tại',
        note: 'Tổng tồn tại kho hiện tại của phiên đăng nhập (gốc StockQuery lấy kho hiện tại phía máy chủ, không chọn kho ở panel này).',
      }} />
      <StockActionPanel config={{ title: 'Tồn chi tiết theo lô', endpoint: '/api/PharmacyDrugStorage/SelectStockDetail',
        note: 'Nhập mã thuốc để xem tồn từng lô/hạn dùng/vị trí kho của kho đã chọn (gốc).',
        fields: [
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true },
        ],
        resultColumns: [
          { key: 'deptName', header: 'Tên khoa' }, { key: 'kcslstr', header: 'Số lượng tồn kho', align: 'right' },
          { key: 'djslstr', header: 'Số lượng đóng băng', align: 'right' },
          { key: 'jj', header: 'Giá nhập', align: 'right' }, { key: 'pfj', header: 'Giá bán buôn', align: 'right' },
          { key: 'lsj', header: 'Giá bán lẻ', align: 'right' }, { key: 'ljze', header: 'Tổng giá lẻ', align: 'right' },
          { key: 'pjze', header: 'Tổng giá buôn', align: 'right' },
          { key: 'ph', header: 'Số lô', align: 'center' }, { key: 'pc', header: 'Lô', align: 'center' }, { key: 'yxq', header: 'Hạn sử dụng', align: 'center' },
          { key: 'kzbz', header: 'Cờ kiểm soát', align: 'center' },
        ],
        resultEmptyText: 'Thuốc chưa có tồn chi tiết theo lô ở kho đã chọn.' }} />
    </Shell>
  );
}
