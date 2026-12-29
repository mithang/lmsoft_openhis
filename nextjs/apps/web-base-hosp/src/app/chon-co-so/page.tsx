import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { OrgsClient } from '@/components/OrgsClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chọn cơ sở y tế | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (dot-124 #136, research-15).
 * Trước đây stub BLOCKED-NO-API (Home/UserOrgChoose đọc DB trực tiếp
 * trong Base HOSP 5233); nay bảng chỉ-đọc qua BFF /api/co-so ←
 * API.Manage 8016 POST /api/SysOrg/GetOrgList bằng app-token
 * His.NextJS → API.Manage (probe-gate dot-124: code 10000, 1 dòng).
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Probe dot-124 upstream trả 1 cơ sở demo, OrganizeId=null; ghi
 *   chú hiển thị nay theo dữ liệu thật (OrgsClient). Chuyển cơ
 *   sở (Home/SwithOrg, cần session OperatorModel đầy đủ theo cơ sở
 *   đích) vẫn BLOCKED-NO-API, giữ ở bản .NET. Không nút chọn giả.
 * - Chỉ đọc — thêm/sửa cơ sở là ghi, chờ quyết #1.
 * - Tên cơ sở nguyên văn từ API, không tự dịch; mã rỗng hiện —.
 * - dot-2417 review18: bỏ CRUD Organize trùng từng gắn ở trang này
 *   (thiếu Fax/WeChat/gjjgdm/ybxzqhCode/ybxzqhName so với form gốc
 *   Organize/Form và có nút xóa cơ sở ở trang chọn — gốc
 *   Home/UserOrgChoose chỉ chọn cơ sở). Quản trị cơ sở một nguồn
 *   duy nhất ở /to-chuc (đủ field + gate AllowEdit).
 */
export default async function ChooseOrgPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3302 premium mobile + dot-3308 premium: hero gradient đậm đồng bộ đăng nhập/giới thiệu (điểm sáng nhất #115e59, chữ teal-100 6,73:1 đạt AA), huy hiệu + điểm nhấn hổ phách. Chỉ trình bày. */}
      <header className="his-hero relative overflow-hidden bg-[linear-gradient(135deg,#042f2e,#134e4a_55%,#115e59)] shadow-[0_20px_48px_-20px_rgba(4,47,46,0.55)] ring-1 ring-teal-950/20">
        <div aria-hidden="true" className="his-hero-shade" />
        <div aria-hidden="true" className="his-hero-rings -right-20 -top-24 h-56 w-56" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-100 ring-1 ring-inset ring-white/25">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
            Tổ chức · Base HOSP
          </p>
          <h1 className="mt-3 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight text-white drop-shadow-sm">
            Chọn cơ sở y tế
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Danh sách cơ sở y tế trong hệ thống — dữ liệu thật từ hệ thống gốc, chỉ đọc.
          </p>
          <span aria-hidden="true" className="his-accent-line mt-4" />
        </div>
      </header>
      {/* dot-2458: bo câu ghi cung so cơ so/mã của probe dot-124;
          ghi chu chọn/chuyển cơ so nam o OrgsClient theo du liệu that. */}
      <p className="his-premium-card mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-teal-50/70 px-4 py-2 text-sm leading-relaxed text-slate-600 shadow-sm">
        Thêm/sửa/xóa cơ sở tại
        <a href="/to-chuc" className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center rounded-full bg-white px-3 font-semibold text-teal-800 shadow-sm ring-1 ring-teal-200 transition hover:-translate-y-px hover:bg-teal-50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800">
          Quản lý tổ chức
        </a>
      </p>
      <div className="mt-4">
        <OrgsClient />
      </div>
    </Shell>
  );
}
