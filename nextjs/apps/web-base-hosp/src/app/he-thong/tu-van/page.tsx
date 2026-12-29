import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ConsultClient } from './ConsultClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Hội chẩn / Tư vấn | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phòng khám hệ thống / Hội chẩn tư vấn (Consult) — dot-2399 review
 * vòng 7: bản Next của Consult/Index + ExpertForm + NormalForm gốc
 * (lưới khoa GetDeptList, lưới phòng khám GetConsultListByDept, tạo
 * phòng khám chuyên gia GetExpertListByDept/CreateExpertConsult, tạo
 * phòng khám thường InitConsultInfo/CreateNormalConsult) qua BFF
 * /api/base ← BaseController trên HOSP.API. Thay BaseCrudClient
 * generic cũ (form trường tự do zsCode/zsmc/ys/py/xh không đúng
 * nghiệp vụ gốc, thiếu hẳn luồng chuyên gia + danh sách khoa).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3306 premium he thong/tu dien: hero dong bo trang chu/thong bao
          (gradient teal, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-cyan-200/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Hệ thống · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Hội chẩn / Tư vấn
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Chọn khoa để xem phòng khám của khoa; tạo phòng khám chuyên gia theo bác sĩ chuyên gia thuộc khoa hoặc tạo phòng khám thường theo số lượng, đúng luồng gốc.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-teal-50 ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-teal-300/15 px-3 py-1.5 text-sm font-medium text-teal-50 ring-1 ring-teal-200/30">
              Phòng khám chuyên gia · Phòng khám thường
            </p>
          </div>
        </div>
      </header>
      <ConsultClient />
    </Shell>
  );
}
