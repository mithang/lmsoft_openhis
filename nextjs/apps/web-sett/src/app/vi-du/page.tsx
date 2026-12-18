import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /vi-du — Trang ví dụ (ExampleManage) — HARD-BAN.
 * Gốc .NET: 5 controller BarCode / Print / SendMail / SendMessages / Signet —
 * 0 action tự viết, chỉ có view Index.cshtml ví dụ của vendor (mã vạch, in ấn,
 * gửi mail/tin nhắn, con dấu). Không phải nghiệp vụ viện phí — không migrate.
 */
export default async function ViDuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ví dụ</h1>
      <p className="mt-1 text-sm text-slate-600">Mã vạch, in ấn, gửi mail, gửi tin nhắn, con dấu — trang ví dụ của nhà cung cấp trong Sett Web.</p>
      <p className="mt-3 text-sm text-slate-600">
        Phần mã vạch / in ấn có dữ liệu thật (mã vạch CODE128, danh mục mẫu báo cáo, nhật ký in hóa
        đơn) đã ở trang{' '}
        <Link prefetch={false} href="/bao-cao" className="font-semibold text-teal-700 underline">
          Báo cáo viện phí
        </Link>{' '}
        — trang ví dụ nhà cung cấp gốc này vẫn bị chặn cứng như cũ.
      </p>
      <BlockedPanel
        kind="HARD-BAN"
        title="Không hỗ trợ trong phiên bản này"
        endpoint="Sett Web — 5 bộ điều khiển, 0 thao tác tự viết, chỉ có trang ví dụ của nhà cung cấp"
        unlock="Không mở: trang ví dụ của nhà cung cấp, không phải nghiệp vụ viện phí."
      />
    </Shell>
  );
}
