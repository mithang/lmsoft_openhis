import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { NoticeGroups } from '@/components/NoticeGroups';
import { TinNhanClient } from '@/components/TinNhanClient';
import { StaffByDuty } from '@/components/StaffByDuty';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tin-nhan — Tin nhắn kiểm soát chất lượng (MedicalCenter/QcMessageManage
 * + SendMsg + MessageQuery gốc, dot-143): gửi tin thật, tin chờ xử lý,
 * tin đã gửi, nhóm thông báo, nhân viên theo chức vụ.
 */
export const metadata: Metadata = {
  title: 'Tin nhắn kiểm soát chất lượng — MRQC | Viet HIS',
};

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ jzh?: string; xm?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tin nhắn kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Gửi phản hồi thiếu sót hồ sơ cho bác sĩ điều trị và theo dõi tin đã gửi / chờ xử lý — dữ
        liệu thật từ hệ thống gốc, kết nối bằng quyền truy cập của hệ thống, đúng luồng gốc.
      </p>
      <TinNhanClient initialJzh={sp.jzh} initialXm={sp.xm} />
      <h2 className="mt-6 text-lg font-semibold text-slate-900">Nhóm thông báo đã cấu hình</h2>
      <NoticeGroups />
      <StaffByDuty />
    </Shell>
  );
}
