import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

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
      <h1 className="text-2xl font-bold text-slate-900">Dữ liệu BHYT</h1>
      <p className="mt-1 text-sm text-slate-600">
        Trang DataMedicalInsurance của bản gốc chỉ có một nút “BHYT nông thôn mới” không gắn
        chức năng và không tải dữ liệu nào — không có nghiệp vụ để chuyển đổi.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-700">
          Danh mục bảo hiểm y tế thật (đọc/ghi đúng action gốc GzybBaseInfo) ở trang:
        </p>
        <Link prefetch={false}
          href="/thanh-toan/co-so-bao-hiem-y-te"
          className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center font-semibold text-teal-700 underline"
        >
          Cơ sở dữ liệu BHYT
        </Link>
      </div>
    </Shell>
  );
}
