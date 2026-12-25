import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ConsultClient } from './ConsultClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Hội chẩn / Tư vấn | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phòng khám hệ thống / Hội chẩn tư vấn (Consult) — dot-2399 review
 * vòng 7: bản Next của Consult/Index + ExpertForm + NormalForm gốc
 * (lưới khoa GetDeptList, lưới phòng khám GetConsultListByDept, tạo
 * phòng khám chuyên gia GetExpertListByDept/CreateExpertConsult, tạo
 * phòng khám thường InitConsultInfo/CreateNormalConsult) qua BFF
 * /api/base ← BaseController trên HOSP.API. Thay BaseCrudClient
 * generic cũ (form trường tự do zsCode/zsmc/ys/py/xh không đúng
 * nghiệp vụ gốc, thiếu hẳn luồng chuyên gia + danh sách khoa).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hội chẩn / Tư vấn</h1>
      <ConsultClient />
    </Shell>
  );
}
