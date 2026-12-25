import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ReportClient } from './ReportClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quản lý báo cáo | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Quản lý báo cáo (ReportManagement) — dot-2401 review vòng 8B: bản
 * Next của ReportManagement/Index + Form + MianForm gốc (cây
 * GetReportTree lọc Tên báo cáo/loại, thêm chính SubmitFormMain,
 * thêm/sửa chi tiết SubmitForm, xóa chính ReportDelMain, xóa chi
 * tiết ReportDel, Bật/Vô hiệu ReportStopOrON, preload
 * GetReportMXTree/GetReportMXData) qua BFF /api/base ←
 * BaseController trên HOSP.API. Thay BaseCrudClient generic cũ trộn
 * chính/chi tiết (preload chi tiết cho mọi dòng, submit/xóa luôn
 * theo báo cáo chính, thiếu caller GetReportMXTree/SubmitForm/
 * ReportDel). Chạy/thiết kế báo cáo gốc nhúng máy chủ báo cáo ngoài
 * (cấu hình ReportUrl) và gửi dữ liệu báo cáo sang đó; cổng mới
 * chưa có cấu hình này nên phần đó chưa mở, không nút giả.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý báo cáo</h1>
      <p className="mt-2 text-sm text-slate-600">
        Chạy/thiết kế báo cáo chưa mở ở cổng mới: gốc nhúng máy chủ báo cáo
        ngoài (cấu hình ReportUrl) và gửi dữ liệu báo cáo sang đó, cổng mới
        chưa có cấu hình này — không nút giả.
      </p>
      <ReportClient />
    </Shell>
  );
}
