import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../du-lieu-co-ban/PremiumCatalogHero';
import { PremiumGuideStrip } from '../danh-muc-thuoc/PremiumGuideStrip';

export const metadata: Metadata = {
  title: 'Cấu hình toàn cục | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Cấu hình toàn cục (SysGlobalConfig) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * Vòng 17 S3: bật clientPaging vì GetGridJson/GetList trả toàn bộ
 * danh sách bỏ qua page/rows (thanh phân trang hứa 20 dòng/trang),
 * placeholder tìm kiếm "Tên/Mã" đúng Index gốc (repo lọc tên/mã).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Cấu hình hệ thống"
        title="Cấu hình toàn cục"
        intro="Danh mục cấu hình toàn hệ thống: mã, tên, giá trị và ghi chú. Các cổng khác đọc các tham số này lúc chạy."
        note="Dữ liệu thật qua API gốc · Đọc và ghi đúng thao tác gốc · Chỉ quản trị nên sửa."
      />
      <PremiumCatalogCard label="Cấu hình toàn cục">
        <PremiumGuideStrip
          steps={[
            'Tìm cấu hình theo mã hoặc tên trước khi sửa.',
            'Chỉ sửa giá trị khi đã rõ tham số này ảnh hưởng cổng nào; không đổi mã của cấu hình đang dùng vì các cổng tra tham số theo mã.',
            'Ghi rõ lý do thay đổi vào ghi chú để tra cứu về sau.',
          ]}
          emptyHint="Nếu bảng trống, hãy xóa từ khóa tìm kiếm. Nếu hiện lỗi tải dữ liệu, bấm Thử lại trong khung lỗi; tuyệt đối không lưu giá trị rỗng cho cấu hình đang dùng."
        />
        <BaseCrudClient config={{ title: "Cấu hình toàn cục", description: "Danh mục cấu hình toàn hệ thống: mã + tên + giá trị + ghi chú. Các cổng khác đọc các tham số này lúc chạy. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysGlobalConfig_GetGridJson', idField: 'Id', clientPaging: true, keywordPlaceholder: 'Tên/Mã', fields: [{ name: 'Code', label: 'Mã cấu hình' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'Name', label: 'Tên cấu hình' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Value', label: 'Giá trị' , required: true, placeholder: 'Vui lòng nhập giá trị'}, { name: 'Memo', label: 'Ghi chú' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysGlobalConfig_GetFormJson', submitAction: 'SysGlobalConfig_SubmitForm', note: "Cấu hình toàn cục là ghi nhạy cảm — chỉ tài khoản quản trị nên sửa." }} />
      </PremiumCatalogCard>
    </Shell>
  );
}
