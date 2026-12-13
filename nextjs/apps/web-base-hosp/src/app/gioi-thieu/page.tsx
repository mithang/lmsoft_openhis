import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';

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
        Portal quản trị bệnh viện (Newtouch.HIS.Base.HOSP.Web, AppId newtouch.base.web) — nơi quản trị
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
          Trang này là trang tĩnh, không hiển thị số liệu quản trị. Các danh sách quản trị cần JWT BaseAPI
          (credential app nội bộ đang chờ user quyết) hoặc endpoint API mới — xem từng trang để biết trạng thái chặn thật.
        </p>
      </section>
    </Shell>
  );
}
