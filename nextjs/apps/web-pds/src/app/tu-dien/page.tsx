import { Shell } from '@/components/Shell';
import { SysDictionary } from '@/components/SysDictionary';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-dien — Từ điển dùng chung (dot-121 #133, lấp stub DictionariesController
 * DB PDS nội bộ). Bảng loại/mục chỉ-đọc qua BFF /api/tu-dien ← BaseAPI
 * `POST api/system/GetItemDetailsList` (app-token His.NextJS, probe-gate
 * 2026-12-14: 72 loại / 388 mục, OrganizeType 7, XT_YP_TSSX 5, DoctorTitle 9).
 * Giới hạn trung thực: tên loại là mã hệ thống (OrganizeType, XT_YP_TSSX…)
 * hiển thị nguyên văn — mẫu Base Web sys-items không có nhãn Việt nên không
 * tự dịch; tên mục hiển thị đúng như hệ thống gốc trả về. Chỉ đọc; thêm/sửa
 * mục từ điển là ghi, chờ quyết #1 — không nút giả.
 */
export default async function DictionariesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển dùng chung</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển dùng chung phục vụ các form nghiệp vụ: tra cứu theo loại từ điển (mã hệ thống hiển thị
        nguyên văn, ví dụ XT_YP_TSSX) rồi xem các mục con gồm tên, mã và trạng thái. Dữ liệu thật từ
        BaseAPI qua BFF, chỉ đọc — thêm/sửa mục từ điển chưa mở.
      </p>
      <SysDictionary />
    </Shell>
  );
}
