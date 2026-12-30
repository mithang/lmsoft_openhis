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
      {/* Mẫu 3: đầu trang trắng nghiêm túc, xanh biển đậm một màu,
          trải hết chiều ngang; chỉ trình bày. */}
      <header className="w-full border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-4 py-5 text-[#1F2A33] sm:px-6">
        <div className="w-full">
          <p className="inline-flex min-h-[32px] max-w-full flex-wrap items-center gap-2 border border-[#D0D7DE] bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] sm:tracking-[0.18em] text-[#003087]">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />
            Tổ chức · Base HOSP
          </p>
          <h1 className="font-extrabold leading-tight tracking-tight text-[#003087] mt-4 text-[clamp(1.65rem,6vw,2.4rem)]">
            Chọn cơ sở y tế
          </h1>
          <p className="leading-relaxed text-[#42525E] mt-2 text-sm sm:text-base">
            Danh sách cơ sở y tế trong hệ thống — dữ liệu thật từ hệ thống gốc, chỉ đọc.
          </p>
        </div>
      </header>
      {/* dot-2458: bỏ câu ghi cứng số cơ sở/mã của probe dot-124;
          ghi chú chọn/chuyển cơ sở nằm ở OrgsClient theo dữ liệu thật. */}
      <p className="w-full border border-[#D0D7DE] bg-white mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2 text-sm leading-relaxed text-[#42525E]">
        Thêm/sửa/xóa cơ sở tại
        <a href="/to-chuc" className="inline-flex min-h-[48px] min-w-[44px] touch-manipulation items-center rounded-sm bg-[#003087] px-4 font-semibold text-white hover:bg-[#00215C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
          Quản lý tổ chức
        </a>
      </p>
      <div className="mt-4">
        <OrgsClient />
      </div>
    </Shell>
  );
}
