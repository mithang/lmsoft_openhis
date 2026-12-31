import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../PremiumCatalogHero';
import { PremiumGuideStrip } from '../../danh-muc-thuoc/PremiumGuideStrip';

export const metadata: Metadata = {
  title: 'Phương thức nhập/xuất thuốc | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất thuốc (SysMedicineStorageIOMode) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 *
 * Vòng 15 slice S4: bỏ `deleteAction` — controller gốc
 * SysMedicineStorageIOMode chỉ có Index/Form/GetGridJson/GetFormJson/
 * submitForm, ma trận 112 mục (LC-085 đến LC-089) không có mục xóa;
 * nút xóa trước đây gọi action DeleteForm do lớp bọc API tự thêm,
 * xóa cứng phương thức đang được phiếu kho tham chiếu mà gốc không
 * cho phép. Muốn ngừng dùng một phương thức thì tắt Trạng thái.
 * Vòng 17 S3: gỡ luôn SysMedicineStorageIOMode_DeleteForm khỏi
 * allowlist BFF (gọi thẳng vẫn xóa cứng được), bật clientPaging vì
 * GetGridJson/GetList trả toàn bộ danh sách bỏ qua page/rows, và
 * placeholder tìm kiếm "Tên/Mã" đúng Index gốc (repo lọc tên/mã).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Dữ liệu cơ bản"
        title="Phương thức nhập/xuất thuốc"
        intro="Phương thức nhập/xuất kho thuốc: mã, tên và cờ nhập/xuất. Phiếu kho tham chiếu các phương thức này khi ghi nhận biến động tồn."
        note="Dữ liệu thật qua API gốc · Đọc và ghi đúng thao tác gốc · Không xóa cứng, chỉ tắt trạng thái khi ngừng dùng."
      />
      <PremiumCatalogCard label="Phương thức nhập/xuất thuốc">
        <PremiumGuideStrip
          steps={[
            'Tìm phương thức theo mã hoặc tên trước khi sửa.',
            'Kiểm tra kỹ cờ nhập kho/xuất kho, đổi cờ sẽ đổi chiều biến động tồn của phiếu mới.',
            'Ngừng dùng một phương thức thì tắt Trạng thái, không xóa để giữ lịch sử phiếu kho.',
          ]}
          emptyHint="Nếu bảng trống, hãy xóa từ khóa tìm kiếm. Nếu hiện lỗi tải dữ liệu, bấm Thử lại trong khung lỗi trước khi thêm phương thức mới."
        />
        <BaseCrudClient config={{ title: "Phương thức nhập/xuất thuốc", description: "Phương thức nhập/xuất kho thuốc: mã + tên + cờ nhập/xuất. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineStorageIOMode_GetGridJson', idField: 'crkfsId', clientPaging: true, keywordPlaceholder: 'Tên/Mã', fields: [{ name: 'crkfsCode', label: 'Mã phương thức' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'crkfsmc', label: 'Tên phương thức' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }], valueLabels: { '0': 'Nhập kho', '1': 'Xuất kho', '': 'Xuất kho' } }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineStorageIOMode_GetFormJson', submitAction: 'SysMedicineStorageIOMode_SubmitForm', note: "Không xóa cứng phương thức nhập/xuất như hệ thống gốc — ngừng dùng thì tắt Trạng thái." }} />
      </PremiumCatalogCard>
    </Shell>
  );
}
