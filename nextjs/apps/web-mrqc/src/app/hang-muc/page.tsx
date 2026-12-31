import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { HangMucTypes } from '@/components/HangMucTypes';
import { HangMucClient } from '@/components/HangMucClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hang-muc — Bảo trì hạng mục kiểm soát chất lượng (SysItem/Index + Form
 * gốc, dot-143): cây loại mẫu thật + danh sách/thêm/sửa/xóa hạng mục thật
 * qua MRQC.API (GetZkxmList/SubmitForm/ZkDetailDel).
 */
export const metadata: Metadata = {
  title: 'Bảo trì hạng mục kiểm soát chất lượng — MRQC | Viet HIS',
};

export default async function ItemsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảo trì hạng mục kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây loại mẫu bệnh án thật từ hệ thống gốc; hạng mục chấm điểm theo từng loại
        mẫu đọc/ghi dữ liệu thật, đúng thao tác của hệ thống gốc.
      </p>
      <HangMucTypes />
      <HangMucClient />
    </Shell>
  );
}
