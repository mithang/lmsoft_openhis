import { Shell } from '@/components/Shell';
import { unambiguousQueryValue } from '@/lib/text-normalize'; // dot-1696: param lặp mâu thuẫn không tự tra
import { DoctorAdviceSearch } from '@/components/DoctorAdviceSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-sach-noi-tru/y-lenh — Y lệnh nội trú (dot-101 #96).
 * Gốc .NET: InpatientListController.MedicalorderQuery (y lệnh nội trú) —
 * trang con của /danh-sach-noi-tru, theo đúng mẫu dot-76
 * (/danh-sach-noi-tru/thong-tin-co-ban). KHÔNG trùng /duyet-y-lenh
 * (OrderAudit — luồng duyệt/ghi, chờ quyết #1) hay /thuc-hien-y-lenh
 * (OrderExecution — luồng thực hiện/ghi): trang này chỉ XEM y lệnh qua
 * BFF /api/cis/y-lenh-noi-tru ← WebAPI.Manage 8016
 * `GetDoctorAdviceRecore` (zy_cqyz + zy_lsyz, CIS DB). Chỉ đọc; không
 * nút kê/sửa/dừng y lệnh.
 * Deep-link (dot-108): `?zyh=&yzlx=` từ trang Hồ sơ bệnh nhân 360° — có
 * zyh thì tự tra cứu ngay khi mở trang (đúng tab loại đã chọn).
 */
export default async function DoctorAdvicePage({
  searchParams,
}: {
  searchParams: Promise<{ zyh?: string | string[]; yzlx?: string | string[] }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  // dot-1597: yzlx đệm trim trước khớp tab (trước rơi mặc định cq).
  const yzlxRaw = (unambiguousQueryValue(sp.yzlx) ?? '').trim();
  const yzlx = (['cq', 'ls', 'dr', 'zx'] as const).includes(yzlxRaw as 'cq' | 'ls' | 'dr' | 'zx')
    ? (yzlxRaw as 'cq' | 'ls' | 'dr' | 'zx')
    : undefined;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Y lệnh nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu y lệnh nội trú của một bệnh nhân theo số nhập viện, tách theo loại y lệnh: Dài hạn / Tạm
        thời / Hôm nay / Đã thực hiện. Dữ liệu thật từ hệ thống gốc, chỉ đọc.
      </p>
      <div className="mt-4">
        <DoctorAdviceSearch initialZyh={unambiguousQueryValue(sp.zyh)} initialYzlx={yzlx} />
      </div>
    </Shell>
  );
}
