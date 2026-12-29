import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cấu hình toàn cục (SysGlobalConfig) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6 overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-[image:var(--his-gradient-sidebar)] p-5 shadow-[var(--his-shadow-md)] sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--his-ocean-accent-soft)]">Hệ thống thông tin bệnh viện — Base Web · Quản trị hệ thống</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Cấu hình toàn cục</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--his-ocean-tint)]">Số cấu hình toàn hệ thống: mã, tên, giá trị và ghi chú. Các cổng khác đọc các tham số này lúc chạy.</p>
        <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2">
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Dữ liệu thật qua API gốc</li>
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Đọc và ghi đúng thao tác gốc</li>
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Chỉ quản trị nên sửa</li>
        </ul>
      </header>
      <BaseCrudClient config={{ title: "Cấu hình toàn cục", description: "Số cấu hình toàn hệ thống: mã + tên + giá trị + ghi chú. Các cổng khác đọc các tham số này lúc chạy. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysGlobalConfig_GetGridJson', idField: 'Id', fields: [{ name: 'Code', label: 'Mã cấu hình' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'Name', label: 'Tên cấu hình' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Value', label: 'Giá trị' , required: true, placeholder: 'Vui lòng nhập giá trị'}, { name: 'Memo', label: 'Ghi chú' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysGlobalConfig_GetFormJson', submitAction: 'SysGlobalConfig_SubmitForm', note: "Cấu hình toàn cục là ghi nhạy cảm — chỉ tài khoản quản trị nên sửa." }} />
    </Shell>
  );
}
