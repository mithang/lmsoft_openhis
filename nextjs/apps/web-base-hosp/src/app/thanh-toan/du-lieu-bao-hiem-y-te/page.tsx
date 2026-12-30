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
      <div className="w-full max-w-none rounded-lg border border-slate-200 bg-white p-4 sm:p-6">
        <span aria-hidden="true" className="mb-4 flex h-11 w-11 items-center justify-center rounded-md bg-[#073B5C] text-white">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </span>
        <p className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
          Danh mục bảo hiểm y tế thật (đọc/ghi đúng action gốc GzybBaseInfo) ở trang:
        </p>
        <Link prefetch={false}
          href="/thanh-toan/co-so-bao-hiem-y-te"
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#073B5C] px-5 py-2.5 font-semibold text-white transition hover:bg-[#073B5C]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073B5C] focus-visible:ring-offset-2"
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
