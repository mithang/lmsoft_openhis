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
const SECTIONS = [
  { name: 'Cấu hình hệ thống', orig: 'SysConfig', desc: 'Cấu hình hệ thống (Name/Code/Value) — bản gốc trả view Notice.' },
  { name: 'Nhật ký hệ thống', orig: 'SysLog', desc: 'Nhật ký thao tác hệ thống — bản gốc trả view Notice.' },
  { name: 'Quản lý menu', orig: 'SysModule', desc: 'Cây menu / module — bản gốc trả view Notice.' },
  { name: 'Quản lý vai trò', orig: 'SysRole', desc: 'Vai trò và phân quyền — bản gốc trả view Notice.' },
  { name: 'Quản lý nhân viên', orig: 'SysStaff', desc: 'Nhân viên + bộ chọn nhân viên — bản gốc trả view Notice.' },
  { name: 'Quản lý người dùng', orig: 'SysUser', desc: 'Người dùng, thông tin cá nhân, vai trò — đã có danh bạ thật tại /nguoi-dung (dot-111 #120).' },
];

export default async function HeThongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các mục quản trị hệ thống của bản gốc được phục vụ bằng view thông báo (Notice) — không phải CRUD thật trong repo Herp. Chức năng quản trị đầy đủ nằm ở cổng SSO/HOSP.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chức năng quản trị không có trong repo Herp"
        endpoint="SystemManageController.SysConfig/SysLog/SysModule/SysRole/SysStaff/SysUser → Notice (private) — controller gốc nằm trong nhị phân Framework"
        unlock="Dùng cổng quản trị SSO/HOSP; hoặc khôi phục controller Framework từ nhị phân (quyết riêng)."
      />
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.orig} className="rounded-md border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-900">{s.name}</p>
            <p className="mt-1 text-sm text-slate-600">{s.desc}</p>
            <p className="mt-1 text-xs text-slate-500">Gốc: SystemManage/{s.orig} → Notice</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-slate-600">
        Người dùng hệ thống: <Link className="text-teal-700 underline" href="/nguoi-dung">xem danh bạ người dùng</Link> (dữ liệu thật qua BaseAPI GetSysUserPage — dot-111 #120).
      </p>
    </Shell>
  );
}
