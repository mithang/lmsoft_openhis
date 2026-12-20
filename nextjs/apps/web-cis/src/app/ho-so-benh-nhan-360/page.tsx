import { Shell } from '@/components/Shell';
import {
  hasConflictingQueryValue,
  unambiguousQueryValue,
} from '@/lib/text-normalize'; // dot-1696: param lặp mâu thuẫn không tự tra; dot-1732: cảnh báo thay bỏ im lặng
import { DuplicateParamWarning } from '@/components/DuplicateParamWarning';
import { PatientRecord360Search } from '@/components/PatientRecord360Search';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ho-so-benh-nhan-360 — Hồ sơ bệnh nhân 360° (dot-108 #116).
 * 1 trang gộp 4 tab dữ liệu thật (lượt khám E4 / nội trú E5 / y lệnh #96 /
 * nhóm DRG #90) + tab Xét nghiệm chỉ link sang trang tra cứu LIS/PACS đã
 * có (dot-72). Chỉ đọc; không nút sửa/kê đơn/xuất viện (chờ quyết #1).
 * Bấm 1 dòng trong tab → trang chi tiết đã có của tab đó (link-out kèm mã
 * tra cứu). Trang này không viết lại trang chi tiết nào.
 */
export default async function PatientRecord360Page({
  searchParams,
}: {
  searchParams: Promise<{ zyh?: string | string[]; xm?: string | string[] }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hồ sơ bệnh nhân 360°</h1>
      <p className="mt-1 text-sm text-slate-600">
        Một trang duy nhất cho một bệnh nhân: lượt khám ngoại trú, thông tin nội trú, y lệnh đang chạy và nhóm DRG —
        thay vì mở 4 trang rời rạc. Dữ liệu thật qua máy chủ, chỉ đọc; mỗi mục hiện đúng trạng thái của nó.
      </p>
      <div className="mt-4">
        <DuplicateParamWarning
          labels={[
            ...(hasConflictingQueryValue(sp.zyh) ? ['số nhập viện'] : []),
            ...(hasConflictingQueryValue(sp.xm) ? ['họ tên'] : []),
          ]}
        />
        <PatientRecord360Search initialZyh={unambiguousQueryValue(sp.zyh)} initialXm={unambiguousQueryValue(sp.xm)} />
      </div>
    </Shell>
  );
}
