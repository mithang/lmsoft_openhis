import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Giới thiệu nền tảng | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Giới thiệu nền tảng (Home/About .NET) — trang tĩnh DONE.
 * Base HOSP là portal quản trị nền tảng của bệnh viện: tổ chức, khoa/phòng,
 * nhân viên, vai trò/quyền, menu, danh mục thuốc/thanh toán/phục hồi/sản phẩm
 * dùng chung cho toàn bộ 11 portal. Không bịa số liệu, không gọi API.
 */
export default async function AboutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giới thiệu nền tảng — Base HOSP</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cổng quản trị bệnh viện — nơi quản trị
        dữ liệu nền tảng dùng chung cho toàn hệ OpenHIS.
      </p>
      <section aria-label="Phạm vi quản trị" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Phạm vi quản trị</h2>
        <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">
          <li>Tổ chức: cơ sở y tế, khoa/phòng, nhân viên, chức vụ, vai trò và phân quyền, người dùng, menu chức năng.</li>
          <li>Danh mục dùng chung: từ điển, dân tộc, quốc tịch, chẩn đoán, chứng hậu Đông y, thuốc (cách dùng, dạng bào chế, đơn vị, phân loại, nhà cung cấp, khoa dược, cửa sổ phát thuốc, kháng sinh, đơn điện tử).</li>
          <li>Thanh toán: phân loại phí, hạng mục phí, tần suất y lệnh, ủy quyền thuốc, khu/phòng/giường bệnh, dữ liệu BHYT.</li>
          <li>Phục hồi chức năng, sản phẩm, cấu hình toàn cục, đăng ký truy cập API, quản lý báo cáo, thư viện dùng chung, hội chẩn.</li>
        </ul>
      </section>
      <section aria-label="Lưu ý về dữ liệu" className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Lưu ý về dữ liệu</h2>
        <p className="mt-2 text-sm text-slate-700">
          Trang này là trang tĩnh, không hiển thị số liệu quản trị. Các danh sách quản trị đã nối thật
          qua API gốc và mã truy cập dịch vụ — xem từng trang để biết trạng thái chặn thật còn lại.
        </p>
        {/* dot-3078 slice5 demo-ready: quy ước ZZFAKE nói rõ ngay ở
            chặng 1 (giới thiệu) để dòng dữ liệu giả ở các chặng sau
            không bị trình bày như dữ liệu thật của bệnh viện. */}
        <p className="mt-2 text-sm text-slate-700" data-testid="gioi-thieu-zzfake-note">
          Dòng nào mang dấu <strong>ZZFAKE</strong> là dữ liệu giả dùng để trình diễn và kiểm thử,
          không phải dữ liệu thật của bệnh viện. Dữ liệu thật chỉ nhập khi triển khai tại bệnh viện;
          toàn bộ dòng ZZFAKE được dọn sạch, đếm về không trước khi đưa vào sử dụng thật.
        </p>
      </section>
    </Shell>
  );
}
