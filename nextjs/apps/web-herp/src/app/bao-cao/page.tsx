import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao — Hub báo cáo (dot-162).
 * 13 báo cáo SSRS (.rdl) gốc vẫn HARD-BAN (không bản .NET Core) — giữ
 * panel chặn. Số liệu báo cáo thật đã có ở 4 trang parity dưới đây
 * (đúng controller gốc tương ứng), hub chỉ link tới, không bịa số.
 */
const REPORT_PAGES = [
  { href: '/kho/thong-ke', name: 'Thống kê nhập–xuất–tồn (PSI)', desc: 'PSIStatistics gốc — thống kê nhập/xuất/tồn theo kho/kỳ, dữ liệu thật qua Herp.API.' },
  { href: '/lai-lo', name: 'Lãi / lỗ kho', desc: 'ProfitAndLoss gốc — nguyên nhân lãi/lỗ, truy vấn và nộp lãi/lỗ, dữ liệu thật.' },
  { href: '/kho/ton-kho', name: 'Tồn kho (WarehouseStorageQuery)', desc: 'StorageController.GetWarehouseStorage gốc — tồn theo kho/lô/hạn dùng, dữ liệu thật.' },
  { href: '/kho/kiem-ke', name: 'Kiểm kê kho (StockInventory)', desc: 'StockInventory gốc — đợt kiểm kê và tồn kiểm kê thật.' },
];

export default async function BaoCaoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo</h1>
      <p className="mt-1 text-sm text-slate-600">
        Báo cáo vật tư – kho của bản gốc chạy bằng SSRS (.rdl) và không có bản .NET Core. Số liệu thật
        tương ứng đã có ở các trang dưới đây — chọn trang để xem báo cáo dữ liệu thật.
      </p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {REPORT_PAGES.map((r) => (
          <li key={r.href} className="rounded-md border border-slate-200 bg-white p-4">
            <Link prefetch={false} href={r.href} className="font-semibold text-teal-700 underline">
              {r.name}
            </Link>
            <p className="mt-1 text-sm text-slate-600">{r.desc}</p>
            <p className="mt-1 text-xs font-semibold text-teal-800">DỮ LIỆU THẬT</p>
          </li>
        ))}
      </ul>
      <BlockedPanel
        kind="HARD-BAN"
        title="Báo cáo SSRS (.rdl) chưa làm được ở bản gốc"
        endpoint="ReportController.Index / PrintReport — 13 báo cáo .rdl gốc, không có bản .NET Core"
        unlock="Không mở: cần làm lại báo cáo bằng công cụ báo cáo mới (hạng mục riêng, không giả dữ liệu). Số liệu thật xem ở 4 trang trên."
      />
    </Shell>
  );
}
