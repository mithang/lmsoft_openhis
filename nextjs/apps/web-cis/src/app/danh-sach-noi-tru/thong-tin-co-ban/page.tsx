import { Shell } from '@/components/Shell';
import {
  hasConflictingQueryValue,
  unambiguousQueryValue,
} from '@/lib/text-normalize'; // dot-1696: param lặp mâu thuẫn không tự tra; dot-1732: cảnh báo thay bỏ im lặng
import { DuplicateParamWarning } from '@/components/DuplicateParamWarning';
import { InpatientInfoSearch } from '@/components/InpatientInfoSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-sach-noi-tru/thong-tin-co-ban — Thông tin cơ bản nội trú (dot-76 E5).
 * Tra cứu 1 bệnh nhân nội trú theo số nhập viện (zyh) + họ tên (xm) — cả 2
 * đều bắt buộc, khớp chính xác — qua BFF /api/cis/inpatient-info
 * ← CIS.API 5334 `InpatientBaseInfo` (token GUID tài khoản dịch vụ).
 * Chỉ đọc; không nút cập nhật bệnh nhân.
 * Deep-link (dot-108): `?zyh=&xm=` từ trang Hồ sơ bệnh nhân 360° — có đủ
 * 2 tham số thì tự tra cứu ngay khi mở trang.
 */
export default async function ThongTinCoBanPage({
  searchParams,
}: {
  searchParams: Promise<{ zyh?: string | string[]; xm?: string | string[] }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin cơ bản nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu thông tin cơ bản của một bệnh nhân nội trú theo số nhập viện và họ tên. Dữ liệu thật từ
        API gốc 5334 qua máy chủ, chỉ đọc. Số CCCD không hiển thị.
      </p>
      <div className="mt-4">
        <DuplicateParamWarning
          labels={[
            ...(hasConflictingQueryValue(sp.zyh) ? ['số nhập viện'] : []),
            ...(hasConflictingQueryValue(sp.xm) ? ['họ tên'] : []),
          ]}
        />
        <InpatientInfoSearch initialZyh={unambiguousQueryValue(sp.zyh)} initialXm={unambiguousQueryValue(sp.xm)} />
      </div>
    </Shell>
  );
}
