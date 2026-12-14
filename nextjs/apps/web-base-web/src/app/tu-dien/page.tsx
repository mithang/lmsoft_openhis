import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import {
  SYS_ITEMS_BFF,
  SYS_ITEMS_HREF,
  SYS_ITEMS_SOURCE,
  TU_DIEN_WRITE_ENDPOINT,
  TU_DIEN_WRITE_UNLOCK,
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
        ở portal mới, phần <strong>đọc</strong> đã có trang dữ liệu thật riêng, phần <strong>ghi</strong> vẫn
        chờ endpoint (xem panel chặn bên dưới).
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
        <Link
          href={SYS_ITEMS_HREF}
          className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Mở Sys_Items — từ điển dùng chung
        </Link>
      </section>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa thêm/sửa/xóa được từ điển — phần ghi chưa có đường API"
        endpoint={TU_DIEN_WRITE_ENDPOINT}
        unlock={TU_DIEN_WRITE_UNLOCK}
      >
        <p className="mt-2 text-sm text-slate-600">
          Portal mới không hiển thị form thêm/sửa giả và không ghi dữ liệu giả. Khi có endpoint ghi chính thức,
          trang này sẽ mở form đúng trường gốc (mã, tên, mô tả, thứ tự, trạng thái) tại đây.
        </p>
      </BlockedPanel>
    </Shell>
  );
}
