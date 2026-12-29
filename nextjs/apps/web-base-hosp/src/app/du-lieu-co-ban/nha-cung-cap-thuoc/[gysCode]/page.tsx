import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { SupplierDetail } from '@/components/SupplierDetail';
import { DuLieuHero, DuLieuSection } from '../../DuLieuPremium';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chi tiết nhà cung cấp | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-liệu-co-ban/nha-cung-cap-thuoc/[gysCode] — Chi tiết nhà cung cấp thuốc (dot-77 #70).
 * Thông tin 1 NCC tra theo mã (gysCode) qua BFF /api/hosp/suppliers ← HOSP.API 5333
 * `MedicineSupplier/Query`. Chỉ đọc. Không có endpoint trả thuốc theo NCC nên trang chỉ hiện
 * thông tin NCC + ghi rõ "chưa có dữ liệu thuốc theo NCC".
 */
export default async function Page({ params }: { params: Promise<{ gysCode: string }> }) {
  const operator = await requireOperator();
  const { gysCode } = await params;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3313 premium đợt 4: hero + thẻ chi tiết như 18 màn
          danh mục; chữ/mã/component chi tiết giữ nguyên. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="to-chuc"
        title="Chi tiết nhà cung cấp"
        highlights={[
          { label: 'Phạm vi', value: 'Thông tin một nhà cung cấp theo mã' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Tra cứu chỉ đọc' },
        ]}
      >
        <p>
          Thông tin nhà cung cấp thuốc theo mã {decodeURIComponent(gysCode)}. Dữ liệu thật từ API gốc 5333
          qua máy chủ, chỉ đọc.
        </p>
        <p className="mt-4 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-white/10 py-1.5 pl-3.5 pr-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#F4F9FC] ring-1 ring-inset ring-white/25 backdrop-blur">
          Mã nhà cung cấp
          <code className="break-all rounded-full bg-white px-3 py-1 font-mono text-sm font-bold normal-case tracking-normal text-[#04263B] shadow-sm">
            {decodeURIComponent(gysCode)}
          </code>
        </p>
      </DuLieuHero>
      <DuLieuSection icon="to-chuc" eyebrow="Chi tiết danh mục" title="Thông tin nhà cung cấp">
        <SupplierDetail gysCode={decodeURIComponent(gysCode)} />
      </DuLieuSection>
    </Shell>
  );
}
