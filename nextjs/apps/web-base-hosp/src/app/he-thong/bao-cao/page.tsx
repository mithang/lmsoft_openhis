import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { PRINT_FORM_CATALOG } from '@/lib/print-forms';
import { ReportClient } from './ReportClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quản lý báo cáo | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Quản lý báo cáo (ReportManagement) — dot-2401 review vòng 8B: bản
 * Next của ReportManagement/Index + Form + MianForm gốc (cây
 * GetReportTree lọc Tên báo cáo/loại, thêm chính SubmitFormMain,
 * thêm/sửa chi tiết SubmitForm, xóa chính ReportDelMain, xóa chi
 * tiết ReportDel, Bật/Vô hiệu ReportStopOrON, preload
 * GetReportMXTree/GetReportMXData) qua BFF /api/base ←
 * BaseController trên HOSP.API. Thay BaseCrudClient generic cũ trộn
 * chính/chi tiết (preload chi tiết cho mọi dòng, submit/xóa luôn
 * theo báo cáo chính, thiếu caller GetReportMXTree/SubmitForm/
 * ReportDel). Chạy/thiết kế báo cáo gốc nhúng máy chủ báo cáo ngoài
 * (cấu hình ReportUrl) và gửi dữ liệu báo cáo sang đó; cổng mới
 * chưa có cấu hình này nên phần đó chưa mở, không nút giả.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3306 premium he thong/tu dien: hero dong bo trang chu/thong bao
          (gradient xanh biển, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#9CC6DE]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-[#C7DFEE]/10 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(199,223,238,0.22),transparent_62%)] sm:block" />
        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end">
          <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">
            Hệ thống · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Quản lý báo cáo
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
            Cây báo cáo chính và chi tiết: thêm, sửa, xóa, bật/vô hiệu đúng thao tác gốc. Chạy/thiết kế báo cáo chưa mở ở cổng mới: gốc nhúng máy chủ báo cáo ngoài (cấu hình ReportUrl) và gửi dữ liệu báo cáo sang đó, cổng mới chưa có cấu hình này — không nút giả.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-[#F4F9FC] ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-[#9CC6DE]/15 px-3 py-1.5 text-sm font-medium text-[#F4F9FC] ring-1 ring-[#C7DFEE]/30">
              Cây báo cáo · Biểu mẫu in ấn
            </p>
          </div>
          </div>
          {/* dot-3315 premium đợt 4: thẻ kính tóm tắt phạm vi thật của màn hình trong hero. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-2xl bg-white/10 p-4 shadow-lg shadow-[#04263B]/20 ring-1 ring-white/25 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Loại báo cáo</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Chương trình và truy vấn</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Biểu mẫu in ấn</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">{PRINT_FORM_CATALOG.length} mẫu in và XML mẫu</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Chạy báo cáo</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Chưa mở tại cổng mới</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      <ReportClient />
      {/* dot-2769 (review139 slice6) X-15 bước 1: in biểu mẫu ưu tiên
          TT 32/2023 + XML giám định BHYT QĐ 130 mẫu ZZFAKE chưa ký số
          thật (decisions-vn-group34.md mục 6). Gắn vào trang báo cáo
          hiện có thay vì thêm page mới (giữ mẫu số page/audit X-21/X-23);
          dữ liệu mẫu ZZFAKE, nối hồ sơ thật + ký số là residual. */}
      <h2 className="mt-10 flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900"><span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[#1283C3] to-[#073B5C]" />In ấn biểu mẫu</h2>
      <p className="mt-3 flex items-start gap-3 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 bg-gradient-to-br from-amber-50 to-white px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-sm"><span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0">
        Biểu mẫu theo Thông tư 32/2023/TT-BYT, bảng kê chi phí mẫu
        01/KBCB theo Quyết định 697/QĐ-BYT và XML giám định BHYT theo
        Quyết định 130/QĐ-BYT. Dữ liệu hiện tại là mẫu ZZFAKE, chưa ký số
        thật — không dùng cho hồ sơ thật, không gửi Cổng giám định.</span>
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-2">
        {PRINT_FORM_CATALOG.map((form) => (
          <li
            key={form.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5"
          >
            <span className="flex min-w-0 items-start gap-3">
              <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-white shadow-md shadow-[#062F49]/20"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg></span>
              <span className="min-w-0">
                <span className="block break-words text-sm font-bold leading-snug text-slate-900">{form.title}</span>
                <span className="mt-1.5 inline-flex items-center rounded-full bg-[#F4F9FC] px-2.5 py-1 text-xs font-bold text-[#073B5C] ring-1 ring-[#C7DFEE]">MS: {form.code}</span>
              </span>
            </span>
            <a
              className="inline-flex min-h-[44px] items-center rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#062F49]/20 transition hover:shadow-lg"
              href={`/api/print/bieu-mau?form=${form.id}`}
              target="_blank"
              rel="noreferrer"
            >
              Mở bản in mẫu
              <span className="sr-only">
                {' '}
                {form.title} (MS: {form.code}) (mở tab mới)
              </span>
            </a>
          </li>
        ))}
        <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span className="flex min-w-0 items-start gap-3">
            <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-600 to-amber-800 text-white shadow-md shadow-amber-900/20"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span>
            <span className="min-w-0">
              <span className="block break-words text-sm font-bold leading-snug text-slate-900">XML giám định BHYT mẫu ZZFAKE (XML1–XML5, chưa ký số thật)</span>
              <span className="mt-1.5 inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">Dữ liệu mẫu · Chưa ký số thật</span>
            </span>
          </span>
          <a
            className="inline-flex min-h-[44px] items-center rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#062F49]/20 transition hover:shadow-lg"
            href="/api/print/bhyt-xml-mau"
          >
            Tải XML mẫu
          </a>
        </li>
      </ul>
    </Shell>
  );
}
