import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /dieu-duong — Hồ sơ điều dưỡng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function NursingPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-nursing');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hồ sơ điều dưỡng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Hồ sơ điều dưỡng nội trú (NursingRecord): phiếu theo dõi, phiếu sau mổ, vào/ra — theo dõi sinh hiệu (Srl/Scl: lượng vào/ra), chăm sóc điều dưỡng theo ca.
      </p>
      <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50 p-4">
        <p className="text-sm font-medium text-slate-900">Tra cứu cách dùng thuốc (từ điển danh mục)</p>
        <p className="mt-1 text-sm text-slate-600">
          Đang ghi chép cho thuốc mà cần xem cách dùng + dạng bào chế đi kèm? Tra cứu ngay 43 cách dùng thuốc
          thật — bấm “Chép mã” để chép mã yfCode rồi dán vào ô nhập trên phiếu điều trị.
        </p>
        <Link
          href="/tra-cuu-cach-dung-thuoc"
          className="mt-2 inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Mở tra cứu cách dùng thuốc
        </Link>
      </div>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của GetPatWard / GetGridJson (zyh, bq). Bấm “Tìm hồ sơ điều dưỡng” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'bq', label: 'Khoa (bq)', placeholder: 'Mã khoa điều trị' }]}
        submitLabel='Tìm hồ sơ điều dưỡng'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
