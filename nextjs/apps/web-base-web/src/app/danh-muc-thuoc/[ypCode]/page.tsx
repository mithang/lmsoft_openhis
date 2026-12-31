import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { DetailGroups, fmtDetail } from '@/components/DetailGroups';
import { getMedicineByCode, resolveManageOrganizeId } from '@/lib/manage-api';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../../du-lieu-co-ban/PremiumCatalogHero';
import { PremiumGuideStrip } from '../PremiumGuideStrip';
import { flagLabel, jzlxLabel, zfxzLabel } from '@/lib/code-labels';
import { lookupLabel } from '@/lib/code-lookups';
import {
  fetchChargeCategoryNameMap,
  fetchFormulationNameMap,
  fetchMedicineClassificationNameMap,
  fetchMedicineUsageNameMap,
} from '@/lib/code-lookups-server';

export const metadata: Metadata = {
  title: 'Chi tiết thuốc | Base Web',
};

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
  // dot-3348: params Next đã giải mã 1 lần, không decode lần 2 (mã chứa '%' -> URIError 500).
  const code = ypCode.trim();
  if (!code) notFound();
  const row = await getMedicineByCode(code, resolveManageOrganizeId(operator));
  if (!row) notFound();

  // dot-1506: jx/dlCode/yfCode/ypflCode là mã của selector gốc
  // (SysMedicineAdd) — tra tên fail-soft qua action allowlist, không
  // tra được (kể cả mục zt='0') giữ mã thô; ypcd không nguồn tên giữ
  // nhãn "(mã)". Chỉ gọi lookup khi mã có mặt.
  const empty = new Map<string, string>();
  const [jxNames, dlNames, yfNames, ypflNames] = await Promise.all([
    row.jx?.trim() ? fetchFormulationNameMap(operator) : empty,
    row.dlCode?.trim() ? fetchChargeCategoryNameMap(operator, row.OrganizeId) : empty,
    row.yfCode?.trim() ? fetchMedicineUsageNameMap(operator) : empty,
    row.ypflCode?.trim() ? fetchMedicineClassificationNameMap(operator) : empty,
  ]);

  const jl = [fmtDetail(row.jl), fmtDetail(row.jldw)].filter((p) => p !== '—').join(' ') || '—';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Danh mục thuốc"
        title={
          <>
            {fmtDetail(row.ypmc)} ({fmtDetail(row.ypCode)})
          </>
        }
        titleTestId="medicine-detail-title"
        intro="Chi tiết thuốc thật từ hệ thống gốc (cổng 8016) — phần ghi ở trang danh sách."
        backHref="/danh-muc-thuoc"
        backLabel="Về danh mục thuốc"
      />
      <PremiumCatalogCard label="Chi tiết thuốc">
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
              { label: 'Dạng bào chế', value: lookupLabel(row.jx, jxNames) },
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
              { label: 'Nhóm thuốc', value: lookupLabel(row.dlCode, dlNames) },
              { label: 'Đường dùng', value: lookupLabel(row.yfCode, yfNames) },
              { label: 'Phân loại thuốc', value: lookupLabel(row.ypflCode, ypflNames) },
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
        <div className="mt-5">
          <PremiumGuideStrip
          steps={[
            'Kiểm tra mã thuốc, dạng bào chế, hàm lượng và giá trước khi dùng.',
            'Trường hiện dấu gạch ngang là dữ liệu gốc chưa có, không phải lỗi tải.',
            'Muốn sửa thuốc, quay về danh sách rồi dùng mục quản trị.',
          ]}
          emptyHint="Nếu mã thuốc không tồn tại, hệ thống báo không tìm thấy trang. Hãy kiểm tra lại mã trên đường dẫn hoặc quay về danh mục thuốc để tìm theo tên."
          />
        </div>
      </PremiumCatalogCard>
    </Shell>
  );
}
