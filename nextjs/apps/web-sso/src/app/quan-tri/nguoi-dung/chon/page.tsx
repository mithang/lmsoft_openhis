import Link from 'next/link';
import { Shell } from '@/components/Shell';
import {
  CHON_NGUOI_DUNG_LIMIT_NOTE,
  CHON_NGUOI_DUNG_TARGET_HREF,
  CHON_NGUOI_DUNG_TARGET_LABEL,
  CHON_NGUOI_DUNG_TARGET_SOURCE,
} from '@/lib/chon-nguoi-dung';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/nguoi-dung/chon — Chọn người dùng (SysManage/User/Selector).
 * Picker chọn người dùng theo cây tổ chức + khoa (GetSysUserSelectorTree).
 * DỪNG ở dot-63 (#85, mục 7) — endpoint BaseAPI tương đương
 * (`GetOrgUserTreeWithDept`, cần JWT) đã probe: HTTP 200 / code 10000 nhưng
 * `data=null`, 0 node. Nguyên nhân gốc (đọc trực tiếp Sys_Organize BaseDb):
 * cả 2 dòng org đều có TopOrganizeId=d8ee85f8-… (không phải org demo
 * 6d5752a7-… trong config) nên truy vấn lọc TopOrganizeId==6d5752a7-… trả 0
 * dòng → service return default. Đây là thiếu dữ liệu demo, không phải lỗi
 * code/endpoint: cần quyết sửa TopOrganizeId của org demo về 6d5752a7-… (hoặc
 * bổ sung org con) rồi probe lại. Không tự ghi DB, không bịa cây giả.
 */
export default async function UserSelectorPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn người dùng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Picker chọn người dùng theo cây tổ chức + khoa — dùng khi gán vai trò, chọn người nhận
        thông báo, chọn bác sĩ. JWT BaseAPI đã mở (dot-63) nhưng endpoint tương đương trả dữ liệu
        rỗng vì thiếu dữ liệu demo (xem panel chặn bên dưới) — không có cây giả.
      </p>
      <div className="mb-4 mt-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <p>{CHON_NGUOI_DUNG_LIMIT_NOTE}</p>
        <Link
          href={CHON_NGUOI_DUNG_TARGET_HREF}
          className="mt-2 inline-block rounded-md bg-teal-700 px-3 py-1.5 font-medium text-white hover:bg-teal-800"
        >
          {CHON_NGUOI_DUNG_TARGET_LABEL}
        </Link>
        <p className="mt-2 text-xs">Nguồn dữ liệu trang đích: {CHON_NGUOI_DUNG_TARGET_SOURCE}.</p>
      </div>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được cây tổ chức / người dùng — thiếu dữ liệu demo"
        endpoint="SysManage/User/GetSysUserSelectorTree (domain service SSO Web 5208) / BaseAPI POST api/sysuser/GetOrgUserTreeWithDept"
        unlock="Dữ liệu demo lệch: Sys_Organize BaseDb không có dòng nào TopOrganizeId=6d5752a7-… (org demo trong config) — cả 2 dòng đều TopOrganizeId=d8ee85f8-… nên endpoint trả data=null. Cần quyết sửa TopOrganizeId của org demo về 6d5752a7-… hoặc bổ sung org con, rồi probe lại GetOrgUserTreeWithDept; không tự ghi DB."
      />
    </Shell>
  );
}
