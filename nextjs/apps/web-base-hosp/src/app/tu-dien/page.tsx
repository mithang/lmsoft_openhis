import type { Metadata } from 'next';
import { ItemsDataByType } from '@/components/ItemsDataByType';
import { Shell } from '@/components/Shell';
import { SysDictionary } from '@/components/SysDictionary';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quản lý từ điển | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /tu-dien — Quản lý từ điển (dot-127 #140, lấp stub ItemsData DB Base HOSP
 * nội bộ). Bảng loại/mục chỉ-đọc qua BFF /api/tu-dien ← BaseAPI
 * `POST api/system/GetItemDetailsList` (app-token His.NextJS, probe-gate
 * 2026-12-14: code 10000, 72 loại / 388 mục, OrganizeType 7, XT_YP_TSSX 5,
 * DoctorTitle 9). Deep-link `?type=XT_YP_TSSX` mở thẳng mục của loại đó.
 * Giới hạn trung thực: tên loại là mã hệ thống (OrganizeType, XT_YP_TSSX…)
 * hiển thị nguyên văn, không tự dịch; vài loại 0 mục hoặc loại test
 * (test1803151207…) hiện đúng dữ liệu gốc, không lọc giả; tên mục hiển thị
 * đúng như hệ thống gốc trả về. 
 */
export default async function DictionaryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const operator = await requireOperator();
  const { type } = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3306 premium he thong/tu dien: hero dong bo trang chu/thong bao
          (gradient teal, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-cyan-200/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Từ điển · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Quản lý từ điển
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Từ điển dùng chung phục vụ các biểu mẫu nghiệp vụ: tra cứu theo loại từ điển (mã hệ thống hiển thị nguyên văn, ví dụ XT_YP_TSSX) rồi xem các mục con gồm tên, mã và trạng thái. Dữ liệu thật từ BaseAPI qua máy chủ, phần ghi ở mục quản trị bên dưới. Vài loại hiện 0 mục hoặc là loại test của hệ thống gốc, hiển thị đúng dữ liệu, không lọc bỏ.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-teal-50 ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-teal-300/15 px-3 py-1.5 text-sm font-medium text-teal-50 ring-1 ring-teal-200/30">
              Tra cứu theo loại · Xem mục con
            </p>
          </div>
        </div>
      </header>
      <SysDictionary initialType={type ?? null} />
      <ItemsDataByType />
    </Shell>
  );
}
