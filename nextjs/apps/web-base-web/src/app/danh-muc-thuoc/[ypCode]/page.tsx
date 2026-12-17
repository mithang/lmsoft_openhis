import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { DetailGroups, fmtDetail } from '@/components/DetailGroups';
import { DEMO_ORGANIZE_ID, getMedicineByCode } from '@/lib/manage-api';
import { requireOperator } from '@/lib/require-operator';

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
        Chi tiết thuốc thật từ WebAPI.Manage (cổng 8016) — phần ghi ở trang danh sách.
      </p>
      <DetailGroups
        groups={[
          {
            title: 'Nhận dạng',
            rows: [
              { label: 'Mã thuốc (ypCode)', value: fmtDetail(row.ypCode) },
              { label: 'Tên thuốc (ypmc)', value: fmtDetail(row.ypmc) },
              { label: 'Tên thương mại (spm)', value: fmtDetail(row.spm) },
              { label: 'Mã phiên âm (py)', value: fmtDetail(row.py) },
              { label: 'Mã chuẩn thuốc (ypbzdm)', value: fmtDetail(row.ypbzdm) },
              { label: 'Số đăng ký (pzwh)', value: fmtDetail(row.pzwh) },
            ],
          },
          {
            title: 'Dạng / liều',
            rows: [
              { label: 'Dạng bào chế (jx)', value: fmtDetail(row.jx) },
              { label: 'Hàm lượng (jl / jldw)', value: jl },
              { label: 'Quy cách (ypgg)', value: fmtDetail(row.ypgg) },
              { label: 'Số lượng / đơn vị đóng gói (bzs / bzdw)', value: `${fmtDetail(row.bzs)} / ${fmtDetail(row.bzdw)}` },
              { label: 'Liều dùng (cfl / cfdw)', value: `${fmtDetail(row.cfl)} / ${fmtDetail(row.cfdw)}` },
              { label: 'Loại kê đơn (jzlx)', value: fmtDetail(row.jzlx) },
            ],
          },
          {
            title: 'Cung ứng',
            rows: [
              { label: 'Nhà sản xuất (ycmc)', value: fmtDetail(row.ycmc) },
              { label: 'Đơn vị cung ứng (ghdw)', value: fmtDetail(row.ghdw) },
              { label: 'Nhóm thuốc (dlCode)', value: fmtDetail(row.dlCode) },
              { label: 'Đường dùng (yfCode)', value: fmtDetail(row.yfCode) },
              { label: 'Phân loại thuốc (ypflCode)', value: fmtDetail(row.ypflCode) },
              { label: 'Xuất xứ (ypcd)', value: fmtDetail(row.ypcd) },
            ],
          },
          {
            title: 'Trạng thái / giá',
            rows: [
              { label: 'Trạng thái (zt)', value: fmtDetail(row.zt) },
              { label: 'Cờ bán lẻ (lsbz)', value: fmtDetail(row.lsbz) },
              { label: 'Cờ BHYT (ybbz)', value: fmtDetail(row.ybbz) },
              { label: 'Mã BHYT (ybdm)', value: fmtDetail(row.ybdm) },
              { label: 'Giá bán lẻ (lsj)', value: fmtDetail(row.lsj) },
              { label: 'Giá sỉ (pfj)', value: fmtDetail(row.pfj) },
              { label: 'Tỷ lệ tự trả (zfbl)', value: fmtDetail(row.zfbl) },
              { label: 'Tính chất tự trả (zfxz)', value: fmtDetail(row.zfxz) },
            ],
          },
        ]}
      />
    </Shell>
  );
}
