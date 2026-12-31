import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { DetailGroups, fmtDetail } from '@/components/DetailGroups';
import { getChargeItemByCode, resolveManageOrganizeId } from '@/lib/manage-api';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../../du-lieu-co-ban/PremiumCatalogHero';
import { PremiumGuideStrip } from '../../danh-muc-thuoc/PremiumGuideStrip';
import { flagLabel, zfxzLabel } from '@/lib/code-labels';
import { lookupLabel } from '@/lib/code-lookups';
import {
  fetchChargeCategoryNameMap,
  fetchDepartmentNameMap,
  fetchItemsDataNameMap,
} from '@/lib/code-lookups-server';

export const metadata: Metadata = {
  title: 'Chi tiết hạng mục thu phí | Base Web',
};

export const dynamic = 'force-dynamic';

/** Phạm vi ngoại/nội trú: 0 chung / 1 ngoại trú / 2 nội trú; mã khác giữ mã. */
function mzzybzLabel(v: unknown): string {
  // dot-2050: mã object/bool/không hữu hạn/trắng -> '—' thay
  // 'Mã [object Object]'; mã chuỗi/số hữu hạn lạ giữ 'Mã <mã>'.
  if (typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) return '—';
  const code = String(v).trim();
  if (code === '') return '—';
  const labels: Record<string, string> = { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú' };
  return labels[code] ?? `Mã ${code}`;
}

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
  // dot-3348: params Next đã giải mã 1 lần, không decode lần 2 (mã chứa '%' -> URIError 500).
  const code = sfxmCode.trim();
  if (!code) notFound();
  const row = await getChargeItemByCode(code, resolveManageOrganizeId(operator));
  if (!row) notFound();
  // dot-1433: zxks là Code khoa (form gốc bindSelect Department/
  // GetTreeSelectJson theo org của hạng mục) — tra tên khoa fail-soft,
  // không tra được giữ mã thô.
  const empty = new Map<string, string>();
  const [deptNames, sfdlNames, sqlxNames] = await Promise.all([
    row.zxks?.trim() ? fetchDepartmentNameMap(operator, row.OrganizeId) : empty,
    // dot-1506: sfdlCode là dlCode của ChargeCategory (form gốc
    // bindSelect GetTreeSelectJson theo org hạng mục) — tra tên
    // fail-soft; flCode giữ mã (dot-1533: endpoint phân loại có
    // thật nhưng action chưa allowlist, không tự mở — residual).
    row.sfdlCode?.trim() ? fetchChargeCategoryNameMap(operator, row.OrganizeId) : empty,
    // dot-1543: sqlx là Code loại đăng ký (form gốc bindSelect
    // ItemsData/GetSelectJson code=ExamTypeID, action allowlist
    // sẵn) — tra tên fail-soft, không tra được giữ mã thô.
    row.sqlx?.trim() ? fetchItemsDataNameMap(operator, 'ExamTypeID', row.OrganizeId) : empty,
  ]);

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Danh mục thu phí"
        title={
          <>
            {fmtDetail(row.sfxmmc)} ({fmtDetail(row.sfxmCode)})
          </>
        }
        titleTestId="charge-item-detail-title"
        intro="Chi tiết hạng mục thu phí thật từ hệ thống gốc (cổng 8016) — phần ghi ở trang danh sách."
        backHref="/danh-muc-thu-phi"
        backLabel="Về danh mục thu phí"
      />
      <PremiumCatalogCard label="Chi tiết hạng mục thu phí">
        <DetailGroups
        groups={[
          {
            title: 'Nhận dạng',
            rows: [
              { label: 'Mã hạng mục', value: fmtDetail(row.sfxmCode) },
              { label: 'Tên hạng mục', value: fmtDetail(row.sfxmmc) },
              { label: 'Mã phiên âm', value: fmtDetail(row.py) },
              { label: 'Nhóm thu phí', value: lookupLabel(row.sfdlCode, sfdlNames) },
              { label: 'Loại hạng mục', value: fmtDetail(row.dllx) } /* dllx = Name loại sẵn từ backend, không phải mã */,
              { label: 'Mã phân loại', value: fmtDetail(row.flCode) },
            ],
          },
          {
            title: 'Giá / BHYT',
            rows: [
              { label: 'Đơn giá', value: fmtDetail(row.dj, 'dj') },
              { label: 'Đơn vị', value: fmtDetail(row.dw) },
              { label: 'Tỷ lệ tự trả', value: fmtDetail(row.zfbl) },
              { label: 'Tính chất tự trả', value: zfxzLabel(row.zfxz) },
              { label: 'Mã BHYT', value: fmtDetail(row.ybdm) },
              { label: 'Mã BHYT quốc gia', value: fmtDetail(row.gjybdm) },
              { label: 'Tên BHYT quốc gia', value: fmtDetail(row.gjybmc) },
              { label: 'Cờ BHYT', value: flagLabel(row.ybbz, 'Không', 'Có') },
              { label: 'Mã BHYT nông thôn', value: fmtDetail(row.xnhybdm) },
            ],
          },
          {
            title: 'Phạm vi / thực hiện',
            rows: [
              { label: 'Ngoại trú / nội trú', value: mzzybzLabel(row.mzzybz) },
              { label: 'Cờ thực hiện', value: flagLabel(row.ssbz, 'Không cần thực hiện', 'Cần thực hiện') },
              { label: 'Cờ đặc biệt', value: flagLabel(row.tsbz, 'Hạng mục thông thường', 'Hạng mục đặc biệt') },
              { label: 'Cờ thu phí', value: flagLabel(row.sfbz, 'Hạng mục không thu phí', 'Hạng mục thu phí') },
              { label: 'Khoa thực hiện mặc định', value: lookupLabel(row.zxks, deptNames) },
              { label: 'Loại đăng ký', value: lookupLabel(row.sqlx, sqlxNames) },
              { label: 'Quy cách', value: fmtDetail(row.gg) },
              { label: 'Nhà sản xuất', value: fmtDetail(row.sccj) },
              { label: 'Số đăng ký', value: fmtDetail(row.pzwh) },
              { label: 'Ghi chú', value: fmtDetail(row.bz) },
            ],
          },
        ]}
        />
        <div className="mt-5">
          <PremiumGuideStrip
          steps={[
            'Kiểm tra đơn giá, đơn vị, mã BHYT và khoa thực hiện mặc định.',
            'Trường hiện dấu gạch ngang là dữ liệu gốc chưa có, không phải lỗi tải.',
            'Muốn sửa hạng mục, quay về danh sách rồi dùng mục quản trị.',
          ]}
          emptyHint="Nếu mã hạng mục không tồn tại, hệ thống báo không tìm thấy trang. Hãy kiểm tra lại mã trên đường dẫn hoặc quay về danh mục thu phí để tìm theo tên."
          />
        </div>
      </PremiumCatalogCard>
    </Shell>
  );
}
