import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';
import { GzybCatalogueClient } from './GzybCatalogueClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Cơ sở dữ liệu BHYT | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Cơ sở dữ liệu BHYT (GzybBaseInfo) — dot-2393 (A071-A074): component
 * riêng đọc thật qua BFF /api/base ← BaseController trên HOSP.API:
 * chọn danh mục BHYT → GetVer + CatalogueData(tbname, key), nút lấy
 * GetGzybItemCode_MaxLsh. Trước đây lưới CRUD chung gọi CatalogueData
 * không tbname với cột Code/Name không có trong VO nên lưới không
 * bao giờ có dữ liệu. Tải BHYT cục bộ + ghi đối chiếu mã giữ chặn,
 * ghi rõ trên trang (không nút giả).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Cơ sở dữ liệu BHYT"
        group="Bảo hiểm y tế"
        accent="indigo"
        iconPaths={["M12 3c4.97 0 9 1.34 9 3s-4.03 3-9 3-9-1.34-9-3 4.03-3 9-3Z", "M3 6v12c0 1.66 4.03 3 9 3s9-1.34 9-3V6", "M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"]}
        description="Danh mục bảo hiểm y tế đã tải trong hệ thống: chọn danh mục để xem số phiên bản hiện có, tra cứu thuốc và hạng mục, và lấy số thứ tự lớn nhất của hạng mục bảo hiểm y tế trước khi tải danh mục mới."
        chips={["Chỉ đọc dữ liệu thật", "Số phiên bản danh mục", "15 dòng mỗi trang"]}
        highlights={[
          { value: '13 danh mục', label: 'Danh mục BHYT có thể chọn tra cứu' },
          { value: '15 dòng', label: 'Số dòng hiển thị trên mỗi trang' },
          { value: 'Chỉ đọc', label: 'Không ghi đối chiếu mã ở cổng mới' },
        ]}
        flow={["Chọn danh mục BHYT cần tra cứu", "Xem số phiên bản danh mục hiện có", "Tìm thuốc hoặc hạng mục trong danh mục", "Lấy số thứ tự lớn nhất của hạng mục BHYT"]}
      />
      <ThanhToanFinanceScope>
      <GzybCatalogueClient />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
