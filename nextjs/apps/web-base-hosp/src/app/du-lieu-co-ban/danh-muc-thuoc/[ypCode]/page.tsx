import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { MedicineDetail } from '@/components/MedicineDetail';
import { DuLieuHero, DuLieuSection } from '../../DuLieuPremium';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chi tiết thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-liệu-co-ban/danh-muc-thuoc/[ypCode] — Chi tiết thuốc (dot-81 #81).
 * Thông tin 1 thuốc tra theo mã (ypCode) qua BFF /api/danh-muc/thuoc/[ypCode] ←
 * WebAPI.Manage 8016 `GetMedicinePage` (queryParams.ypdm). Chỉ đọc. Tên thuốc /
 * nhà sản xuất hiển thị đúng dữ liệu gốc (chưa dịch); dạng bào chế chỉ có mã jx.
 */
export default async function Page({ params }: { params: Promise<{ ypCode: string }> }) {
  const operator = await requireOperator();
  const { ypCode } = await params;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3313 premium đợt 4: hero + thẻ chi tiết như 18 màn
          danh mục; chữ/mã/component chi tiết giữ nguyên. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="thuoc"
        title="Chi tiết thuốc"
        highlights={[
          { label: 'Phạm vi', value: 'Thông tin một thuốc theo mã' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Tra cứu chỉ đọc' },
        ]}
      >
        <p>
          Thông tin thuốc theo mã {decodeURIComponent(ypCode)}. Dữ liệu thật từ hệ thống gốc
          qua máy chủ, chỉ đọc.
        </p>
        <p className="mt-4 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-white/10 py-1.5 pl-3.5 pr-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#F4F9FC] ring-1 ring-inset ring-white/25 backdrop-blur">
          Mã thuốc
          <code className="break-all rounded-full bg-white px-3 py-1 font-mono text-sm font-bold normal-case tracking-normal text-[#04263B] shadow-sm">
            {decodeURIComponent(ypCode)}
          </code>
        </p>
      </DuLieuHero>
      <DuLieuSection icon="thuoc" eyebrow="Chi tiết danh mục" title="Thông tin thuốc">
        <MedicineDetail ypCode={decodeURIComponent(ypCode)} />
      </DuLieuSection>
    </Shell>
  );
}
