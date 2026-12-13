import { Shell } from '@/components/Shell';
import { ChargeItemDetail } from '@/components/ChargeItemDetail';
import { requireOperator } from '@/lib/require-operator';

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
        WebAPI.Manage 8016 qua BFF, chỉ đọc.
      </p>
      <div className="mt-4">
        <ChargeItemDetail sfxmCode={decodeURIComponent(sfxmCode)} />
      </div>
    </Shell>
  );
}
