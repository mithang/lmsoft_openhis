import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { DetailGroups, fmtDetail } from '@/components/DetailGroups';
import { DEMO_ORGANIZE_ID, getChargeItemByCode } from '@/lib/manage-api';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-thu-phi/[sfxmCode] — Chi tiết 1 hạng mục thu phí (dot-62 #81).
 * Lookup `GetChargeItemPage` với `code=sfxmCode` (probe ep5b chứng minh `code`
 * khớp `sfxmCode`), lấy dòng khớp đúng mã; 404 thật nếu không có.
 * Chỉ hiện field nào API trả; field null hiện "—", không bịa.
 */
export default async function ChargeItemDetailPage({
  params,
}: {
  params: Promise<{ sfxmCode: string }>;
}) {
  const operator = await requireOperator();
  const { sfxmCode } = await params;
  const code = decodeURIComponent(sfxmCode);
  const row = await getChargeItemByCode(code, operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
  if (!row) notFound();

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <Link prefetch={false} href="/danh-muc-thu-phi" className="text-sm font-medium text-teal-700 underline hover:text-teal-900">
        ← Về danh mục thu phí
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900" data-testid="charge-item-detail-title">
        {fmtDetail(row.sfxmmc)} ({fmtDetail(row.sfxmCode)})
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Chi tiết hạng mục thu phí thật từ WebAPI.Manage (cổng 8016) — phần ghi ở trang danh sách.
      </p>
      <DetailGroups
        groups={[
          {
            title: 'Nhận dạng',
            rows: [
              { label: 'Mã hạng mục (sfxmCode)', value: fmtDetail(row.sfxmCode) },
              { label: 'Tên hạng mục (sfxmmc)', value: fmtDetail(row.sfxmmc) },
              { label: 'Mã phiên âm (py)', value: fmtDetail(row.py) },
              { label: 'Mã nhóm thu phí (sfdlCode)', value: fmtDetail(row.sfdlCode) },
              { label: 'Loại hạng mục (dllx)', value: fmtDetail(row.dllx) },
              { label: 'Mã phân loại (flCode)', value: fmtDetail(row.flCode) },
            ],
          },
          {
            title: 'Giá / BHYT',
            rows: [
              { label: 'Đơn giá (dj)', value: fmtDetail(row.dj) },
              { label: 'Đơn vị (dw)', value: fmtDetail(row.dw) },
              { label: 'Tỷ lệ tự trả (zfbl)', value: fmtDetail(row.zfbl) },
              { label: 'Tính chất tự trả (zfxz)', value: fmtDetail(row.zfxz) },
              { label: 'Mã BHYT (ybdm)', value: fmtDetail(row.ybdm) },
              { label: 'Mã BHYT quốc gia (gjybdm)', value: fmtDetail(row.gjybdm) },
              { label: 'Tên BHYT quốc gia (gjybmc)', value: fmtDetail(row.gjybmc) },
              { label: 'Cờ BHYT (ybbz)', value: fmtDetail(row.ybbz) },
              { label: 'Mã BHYT nông thôn (xnhybdm)', value: fmtDetail(row.xnhybdm) },
            ],
          },
          {
            title: 'Phạm vi / thực hiện',
            rows: [
              { label: 'Ngoại trú / nội trú (mzzybz)', value: fmtDetail(row.mzzybz) },
              { label: 'Cờ phẫu thuật (ssbz)', value: fmtDetail(row.ssbz) },
              { label: 'Cờ đặc biệt (tsbz)', value: fmtDetail(row.tsbz) },
              { label: 'Cờ thu phí (sfbz)', value: fmtDetail(row.sfbz) },
              { label: 'Khoa thực hiện (zxks)', value: fmtDetail(row.zxks) },
              { label: 'Quy cách (gg)', value: fmtDetail(row.gg) },
              { label: 'Nhà sản xuất (sccj)', value: fmtDetail(row.sccj) },
              { label: 'Số đăng ký (pzwh)', value: fmtDetail(row.pzwh) },
              { label: 'Ghi chú (bz)', value: fmtDetail(row.bz) },
            ],
          },
        ]}
      />
    </Shell>
  );
}
