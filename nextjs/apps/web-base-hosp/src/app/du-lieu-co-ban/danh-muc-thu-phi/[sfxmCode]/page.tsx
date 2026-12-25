import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ChargeItemDetail } from '@/components/ChargeItemDetail';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chi tiết hạng mục thu phí | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode] — Chi tiết hạng mục thu phí (dot-81 #81).
 * Thông tin 1 hạng mục tra theo mã (sfxmCode) qua BFF /api/danh-muc/thu-phi/[sfxmCode] ←
 * WebAPI.Manage 8016 `GetChargeItemPage` (queryParams.keyword = mã). Chỉ đọc. Tên hạng mục
 * hiển thị đúng dữ liệu gốc (chưa dịch).
 */
export default async function Page({ params }: { params: Promise<{ sfxmCode: string }> }) {
  const operator = await requireOperator();
  const { sfxmCode } = await params;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết hạng mục thu phí</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông tin hạng mục thu phí theo mã {decodeURIComponent(sfxmCode)}. Dữ liệu thật từ
        hệ thống gốc, chỉ đọc.
      </p>
      <div className="mt-4">
        <ChargeItemDetail sfxmCode={decodeURIComponent(sfxmCode)} />
      </div>
    </Shell>
  );
}
