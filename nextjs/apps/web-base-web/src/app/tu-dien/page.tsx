import Link from 'next/link';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import {
  SYS_ITEMS_BFF,
  SYS_ITEMS_HREF,
  SYS_ITEMS_SOURCE,
} from '@/lib/tu-dien';

export const dynamic = 'force-dynamic';

/**
 * Quản lý từ điển (ItemsData/Index + Form) — dot-132 (#145, research-17).
 *
 * Trước đây trang này là shell BLOCKED-NO-API kèm form giả chặn, dù dữ liệu
 * từ điển thật đã đọc được ở `/du-lieu-co-ban/sys-items`. Nay là trang cầu
 * nối trung thực (không redirect câm để khỏi mất giải thích phần ghi):
 * giới thiệu + link rõ tới trang Sys_Items thật chỉ-đọc (72 loại / 388 mục
 * con, probe-gate dot-132 2026-12-14 qua GetItemDetailsList) + BlockedPanel
 * phần GHI ItemsData SubmitForm/DeleteForm (BLOCKED-NO-API, ghi #1).
 * Không form giả, không nút ghi giả, không mock/hardcode dữ liệu.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý từ điển</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển hệ thống (SysItems/SysItemsDetail) dùng chung cho toàn hệ thống — mỗi loại từ điển gồm nhiều mục
        con (mã lỗi, nhóm lớn, quốc tịch...). Trang gốc .NET (ItemsData) có cây loại từ điển + grid chi tiết;
        ở portal mới, phần <strong>đọc</strong> đã có trang dữ liệu thật riêng, phần ghi ở mục quản trị bên dưới.
      </p>

      <section
        aria-label="Từ điển dùng chung Sys_Items"
        data-testid="tu-dien-sys-items-link"
        className="mt-4 rounded-md border border-teal-200 bg-teal-50 p-4"
      >
        <h2 className="text-base font-semibold text-slate-900">Xem từ điển dùng chung (dữ liệu thật, chỉ-đọc)</h2>
        <p className="mt-1 text-sm text-slate-700">
          Danh sách 72 loại từ điển / 388 mục con (Sys_ItemsDetail, zt=1) qua {SYS_ITEMS_SOURCE}, BFF{' '}
          <code>{SYS_ITEMS_BFF}</code> — tìm kiếm theo loại, đếm số mục và liệt kê các mục trong từng loại.
        </p>
        <Link prefetch={false}
          href={SYS_ITEMS_HREF}
          className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Mở Sys_Items — từ điển dùng chung
        </Link>
      </section>
      <BaseCrudClient config={{ title: "Quản trị mục từ điển", description: "Đọc/ghi thật qua BaseController (ItemsData) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true}, { name: 'Code', label: 'Mã mục' , required: true}, { name: 'ItemId', label: 'Loại từ điển (Id)' }, { name: 'ParentId', label: 'Mục cha (Id)' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm' }} />
    </Shell>
  );
}
