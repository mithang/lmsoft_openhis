import { Shell } from '@/components/Shell';
import { OrgsClient } from '@/components/OrgsClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (dot-124 #136, research-15).
 * Trước đây stub BLOCKED-NO-API (Home/UserOrgChoose đọc DB trực tiếp
 * trong Base HOSP 5233); nay bảng chỉ-đọc qua BFF /api/co-so ←
 * API.Manage 8016 POST /api/SysOrg/GetOrgList bằng app-token
 * His.NextJS → API.Manage (probe-gate dot-124: code 10000, 1 dòng).
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Upstream hiện chỉ trả 1 cơ sở demo và OrganizeId=null (không trả
 *   mã) nên KHÔNG chọn/chuyển cơ sở thật được ở trang này — chuyển cơ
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
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách cơ sở y tế trong hệ thống — dữ liệu thật từ hệ thống gốc, chỉ đọc.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Lưu ý: hệ thống hiện chỉ trả 1 cơ sở và không trả mã cơ sở (mã cơ sở trống), nên chưa chọn/chuyển
        cơ sở thật được tại đây — việc chuyển cơ sở vẫn thực hiện ở bản gốc. Tên cơ sở
        nguyên văn từ API.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Thêm/sửa/xóa cơ sở tại{' '}
        <a href="/to-chuc" className="font-medium text-blue-700 underline">
          Quản lý tổ chức
        </a>
        .
      </p>
      <div className="mt-4">
        <OrgsClient />
      </div>
    </Shell>
  );
}
