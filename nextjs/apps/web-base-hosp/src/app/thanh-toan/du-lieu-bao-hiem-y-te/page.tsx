import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Dữ liệu BHYT | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Dữ liệu BHYT (DataMedicalInsurance) — dot-164 kiểm chứng view gốc:
 * Views/DataMedicalInsurance/Index.cshtml chỉ có một nút "BHYT nông thôn
 * mới" không handler, không script, không gọi dữ liệu; controller chỉ có
 * Index() trả view. Đây là trang chết ngay ở bản .NET gốc — không có chức
 * năng nào để chuyển đổi, nên không còn panel BLOCKED ngụ ý chờ API.
 * Danh mục BHYT thật ở trang Cơ sở dữ liệu BHYT (GzybBaseInfo).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Dữ liệu BHYT"
        group="Bảo hiểm y tế"
        accent="cyan"
        iconPaths={["M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", "m9 12 2 2 4-4"]}
        description="Trang dữ liệu bảo hiểm y tế của bản gốc chỉ có một nút không gắn chức năng và không tải dữ liệu nào — không có nghiệp vụ để chuyển đổi. Danh mục bảo hiểm y tế thật nằm ở trang Cơ sở dữ liệu BHYT."
        chips={["Trang gốc không có nghiệp vụ", "Không nút giả", "Chuyển tới danh mục BHYT thật"]}
        highlights={[
          { value: '0 nghiệp vụ', label: 'Chức năng gốc để chuyển đổi' },
          { value: '1 liên kết', label: 'Tới Cơ sở dữ liệu BHYT thật' },
          { value: 'Chỉ đọc', label: 'Không tải hay ghi dữ liệu BHYT' },
        ]}
        flow={["Trang gốc không có nghiệp vụ để chuyển đổi", "Không tải hay ghi dữ liệu BHYT tại trang này", "Chuyển tới Cơ sở dữ liệu BHYT thật", "Tra cứu danh mục BHYT tại trang đích"]}
      />
      <ThanhToanFinanceScope>
      <div className="his-surface relative overflow-hidden rounded-3xl border-[#E3F0F7] bg-gradient-to-br from-white via-[#F4F9FC]/60 to-[#F4F9FC] p-5 shadow-[0_30px_64px_-28px_rgba(4,38,59,0.55)] ring-1 ring-[#062F49]/5 sm:rounded-[28px] sm:p-7">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#0A5C8C]" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border-[18px] border-[#E3F0F7]/70" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border-[14px] border-[#E3F0F7]/70" />
        <span aria-hidden="true" className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-gradient-to-br from-[#073B5C] via-[#0A4D73] to-[#0A5C8C] text-white shadow-xl shadow-[#062F49]/30 ring-1 ring-white/40">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </span>
        <p className="relative max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-[15px]">
          Danh mục bảo hiểm y tế thật (đọc/ghi đúng action gốc GzybBaseInfo) ở trang:
        </p>
        <Link prefetch={false}
          href="/thanh-toan/co-so-bao-hiem-y-te"
          className="relative mt-5 inline-flex min-h-[52px] min-w-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-[#073B5C] via-[#0A4D73] to-[#0A5C8C] px-6 py-3 font-bold text-white shadow-xl shadow-[#062F49]/30 ring-1 ring-white/30 transition hover:-translate-y-0.5 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2"
        >
          Cơ sở dữ liệu BHYT
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </div>
      </ThanhToanFinanceScope>
    </Shell>
  );
}
