import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ChamDiemClient } from '@/components/ChamDiemClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ho-so/cham-diem — Chấm điểm kiểm soát chất lượng (MedicalCenter/
 * ScoreFrom gốc, dot-143): bảng chấm thật Getybbxbldata + lưu điểm thật
 * SaveScoreDate qua MRQC.API.
 */
export const metadata: Metadata = {
  title: 'Chấm điểm kiểm soát chất lượng — MRQC | Viet HIS',
};

export default async function ScorePage({
  searchParams,
}: {
  searchParams: Promise<{ zyh?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chấm điểm kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chấm điểm hồ sơ theo hạng mục kiểm soát của loại mẫu bệnh án: nhập số lỗi từng hạng mục rồi
        lưu. Dữ liệu thật từ hệ thống gốc, đúng dịch vụ nghiệp vụ gốc.
      </p>
      <ChamDiemClient initialZyh={sp.zyh} />
    </Shell>
  );
}
