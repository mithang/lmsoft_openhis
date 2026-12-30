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
      {/* dot-3306 premium hệ thống/từ điển: hero đồng bộ trang chủ/thông báo
          (phẳng một màu xanh biển, eyebrow, chip tài khoản + phạm vi), chỉ trình bày. */}
      <header className="his-hero relative w-full rounded-lg border border-[#D7E6EF] border-l-4 border-l-[#003087] bg-white p-4 text-slate-900 shadow-none [background-image:none] sm:p-6">
        <div className="relative grid w-full gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
          <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#003087]">
            Từ điển · Base HOSP
          </p>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-[#003087] sm:text-3xl">
            Quản lý từ điển
          </h1>
          <p className="mt-2 w-full text-sm leading-relaxed text-slate-700 sm:text-[15px]">
            Từ điển dùng chung phục vụ các biểu mẫu nghiệp vụ: tra cứu theo loại từ điển (mã hệ thống hiển thị nguyên văn, ví dụ XT_YP_TSSX) rồi xem các mục con gồm tên, mã và trạng thái. Dữ liệu thật từ BaseAPI qua máy chủ, phần ghi ở mục quản trị bên dưới. Vài loại hiện 0 mục hoặc là loại test của hệ thống gốc, hiển thị đúng dữ liệu, không lọc bỏ.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-[#E8F3F9] px-3 py-1.5 text-sm text-[#003087] ring-1 ring-[#B9D6E6]">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-[#003087]">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-white px-3 py-1.5 text-sm font-medium text-[#003087] ring-1 ring-[#B9D6E6]">
              Tra cứu theo loại · Xem mục con
            </p>
          </div>
          </div>
          {/* dot-3315 premium đợt 4: thẻ kính tóm tắt phạm vi thật của màn hình trong hero. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg border border-[#D7E6EF] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#003087]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">Cách tra cứu</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-[#003087]">Theo loại từ điển</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">Mã loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-[#003087]">Nguyên văn hệ thống</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">Mục con</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-[#003087]">Tên, mã và trạng thái</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3315 premium đợt 4: thẻ hướng dẫn thao tác thật của màn hình, chỉ trình bày. */}
      <section aria-label="Cách tra cứu từ điển dùng chung" className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="relative min-w-0 overflow-hidden rounded-lg border border-[#D7E6EF] bg-white p-4 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#003087] sm:p-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#003087] text-base font-extrabold text-white">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn loại từ điển</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Mã loại là mã hệ thống hiển thị nguyên văn, ví dụ XT_YP_TSSX, không tự dịch.</p>
        </article>
        <article className="relative min-w-0 overflow-hidden rounded-lg border border-[#D7E6EF] bg-white p-4 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#003087] sm:p-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#003087] text-base font-extrabold text-white">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Xem các mục con</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Mỗi mục gồm tên, mã và trạng thái để đối chiếu khi dùng trong biểu mẫu nghiệp vụ.</p>
        </article>
        <article className="relative min-w-0 overflow-hidden rounded-lg border border-[#D7E6EF] bg-white p-4 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#003087] sm:p-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#003087] text-base font-extrabold text-white">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Loại trống hoặc loại thử nghiệm</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Loại có không mục hoặc loại thử nghiệm của hệ thống gốc vẫn hiện đúng dữ liệu, không lọc bỏ.</p>
        </article>
      </section>

      <SysDictionary initialType={type ?? null} />
      <ItemsDataByType />
    </Shell>
  );
}
