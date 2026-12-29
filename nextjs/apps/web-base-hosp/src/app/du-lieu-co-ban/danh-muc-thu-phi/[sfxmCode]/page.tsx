import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ChargeItemDetail } from '@/components/ChargeItemDetail';
import { DuLieuHero, DuLieuSection } from '../../DuLieuPremium';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chi tiết hạng mục thu phí | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-liệu-co-ban/danh-muc-thu-phi/[sfxmCode] — Chi tiết hạng mục thu phí (dot-81 #81).
 * Thông tin 1 hạng mục tra theo mã (sfxmCode) qua BFF /api/danh-muc/thu-phi/[sfxmCode] ←
 * WebAPI.Manage 8016 `GetChargeItemPage` (queryParams.keyword = mã). Chỉ đọc. Tên hạng mục
 * hiển thị đúng dữ liệu gốc (chưa dịch).
 */
export default async function Page({ params }: { params: Promise<{ sfxmCode: string }> }) {
  const operator = await requireOperator();
  const { sfxmCode } = await params;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3313 premium đợt 4: hero + thẻ chi tiết như 18 màn
          danh mục; chữ/mã/component chi tiết giữ nguyên. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Thu phí"
        icon="thu-phi"
        title="Chi tiết hạng mục thu phí"
        highlights={[
          { label: 'Phạm vi', value: 'Thông tin một hạng mục theo mã' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Tra cứu chỉ đọc' },
        ]}
      >
        <p>
          Thông tin hạng mục thu phí theo mã {decodeURIComponent(sfxmCode)}. Dữ liệu thật từ
          hệ thống gốc, chỉ đọc.
        </p>
        <p className="mt-4 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-white/10 py-1.5 pl-3.5 pr-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#F4F9FC] ring-1 ring-inset ring-white/25 backdrop-blur">
          Mã hạng mục
          <code className="break-all rounded-full bg-white px-3 py-1 font-mono text-sm font-bold normal-case tracking-normal text-[#04263B] shadow-sm">
            {decodeURIComponent(sfxmCode)}
          </code>
        </p>
      </DuLieuHero>
      <DuLieuSection icon="thu-phi" eyebrow="Chi tiết danh mục" title="Thông tin hạng mục thu phí">
        <ChargeItemDetail sfxmCode={decodeURIComponent(sfxmCode)} />
      </DuLieuSection>
    </Shell>
  );
}
