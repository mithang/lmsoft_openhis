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
          (gradient teal, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-cyan-200/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Hệ thống · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Quản lý báo cáo
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Cây báo cáo chính và chi tiết: thêm, sửa, xóa, bật/vô hiệu đúng thao tác gốc. Chạy/thiết kế báo cáo chưa mở ở cổng mới: gốc nhúng máy chủ báo cáo ngoài (cấu hình ReportUrl) và gửi dữ liệu báo cáo sang đó, cổng mới chưa có cấu hình này — không nút giả.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-teal-50 ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-teal-300/15 px-3 py-1.5 text-sm font-medium text-teal-50 ring-1 ring-teal-200/30">
              Cây báo cáo · Biểu mẫu in ấn
            </p>
          </div>
        </div>
      </header>
      <ReportClient />
      {/* dot-2769 (review139 slice6) X-15 bước 1: in biểu mẫu ưu tiên
          TT 32/2023 + XML giám định BHYT QĐ 130 mẫu ZZFAKE chưa ký số
          thật (decisions-vn-group34.md mục 6). Gắn vào trang báo cáo
          hiện có thay vì thêm page mới (giữ mẫu số page/audit X-21/X-23);
          dữ liệu mẫu ZZFAKE, nối hồ sơ thật + ký số là residual. */}
      <h2 className="mt-10 flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900"><span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-gradient-to-b from-teal-500 to-teal-800" />In ấn biểu mẫu</h2>
      <p className="mt-2 text-sm text-slate-600">
        Biểu mẫu theo Thông tư 32/2023/TT-BYT, bảng kê chi phí mẫu
        01/KBCB theo Quyết định 697/QĐ-BYT và XML giám định BHYT theo
        Quyết định 130/QĐ-BYT. Dữ liệu hiện tại là mẫu ZZFAKE, chưa ký số
        thật — không dùng cho hồ sơ thật, không gửi Cổng giám định.
      </p>
      <ul className="mt-4 space-y-3">
        {PRINT_FORM_CATALOG.map((form) => (
          <li
            key={form.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md sm:p-5"
          >
            <span className="text-sm font-medium text-slate-900">
              {form.title}{' '}
              <span className="text-slate-500">(MS: {form.code})</span>
            </span>
            <a
              className="inline-flex min-h-[44px] items-center rounded-xl bg-gradient-to-br from-teal-700 to-teal-900 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-teal-900/20 transition hover:shadow-lg"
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
        <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md sm:p-5">
          <span className="text-sm font-medium text-slate-900">
            XML giám định BHYT mẫu ZZFAKE (XML1–XML5, chưa ký số thật)
          </span>
          <a
            className="inline-flex min-h-[44px] items-center rounded-xl bg-gradient-to-br from-teal-700 to-teal-900 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-teal-900/20 transition hover:shadow-lg"
            href="/api/print/bhyt-xml-mau"
          >
            Tải XML mẫu
          </a>
        </li>
      </ul>
    </Shell>
  );
}
