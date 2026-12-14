import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/chi-tiet-phi — Chi tiết phí (dot-118 #129: giữ chặn trung thực).
 * Dữ liệu gốc: DB MRMS nội bộ (MrFeeItem — getFeeTree /
 * GetPagintionListById / GetPagintionItem / Save, MrFeeRelDmnService /
 * MrFeeRepo — chỉ MRMS Web 5232 đọc/ghi được, ROUTE-INVENTORY.md
 * mục 84–91 BLOCKED-NO-API). Không có endpoint chi tiết phí nào đã
 * chứng minh ở các API đang nghe nên KHÔNG bịa trang chi tiết; danh
 * mục phí/giá dịch vụ HIS thật xem ở /danh-muc/phi.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết phí</h1>
      <p className="mt-1 text-sm text-slate-600">Chi tiết phí theo loại phí (MrFeeItem — getFeeTree / GetPagintionListById / GetPagintionItem / Save).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chi tiết phí chưa kết nối được"
        endpoint="DB MRMS nội bộ (MrFeeRelDmnService / MrFeeRepo — chỉ MRMS Web 5232 đọc/ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint chi tiết phí vào MRMS.API 5332."
      />
      <p className="mt-4 text-sm text-slate-600">
        Trong lúc chờ, danh mục phí / giá dịch vụ HIS thật (chỉ đọc) xem tại{' '}
        <Link href="/danh-muc/phi" className="font-medium text-teal-800 underline hover:text-teal-900">
          Danh mục phí
        </Link>
        . Lưu ý: đó là danh mục phí HIS, không phải chi tiết phí trang đầu bệnh án (MrFeeItem).
      </p>
    </Shell>
  );
}
