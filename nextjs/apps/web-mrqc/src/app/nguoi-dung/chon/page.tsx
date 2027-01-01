import type { Metadata } from 'next';
import Link from 'next/link';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { UserSelectorClient } from './UserSelectorClient';

export const dynamic = 'force-dynamic';

/**
 * /nguoi-dung/chon — Chọn người dùng (mục 32 SysUser/Selector),
 * vòng 18 S1. Tham số như Selector gốc: keyValue (mã vai trò cần
 * đánh dấu người dùng thuộc vai trò), single=true (chỉ chọn một
 * người), callbackType=json (kết quả dạng JSON, mặc định chuỗi mã
 * người dùng). Dữ liệu cây thật qua BFF GetSysUserSelectorTree
 * (mục 34); tổ chức lấy từ phiên, không nhận từ địa chỉ trang.
 */
export const metadata: Metadata = {
  title: 'Chọn người dùng — MRQC | Viet HIS',
};

export default async function UserSelectorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const operator = await requireOperator();
  const params = await searchParams;
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  const keyValueRaw = first(params.keyValue)?.trim();
  const keyValue =
    keyValueRaw && keyValueRaw.length <= 100 ? keyValueRaw : null;
  const single = first(params.single) === 'true';
  const callbackType = first(params.callbackType) === 'json' ? 'json' : 'values';

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn người dùng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chọn người dùng theo cây tổ chức và khoa — dữ liệu thật từ hệ thống
        gốc{keyValue ? ', người dùng thuộc vai trò đang xét đã được đánh dấu sẵn' : ''}.
      </p>
      <p className="mt-2 text-sm">
        <Link
          prefetch={false}
          href="/nguoi-dung"
          className="font-medium text-[#003087] hover:underline"
        >
          Quay lại danh sách người dùng hệ thống
        </Link>
      </p>
      <UserSelectorClient
        single={single}
        callbackType={callbackType}
        keyValue={keyValue}
      />
    </Shell>
  );
}
