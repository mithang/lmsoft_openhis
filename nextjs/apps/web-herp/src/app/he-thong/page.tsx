import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong — Quản trị hệ thống (SystemManage).
 * Gốc .NET: SystemManageController chỉ trả view Notice cho 6 mục (SysConfig /
 * SysLog / SysModule / SysRole / SysStaff / SysUser) — các controller gốc của
 * Framework nằm trong nhị phân, không có source trong repo Herp. K38-D2:
 * `Notice(...)` là private method, view Notice.cshtml là orphan view (không
 * có action public nào trả về trực tiếp) — ghi đúng trạng thái, không bịa route.
 * Các Sys*Controller còn lại chỉ redirect về SystemManageController.
 * Ngoại lệ dot-111 #120: mục SysUser đã có danh bạ thật tại /nguoi-dung
 * (BFF GET /api/nguoi-dung qua BaseAPI GetSysUserPage) — 5 mục còn lại vẫn Notice.
 */
const SECTIONS: { name: string; orig: string; desc: string; status: string; href?: string }[] = [
  { name: 'Cấu hình hệ thống', orig: 'SysConfig', desc: 'Cấu hình hệ thống (Name/Code/Value) — chưa có endpoint parity, bản gốc trả view Notice.', status: 'BLOCKED-NO-API' },
  { name: 'Nhật ký hệ thống', orig: 'SysLog', desc: 'Nhật ký thao tác hệ thống — chưa có endpoint parity, bản gốc trả view Notice.', status: 'BLOCKED-NO-API' },
  { name: 'Quản lý menu', orig: 'SysModule', desc: 'Menu theo vai trò thật qua BaseAPI GetMenuList (JWT dịch vụ His.NextJS, dot-160) — trạng thái kết nối ở trang chủ.', status: 'DỮ LIỆU THẬT', href: '/' },
  { name: 'Quản lý vai trò', orig: 'SysRole', desc: 'Vai trò và phân quyền — chưa có endpoint parity, bản gốc trả view Notice.', status: 'BLOCKED-NO-API' },
  { name: 'Quản lý nhân viên', orig: 'SysStaff', desc: 'Nhân viên gắn tài khoản thật trong danh bạ người dùng; khoa/phòng thật ở trang Khoa / phòng.', status: 'DỮ LIỆU THẬT (một phần)', href: '/nguoi-dung' },
  { name: 'Quản lý người dùng', orig: 'SysUser', desc: 'Danh bạ người dùng thật qua BaseAPI GetSysUserPage (dot-111 #120).', status: 'DỮ LIỆU THẬT', href: '/nguoi-dung' },
];

export default async function HeThongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bản gốc phục vụ các mục này bằng view thông báo (Notice). Portal mới đã có dữ liệu thật cho SysModule/SysStaff/SysUser (link từng mục); chỉ SysConfig/SysLog/SysRole còn chặn.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="SysConfig / SysLog / SysRole chưa có trong repo Herp"
        endpoint="SystemManageController.SysConfig/SysLog/SysRole → Notice (private) — chỉ 3 mục này chưa có endpoint parity; SysModule/SysStaff/SysUser đã có dữ liệu thật ở link từng mục"
        unlock="Dùng cổng quản trị SSO/HOSP; hoặc khôi phục controller Framework từ nhị phân (quyết riêng)."
      />
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.orig} className="rounded-md border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-900">
              {s.href ? (
                <Link href={s.href} className="text-teal-700 underline">{s.name}</Link>
              ) : (
                s.name
              )}
            </p>
            <p className="mt-1 text-sm text-slate-600">{s.desc}</p>
            <p className="mt-1 text-xs text-slate-500">Gốc: SystemManage/{s.orig} → Notice</p>
            <p className={`mt-2 inline-block rounded-full px-2 py-1 text-xs font-semibold ${s.status.startsWith('DỮ LIỆU THẬT') ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-800'}`}>{s.status}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-slate-600">
        Người dùng hệ thống: <Link className="text-teal-700 underline" href="/nguoi-dung">xem danh bạ người dùng</Link> (dữ liệu thật qua BaseAPI GetSysUserPage — dot-111 #120).
      </p>
    </Shell>
  );
}
