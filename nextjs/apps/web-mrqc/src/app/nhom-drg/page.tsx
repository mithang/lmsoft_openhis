import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DrgGroupForm } from '@/components/DrgGroupForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhom-drg — Nhóm DRG (dot-86 #90, DRGGrouper qua WebAPI.Manage 8016).
 * Dữ liệu thật từ engine chs_drg_11 qua app-token AuthCenter. Chỉ đọc.
 * Engine chỉ trả MÃ nhóm (mdc/adrg/drg) + status/messages — KHÔNG có tên
 * DRG (377 tên DRG vẫn chặn), không tự dịch status/messages (chuỗi engine
 * tiếng Trung giữ nguyên văn, UI chỉ chú thích bằng tiếng Việt).
 * Hồ sơ demo duy nhất có dữ liệu là 01000; chẩn đoán demo "0.001 / Cho xac
 * dinh" không phải mã ICD-10 thật nên engine trả "không vào được nhóm"
 * (mdc 0000) — đó là kết quả trung thực của engine, không phải lỗi.
 */
export const metadata: Metadata = {
  title: 'Nhóm DRG — MRQC | Viet HIS',
};

export default async function DrgGroupPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhóm DRG</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhóm hồ sơ bệnh án nội trú theo nhóm chẩn đoán liên quan (DRG) bằng bộ máy phân nhóm của hệ thống gốc.
        Trong kết quả, MDC là nhóm chẩn đoán chính, ADRG là nhóm chẩn đoán liên quan kề, DRG là nhóm chẩn đoán
        liên quan chi tiết nhất. Chỉ đọc, không ghi. Kết quả là mã nhóm do bộ máy phân nhóm trả — không có tên
        nhóm chẩn đoán liên quan.
      </p>
      <DrgGroupForm />
    </Shell>
  );
}
