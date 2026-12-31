import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogHero } from '../PremiumCatalogHero';

export const metadata: Metadata = {
  title: 'Vị trí hệ thống | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Vị trí hệ thống (Duty) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * Vòng 22 S1 (LC-067): GetGridJson gốc chỉ nhận keyword, repo
 * GetList trả toàn bộ danh sách khớp từ khóa (bỏ qua page/rows) nên
 * bật clientPaging cắt lát 20 hàng/trang phía trình duyệt — trước đây
 * mọi trang hiện nguyên toàn bộ danh sách (cùng defect LC-040/042).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Dữ liệu cơ bản"
        title="Vị trí hệ thống"
        intro={
          <>
            Danh mục vị trí chức danh dùng trong hệ thống — tìm theo tên hoặc mã, thêm và sửa ở biểu
            mẫu quản trị bên dưới. Dữ liệu thật qua hệ thống gốc.
          </>
        }
      />
      <BaseCrudClient config={{ title: "Vị trí hệ thống", description: "Vị trí chức danh hệ thống: mã + tên + mô tả + thứ tự. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Duty_GetGridJson', idField: 'Id', clientPaging: true, keywordPlaceholder: 'Tên/Mã', fields: [{ name: 'Code', label: 'Mã vị trí' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'Name', label: 'Tên vị trí' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Description', label: 'Mô tả' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Duty_GetFormJson', submitAction: 'Duty_SubmitForm' }} />
    </Shell>
  );
}
