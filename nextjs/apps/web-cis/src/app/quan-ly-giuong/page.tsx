import { Shell } from '@/components/Shell';
import { WardBedClient } from '@/components/WardBedClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-ly-giuong — Khu bệnh / quan hệ khoa–khu CHỈ-ĐỌC (dot-117 #130).
 *
 * Dữ liệu thật qua BFF `GET /api/quan-ly-giuong`: BaseAPI
 * `GetsysPatiAreaList` (probe 3 khu) + `GetsysWardDeptRelation`
 * (probe 4 dòng) bằng app-token His.NextJS → HIS.BaseAPI.
 * KHÔNG suy tổng số giường / giường trống / giường đã dùng (API không
 * trả). Ghi giường (WardMaintenance/BedLevelCharge, cột BedNo) chờ
 * quyết #1 + quyết BedNo của user — không tự sửa.
 */
export default async function QuanLyGiuongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý giường — Khu bệnh</h1>
      <p className="mt-1 text-sm text-slate-600">
        Sơ đồ khu bệnh và quan hệ khoa–khu bệnh nội trú (chỉ đọc, dữ liệu thật từ hệ thống gốc). Tổng số giường /
        giường trống chưa có dữ liệu vì API không trả các số đó.
      </p>
      <WardBedClient />
    </Shell>
  );
}
