import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { DetailGroups, fmtDetail } from '@/components/DetailGroups';
import { DEMO_ORGANIZE_ID, getMedicineByCode } from '@/lib/manage-api';
import { requireOperator } from '@/lib/require-operator';
import { flagLabel, jzlxLabel, zfxzLabel } from '@/lib/code-labels';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-thuoc/[ypCode] — Chi tiết 1 thuốc (dot-62 #81).
 * Lookup `GetMedicineList` với `ypdm=ypCode` (probe ep2b → đúng 1 dòng);
 * 404 thật nếu không có thuốc nào khớp mã. Chỉ hiện field nào API trả;
 * field null hiện "—", không bịa.
 */
export default async function MedicineDetailPage({ params }: { params: Promise<{ ypCode: string }> }) {
  const operator = await requireOperator();
  const { ypCode } = await params;
  const code = decodeURIComponent(ypCode);
  const row = await getMedicineByCode(code, operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
  if (!row) notFound();

  const jl = [fmtDetail(row.jl), fmtDetail(row.jldw)].filter((p) => p !== '—').join(' ') || '—';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <Link prefetch={false} href="/danh-muc-thuoc" className="text-sm font-medium text-teal-700 underline hover:text-teal-900">
        ← Về danh mục thuốc
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900" data-testid="medicine-detail-title">
        {fmtDetail(row.ypmc)} ({fmtDetail(row.ypCode)})
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Chi tiết thuốc thật từ hệ thống gốc (cổng 8016) — phần ghi ở trang danh sách.
      </p>
      <DetailGroups
        groups={[
          {
            title: 'Nhận dạng',
            rows: [
              { label: 'Mã thuốc', value: fmtDetail(row.ypCode) },
              { label: 'Tên thuốc', value: fmtDetail(row.ypmc) },
              { label: 'Tên thương mại', value: fmtDetail(row.spm) },
              { label: 'Mã phiên âm', value: fmtDetail(row.py) },
              { label: 'Mã chuẩn thuốc', value: fmtDetail(row.ypbzdm) },
              { label: 'Số đăng ký', value: fmtDetail(row.pzwh) },
            ],
          },
          {
            title: 'Dạng / liều',
            rows: [
              { label: 'Dạng bào chế (mã)', value: fmtDetail(row.jx) },
              { label: 'Hàm lượng', value: jl },
              { label: 'Quy cách', value: fmtDetail(row.ypgg) },
              { label: 'Số lượng / đơn vị đóng gói', value: `${fmtDetail(row.bzs)} / ${fmtDetail(row.bzdw)}` },
              { label: 'Liều dùng', value: `${fmtDetail(row.cfl)} / ${fmtDetail(row.cfdw)}` },
              { label: 'Loại ghi sổ khu bệnh', value: jzlxLabel(row.jzlx) },
            ],
          },
          {
            title: 'Cung ứng',
            rows: [
              { label: 'Nhà sản xuất', value: fmtDetail(row.ycmc) },
              { label: 'Đơn vị cung ứng', value: fmtDetail(row.ghdw) },
              { label: 'Nhóm thuốc (mã)', value: fmtDetail(row.dlCode) },
              { label: 'Đường dùng (mã)', value: fmtDetail(row.yfCode) },
              { label: 'Phân loại thuốc (mã)', value: fmtDetail(row.ypflCode) },
              { label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) },
            ],
          },
          {
            title: 'Trạng thái / giá',
            rows: [
              { label: 'Trạng thái', value: fmtDetail(row.zt, 'zt') },
              { label: 'Cờ bán lẻ', value: flagLabel(row.lsbz, 'Không', 'Có') },
              { label: 'Cờ BHYT', value: flagLabel(row.ybbz, 'Không', 'Có') },
              { label: 'Mã BHYT', value: fmtDetail(row.ybdm) },
              { label: 'Giá bán lẻ', value: fmtDetail(row.lsj, 'lsj') },
              { label: 'Giá sỉ', value: fmtDetail(row.pfj, 'pfj') },
              { label: 'Tỷ lệ tự trả', value: fmtDetail(row.zfbl) },
              { label: 'Tính chất tự trả', value: zfxzLabel(row.zfxz) },
            ],
          },
        ]}
      />
    </Shell>
  );
}
