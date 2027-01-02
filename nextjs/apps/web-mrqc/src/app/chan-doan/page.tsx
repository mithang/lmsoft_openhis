import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chan-doan — Chẩn đoán bệnh nhân trung tâm (dot-60 #2, GetMedicalCenterDiag).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter. Chỉ đọc.
 * Mặc định zyh=01000 (BN nội trú duy nhất của org demo, đã probe PASS: 1 dòng).
 * Lưu ý dữ liệu: Zdmc "Cho xac dinh" không dấu là dữ liệu demo gốc — hiển thị
 * đúng như API trả, không tự dịch/sửa.
 */
export const metadata: Metadata = {
  title: 'Chẩn đoán bệnh nhân trung tâm — MRQC | Viet HIS',
};

export default async function CenterDiagPage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const sp = await searchParams;
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chẩn đoán bệnh nhân trung tâm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách chẩn đoán của một bệnh nhân theo số nhập viện. Dữ liệu thật từ hệ thống gốc, kết nối bằng quyền truy cập của hệ thống — chỉ đọc, không ghi. Tên chẩn đoán là dữ liệu
        gốc, có thể không dấu — hiển thị đúng như hệ thống gốc trả.
      </p>
      <ManageBrowse
        apiPath="/api/qc/chan-doan"
        defaultParams={{ zyh: sp.zyh ?? '01000' }}
        fields={[
          {
            name: 'zyh',
            label: 'Số nhập viện',
            code: true,
            placeholder: 'Ví dụ: 01000',
          },
        ]}
        columns={[
          { key: 'ZdOrder', label: 'Thứ tự', field: 'ZdOrder' },
          { key: 'ZdType', label: 'Mã loại chẩn đoán', field: 'ZdType' },
          { key: 'Zddm', label: 'Mã chẩn đoán', field: 'Zddm' },
          { key: 'Zdmc', label: 'Tên chẩn đoán', field: 'Zdmc' },
          { key: 'Zdrq', label: 'Ngày chẩn đoán', field: 'Zdrq' },
          { key: 'Zdys', label: 'Bác sĩ chẩn đoán', field: 'Zdys' },
        ]}
        details={[
          { key: 'Zyh', label: 'Số nhập viện', field: 'Zyh' },
          { key: 'ZdOrder', label: 'Thứ tự', field: 'ZdOrder' },
          { key: 'ZdType', label: 'Mã loại chẩn đoán', field: 'ZdType' },
          { key: 'Zddm', label: 'Mã chẩn đoán', field: 'Zddm' },
          { key: 'Zdmc', label: 'Tên chẩn đoán', field: 'Zdmc' },
          { key: 'Zdrq', label: 'Ngày chẩn đoán', field: 'Zdrq' },
          { key: 'Zdys', label: 'Bác sĩ chẩn đoán', field: 'Zdys' },
        ]}
        rowKeyFields={['Zyh', 'ZdOrder']}
        caption="Danh sách chẩn đoán"
        emptyTitle="Không tìm thấy chẩn đoán nào"
        emptyDescription="Không có chẩn đoán nào trong dữ liệu trả về cho số nhập viện đã tìm. Kiểm tra lại số nhập viện."
        searchLabel="Tìm chẩn đoán"
      />
    </Shell>
  );
}
